import express from "express";
import cors from "cors";
import multer from "multer";
import path from "path";
import fs from "fs";
import slugify from "slugify";
import db, { initDb } from "./db.js";

initDb();

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: "5mb" }));

const uploadsDir = path.resolve(process.cwd(), "public", "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });
app.use("/uploads", express.static(uploadsDir));

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadsDir),
    filename: (_req, file, callback) => {
      const safeName = path
        .basename(file.originalname)
        .replace(/[^a-zA-Z0-9.-]/g, "-");
      callback(null, `${Date.now()}-${safeName}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
});

app.get("/api/categories", (_req, res) => {
  res.json(db.prepare("SELECT * FROM categories ORDER BY name").all());
});

app.post("/api/categories", (req, res) => {
  const name = String(req.body?.name || "").trim();
  if (!name)
    return res.status(400).json({ error: "Category name is required." });

  const existing = db
    .prepare("SELECT id, name FROM categories WHERE lower(name) = lower(?)")
    .get(name);
  if (existing) return res.status(200).json(existing);

  const result = db
    .prepare("INSERT INTO categories (name) VALUES (?)")
    .run(name);
  res.status(201).json({ id: result.lastInsertRowid, name });
});

app.get("/api/articles", (req, res) => {
  const rows = db
    .prepare(
      `
    SELECT id, slug, title, category, abstract, author, reading_time, featured_image, created_at
    FROM articles
    WHERE (? = '' OR category = ?)
    ORDER BY created_at DESC
  `,
    )
    .all(String(req.query.category || ""), String(req.query.category || ""));
  res.json(rows);
});

app.get("/api/articles/:slug", (req, res) => {
  const article = db
    .prepare("SELECT * FROM articles WHERE slug = ?")
    .get(req.params.slug);
  if (!article) return res.status(404).json({ error: "Article not found" });
  res.json(article);
});

app.post("/api/articles", (req, res) => {
  const {
    title,
    category,
    abstract,
    contentMd,
    author,
    readingTime,
    featuredImage,
  } = req.body ?? {};
  if (!title?.trim() || !category?.trim() || !contentMd?.trim()) {
    return res
      .status(400)
      .json({ error: "Title, category, and Markdown content are required." });
  }

  db.prepare(
    "INSERT OR IGNORE INTO categories (name) SELECT ? WHERE NOT EXISTS (SELECT 1 FROM categories WHERE lower(name) = lower(?))",
  ).run(category.trim(), category.trim());

  let slug = slugify(title, { lower: true, strict: true });
  const existing = db
    .prepare("SELECT 1 FROM articles WHERE slug = ?")
    .get(slug);
  if (existing) slug = `${slug}-${Date.now().toString(36)}`;

  const result = db
    .prepare(
      `
    INSERT INTO articles (slug, title, category, abstract, content_md, author, reading_time, featured_image)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `,
    )
    .run(
      slug,
      title.trim(),
      category.trim(),
      abstract?.trim() || "",
      contentMd,
      author?.trim() || "Dr. Avanish",
      Number(readingTime) || 5,
      featuredImage?.trim() || null,
    );

  res.status(201).json({ id: result.lastInsertRowid, slug });
});

app.put("/api/articles/:slug", (req, res) => {
  const existing = db
    .prepare("SELECT * FROM articles WHERE slug = ?")
    .get(req.params.slug);
  if (!existing) return res.status(404).json({ error: "Article not found" });

  const {
    title,
    category,
    abstract,
    contentMd,
    author,
    readingTime,
    featuredImage,
  } = req.body ?? {};
  if (!title?.trim() || !category?.trim() || !contentMd?.trim()) {
    return res
      .status(400)
      .json({ error: "Title, category, and Markdown content are required." });
  }

  db.prepare(
    "INSERT OR IGNORE INTO categories (name) SELECT ? WHERE NOT EXISTS (SELECT 1 FROM categories WHERE lower(name) = lower(?))",
  ).run(category.trim(), category.trim());

  db.prepare(
    `
    UPDATE articles
    SET title = ?, category = ?, abstract = ?, content_md = ?, author = ?, reading_time = ?, featured_image = ?
    WHERE slug = ?
  `,
  ).run(
    title.trim(),
    category.trim(),
    abstract?.trim() || "",
    contentMd,
    author?.trim() || "Dr. Avanish",
    Number(readingTime) || 5,
    featuredImage?.trim() || null,
    req.params.slug,
  );

  res.json({ slug: req.params.slug });
});

app.post("/api/upload", upload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No image uploaded" });
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

app.listen(port, () => {
  console.log(`Research blog API listening on http://localhost:${port}`);
});
