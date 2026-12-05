import { getStore } from "@netlify/blobs";
import type { Context } from "@netlify/functions";
import slugify from "slugify";

type Category = {
  id: number;
  name: string;
  description?: string;
  created_at: string;
};

type Article = {
  id: number;
  slug: string;
  title: string;
  category: string;
  abstract: string;
  content_md: string;
  author: string;
  reading_time: number;
  featured_image: string | null;
  created_at: string;
};

type StoreState = {
  categories: Category[];
  articles: Article[];
  nextCategoryId: number;
  nextArticleId: number;
};

const DATA_STORE = getStore("research-notes-data");
const UPLOAD_STORE = getStore("research-notes-uploads");
const STATE_KEY = "state";

const defaultCategoryNames = [
  "Distributed Systems",
  "Machine Learning",
  "Cryptography",
  "Quantum Computing",
  "Systems & Networks",
];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

const normalizeRoute = (req: Request, context: Context) => {
  const fromParams = context.params?.splat;
  if (typeof fromParams === "string") {
    const cleaned = fromParams.replace(/^\/+/, "");
    return cleaned ? `/${cleaned}` : "/";
  }

  const pathname = new URL(req.url).pathname;
  const functionPrefix = "/.netlify/functions/api";
  if (pathname.startsWith(functionPrefix)) {
    const rest = pathname.slice(functionPrefix.length);
    return rest || "/";
  }
  if (pathname.startsWith("/api")) {
    const rest = pathname.slice(4);
    return rest || "/";
  }
  return "/";
};

async function getState(): Promise<StoreState> {
  const existing = await DATA_STORE.get(STATE_KEY, {
    type: "json",
    consistency: "strong",
  });
  if (existing && isStoreState(existing)) {
    return existing;
  }

  const now = new Date().toISOString();
  const seededCategories = defaultCategoryNames.map((name, index) => ({
    id: index + 1,
    name,
    created_at: now,
  }));

  const seeded: StoreState = {
    categories: seededCategories,
    articles: [],
    nextCategoryId: seededCategories.length + 1,
    nextArticleId: 1,
  };

  await DATA_STORE.setJSON(STATE_KEY, seeded);
  return seeded;
}

async function saveState(state: StoreState) {
  await DATA_STORE.setJSON(STATE_KEY, state);
}

function isStoreState(value: unknown): value is StoreState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<StoreState>;
  return (
    Array.isArray(candidate.categories) &&
    Array.isArray(candidate.articles) &&
    typeof candidate.nextCategoryId === "number" &&
    typeof candidate.nextArticleId === "number"
  );
}

function findCategoryName(existingCategories: Category[], requested: string) {
  const lowered = requested.toLowerCase();
  const existing = existingCategories.find(
    (category) => category.name.toLowerCase() === lowered,
  );
  return existing?.name ?? null;
}

function ensureCategory(state: StoreState, requested: string) {
  const canonical = findCategoryName(state.categories, requested);
  if (canonical) return canonical;

  const category: Category = {
    id: state.nextCategoryId,
    name: requested,
    created_at: new Date().toISOString(),
  };
  state.categories.push(category);
  state.nextCategoryId += 1;
  return category.name;
}

function generateUniqueSlug(title: string, articles: Article[]) {
  const base =
    slugify(title, { lower: true, strict: true }) ||
    `article-${Date.now().toString(36)}`;
  const exists = (slug: string) =>
    articles.some((article) => article.slug === slug);
  if (!exists(base)) return base;
  return `${base}-${Date.now().toString(36)}`;
}

async function parseBody(req: Request) {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

export default async (req: Request, context: Context) => {
  const route = normalizeRoute(req, context);
  const method = req.method.toUpperCase();

  if (route === "/upload" && method === "POST") {
    const form = await req.formData();
    const file = form.get("image");
    if (
      !file ||
      typeof file !== "object" ||
      !("arrayBuffer" in file) ||
      !("name" in file) ||
      !("size" in file)
    ) {
      return json({ error: "No image uploaded" }, 400);
    }

    if (file.size > 10 * 1024 * 1024) {
      return json({ error: "Image exceeds 10MB limit" }, 400);
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "-");
    const key = `${Date.now()}-${safeName}`;
    await UPLOAD_STORE.set(key, file, {
      metadata: {
        contentType: file.type || "application/octet-stream",
      },
    });

    return json({ url: `/uploads/${key}` }, 201);
  }

  const state = await getState();

  if (route === "/categories" && method === "GET") {
    const categories = [...state.categories].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    return json(categories);
  }

  if (route === "/categories" && method === "POST") {
    const body = await parseBody(req);
    const name = String(
      (body as Record<string, unknown> | null)?.name ?? "",
    ).trim();
    if (!name) {
      return json({ error: "Category name is required." }, 400);
    }

    const existing = state.categories.find(
      (category) => category.name.toLowerCase() === name.toLowerCase(),
    );
    if (existing) {
      return json({ id: existing.id, name: existing.name });
    }

    const created: Category = {
      id: state.nextCategoryId,
      name,
      created_at: new Date().toISOString(),
    };
    state.categories.push(created);
    state.nextCategoryId += 1;
    await saveState(state);
    return json({ id: created.id, name: created.name }, 201);
  }

  if (route === "/articles" && method === "GET") {
    const query = new URL(req.url).searchParams;
    const category = String(query.get("category") ?? "").trim();
    const rows = state.articles
      .filter((article) => !category || article.category === category)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((article) => ({
        id: article.id,
        slug: article.slug,
        title: article.title,
        category: article.category,
        abstract: article.abstract,
        author: article.author,
        reading_time: article.reading_time,
        featured_image: article.featured_image,
        created_at: article.created_at,
      }));
    return json(rows);
  }

  if (route.startsWith("/articles/") && method === "GET") {
    const slug = decodeURIComponent(route.replace("/articles/", ""));
    const article = state.articles.find((entry) => entry.slug === slug);
    if (!article) {
      return json({ error: "Article not found" }, 404);
    }
    return json(article);
  }

  if (route === "/articles" && method === "POST") {
    const body = await parseBody(req);
    const record = (body ?? {}) as Record<string, unknown>;

    const title = String(record.title ?? "").trim();
    const category = String(record.category ?? "").trim();
    const contentMd = String(record.contentMd ?? "").trim();

    if (!title || !category || !contentMd) {
      return json(
        { error: "Title, category, and Markdown content are required." },
        400,
      );
    }

    const canonicalCategory = ensureCategory(state, category);
    const slug = generateUniqueSlug(title, state.articles);

    const article: Article = {
      id: state.nextArticleId,
      slug,
      title,
      category: canonicalCategory,
      abstract: String(record.abstract ?? "").trim(),
      content_md: contentMd,
      author: String(record.author ?? "").trim() || "Dr. Avanish",
      reading_time: Math.max(1, Number(record.readingTime) || 5),
      featured_image: String(record.featuredImage ?? "").trim() || null,
      created_at: new Date().toISOString(),
    };

    state.articles.push(article);
    state.nextArticleId += 1;
    await saveState(state);

    return json({ id: article.id, slug: article.slug }, 201);
  }

  if (route.startsWith("/articles/") && method === "PUT") {
    const slug = decodeURIComponent(route.replace("/articles/", ""));
    const article = state.articles.find((entry) => entry.slug === slug);
    if (!article) {
      return json({ error: "Article not found" }, 404);
    }

    const body = await parseBody(req);
    const record = (body ?? {}) as Record<string, unknown>;

    const title = String(record.title ?? "").trim();
    const category = String(record.category ?? "").trim();
    const contentMd = String(record.contentMd ?? "").trim();

    if (!title || !category || !contentMd) {
      return json(
        { error: "Title, category, and Markdown content are required." },
        400,
      );
    }

    const canonicalCategory = ensureCategory(state, category);

    article.title = title;
    article.category = canonicalCategory;
    article.abstract = String(record.abstract ?? "").trim();
    article.content_md = contentMd;
    article.author = String(record.author ?? "").trim() || "Dr. Avanish";
    article.reading_time = Math.max(1, Number(record.readingTime) || 5);
    article.featured_image = String(record.featuredImage ?? "").trim() || null;

    await saveState(state);
    return json({ slug: article.slug });
  }

  return json({ error: "Not found" }, 404);
};
