import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useNavigate,
  useParams,
} from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  FileText,
  GraduationCap,
  ImagePlus,
  Menu,
  Search,
  Upload,
  X,
} from "lucide-react";
import "katex/dist/katex.min.css";
import "highlight.js/styles/github-dark-dimmed.css";
import "./App.css";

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

const stripFrontmatter = (markdown: string) =>
  markdown.replace(/^---\s*\n[\s\S]*?\n---\s*(?:\n|$)/, "");

function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" to="/" aria-label="Avanish Research home">
          <span className="brand-mark">AV</span>
          <span>
            <strong>Avanish</strong>
            <small>Research Notes</small>
          </span>
        </Link>
        <button
          className="menu-button"
          onClick={() => setOpen(!open)}
          aria-label="Toggle navigation"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav className={open ? "nav-links open" : "nav-links"}>
          <NavLink to="/" end onClick={() => setOpen(false)}>
            Research
          </NavLink>
          <NavLink to="/about" onClick={() => setOpen(false)}>
            About
          </NavLink>
          <Link
            className="publish-link"
            to="/publish"
            onClick={() => setOpen(false)}
          >
            <FileText size={16} /> Publish
          </Link>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div>
        <strong>Avanish V.</strong>
        <span>Researcher · Systems · AI</span>
      </div>
      <div className="footer-links">
        <a href="https://scholar.google.com" aria-label="Google Scholar">
          <GraduationCap size={17} /> Scholar
        </a>
      </div>
    </footer>
  );
}

function Home() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState("All");
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data: { name: string }[]) =>
        setCategories(data.map((item) => item.name)),
      )
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const params =
      activeCategory === "All"
        ? ""
        : `?category=${encodeURIComponent(activeCategory)}`;
    fetch(`/api/articles${params}`)
      .then((r) => r.json())
      .then(setArticles)
      .catch(() => setArticles([]));
  }, [activeCategory]);

  const allCategories = Array.from(
    new Set([...categories, ...articles.map((article) => article.category)]),
  ).sort((a, b) => a.localeCompare(b));

  useEffect(() => {
    if (activeCategory === "All") return;
    if (!allCategories.includes(activeCategory)) {
      setActiveCategory("All");
    }
  }, [activeCategory, allCategories]);

  const visible = articles.filter((article) => {
    const haystack =
      `${article.title} ${article.abstract} ${article.category}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });

  return (
    <main>
      <section className="profile-section">
        <div>
          <p className="eyebrow">Independent research journal</p>
          <h1>
            Notes on intelligence,
            <br />
            <em>systems &amp; computation.</em>
          </h1>
          <p className="profile-copy">
            Technical papers, research notes, and experiments in distributed
            systems, machine learning, and cryptography.
          </p>
        </div>
        <div className="profile-links">
          <a href="https://scholar.google.com">
            Google Scholar <ArrowUpRight size={15} />
          </a>
          <a href="https://github.com">
            GitHub <ArrowUpRight size={15} />
          </a>
          <a href="https://arxiv.org">
            arXiv <ArrowUpRight size={15} />
          </a>
        </div>
      </section>

      <section className="feed-section">
        <div className="feed-toolbar">
          <div className="category-list" aria-label="Article categories">
            {["All", ...allCategories].map((category) => (
              <button
                key={category}
                className={activeCategory === category ? "active" : ""}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
          <label className="search-box">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes"
            />
          </label>
        </div>

        <div className="article-list">
          {visible.map((article, index) => (
            <article className="article-card" key={article.slug}>
              <Link
                className="article-card-main"
                to={`/article/${article.slug}`}
              >
                <div className="article-index">
                  {String(index + 1).padStart(2, "0")}
                </div>
                <div className="article-info">
                  <div className="article-meta">
                    <span>{article.category}</span>
                    <time>
                      {new Date(article.created_at).toLocaleDateString(
                        "en-US",
                        { month: "short", day: "numeric", year: "numeric" },
                      )}
                    </time>
                  </div>
                  <h2>{article.title}</h2>
                  <p>{article.abstract}</p>
                  <div className="read-meta">
                    <span>{article.author}</span>
                    <span>{article.reading_time} min read</span>
                  </div>
                </div>
                <ArrowUpRight className="article-arrow" size={20} />
              </Link>
            </article>
          ))}
          {!visible.length && (
            <div className="empty-state">
              <BookOpen size={24} />
              <h2>No research notes found</h2>
              <p>Try another category or search term.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function ArticlePage() {
  const { slug } = useParams();
  const [article, setArticle] = useState<Article | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch(`/api/articles/${slug}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setArticle)
      .catch(() => setArticle(null));
  }, [slug]);

  if (!article)
    return (
      <main className="not-found">
        <h1>Article not found</h1>
        <Link to="/">
          <ArrowLeft size={16} /> Return to research
        </Link>
      </main>
    );

  const markdown = stripFrontmatter(article.content_md);
  const headings = Array.from(markdown.matchAll(/^(#{1,3})\s+(.+)$/gm)).map(
    (match, index) => ({
      level: match[1].length,
      text: match[2].replace(/[*_`]/g, ""),
      id: `section-${index}`,
    }),
  );

  const copyCitation = async () => {
    await navigator.clipboard.writeText(
      `${article.author}. "${article.title}." ${new Date(article.created_at).getFullYear()}.`,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <main className="article-page">
      <Link className="back-link" to="/">
        <ArrowLeft size={15} /> All research
      </Link>
      <header className="article-header">
        <div className="article-header-meta">
          <span>{article.category}</span>
          <time>
            {new Date(article.created_at).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </time>
        </div>
        <h1>{article.title}</h1>
        <p className="article-deck">{article.abstract}</p>
        <div className="article-byline">
          <div>
            <span>Written by</span>
            <strong>{article.author}</strong>
          </div>
          <div>
            <span>Reading time</span>
            <strong>{article.reading_time} minutes</strong>
          </div>
          <div className="article-actions">
            <Link className="edit-link" to={`/publish/${article.slug}`}>
              Edit
            </Link>
            <button onClick={copyCitation}>
              {copied ? <Check size={15} /> : <Copy size={15} />}{" "}
              {copied ? "Copied" : "Cite"}
            </button>
          </div>
        </div>
      </header>

      <div className="article-layout">
        <aside className="toc">
          <p>On this page</p>
          {headings.map((heading) => (
            <a
              key={heading.id}
              className={`level-${heading.level}`}
              href={`#${heading.id}`}
            >
              {heading.text}
            </a>
          ))}
        </aside>
        <article className="markdown-body">
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex, rehypeHighlight]}
            components={{
              h1: ({ children }) => (
                <h1
                  id={`section-${headings.findIndex((h) => h.text === String(children))}`}
                >
                  {children}
                </h1>
              ),
              h2: ({ children }) => (
                <h2
                  id={`section-${headings.findIndex((h) => h.text === String(children))}`}
                >
                  {children}
                </h2>
              ),
              h3: ({ children }) => (
                <h3
                  id={`section-${headings.findIndex((h) => h.text === String(children))}`}
                >
                  {children}
                </h3>
              ),
              img: ({ src, alt }) => (
                <button
                  className="article-image"
                  onClick={() => setLightbox(String(src))}
                >
                  <img src={String(src)} alt={alt || ""} />
                  <span>View image</span>
                </button>
              ),
              pre: ({ children }) => (
                <div className="code-block">
                  <pre>{children}</pre>
                </div>
              ),
            }}
          >
            {markdown}
          </ReactMarkdown>
        </article>
      </div>

      {lightbox && (
        <button
          className="lightbox"
          onClick={() => setLightbox(null)}
          aria-label="Close image"
        >
          <img src={lightbox} alt="Expanded article view" />
          <X size={24} />
        </button>
      )}
    </main>
  );
}

function Publish() {
  const { slug: editSlug } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(editSlug);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Distributed Systems");
  const [abstract, setAbstract] = useState("");
  const [author, setAuthor] = useState("Dr. Avanish");
  const [markdown, setMarkdown] = useState(
    "# Introduction\n\nBegin writing your research note here.\n\nA formula in context: $E = mc^2$.",
  );
  const [categories, setCategories] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data: { name: string }[]) =>
        setCategories(data.map((item) => item.name)),
      )
      .catch(() =>
        setCategories([
          "Distributed Systems",
          "Machine Learning",
          "Cryptography",
        ]),
      );
  }, []);

  useEffect(() => {
    if (!isEditing) return;
    fetch(`/api/articles/${editSlug}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        setTitle(data.title);
        setCategory(data.category);
        setAbstract(data.abstract);
        setAuthor(data.author);
        setMarkdown(stripFrontmatter(data.content_md));
      })
      .catch(() => {
        setStatus("Failed to load article for editing.");
        setTimeout(() => setStatus(""), 3000);
      });
  }, [isEditing, editSlug]);

  const readMarkdownFile = (file: File) => {
    if (!file.name.endsWith(".md")) {
      setStatus("Please choose a Markdown (.md) file.");
      return;
    }
    file
      .text()
      .then((text) => setMarkdown(text))
      .catch(() => setStatus("Could not read that file."));
  };

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) readMarkdownFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) readMarkdownFile(file);
  };

  const uploadImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("image", file);
    const response = await fetch("/api/upload", { method: "POST", body: form });
    if (!response.ok) {
      setStatus("Image upload failed.");
      return;
    }
    const data = await response.json();
    const insertion = `\n![${file.name}](${data.url})\n`;
    const input = textareaRef.current;
    if (input) {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      setMarkdown(markdown.slice(0, start) + insertion + markdown.slice(end));
    } else setMarkdown(markdown + insertion);
    setStatus("Image added to the document.");
  };

  const saveArticle = async (returnAfterSave = false) => {
    if (!title.trim()) {
      setStatus("A title is required.");
      return;
    }
    if (!abstract.trim()) {
      setStatus("An abstract is required.");
      return;
    }
    if (!category.trim()) {
      setStatus("A category is required.");
      return;
    }

    setSaving(true);
    const contentMd = `---\ntitle: "${title.replace(/"/g, '\\"')}"\ndate: "${new Date().toISOString().slice(0, 10)}"\ncategory: "${category}"\nauthor: "${author}"\nabstract: "${abstract.replace(/"/g, '\\"')}"\n---\n\n${markdown}`;

    const response = await fetch(
      isEditing ? `/api/articles/${editSlug}` : "/api/articles",
      {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          abstract,
          author,
          contentMd,
          readingTime: Math.max(
            1,
            Math.ceil(markdown.split(/\s+/).length / 220),
          ),
        }),
      },
    );

    setSaving(false);
    if (!response.ok) {
      setStatus(
        isEditing
          ? "Could not save changes."
          : "Could not publish the article.",
      );
      return;
    }

    const data = await response.json();
    setStatus(isEditing ? "Changes saved." : "Saved as a draft.");

    if (returnAfterSave) {
      navigate(`/article/${data.slug}`);
    } else if (!isEditing) {
      navigate(`/publish/${data.slug}`, { replace: true });
    }
  };

  return (
    <main className="publish-page">
      <div className="publish-heading">
        <div>
          <p className="eyebrow">Submission desk</p>
          <h1>{isEditing ? "Edit" : "Publish"} a research note</h1>
        </div>
      </div>
      {status && <div className="status-message">{status}</div>}
      <div className="metadata-grid">
        <label>
          <span>Title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Your research title"
          />
        </label>
        <label>
          <span>Category</span>
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            list="category-options"
            placeholder="Choose or create a category"
          />
          <datalist id="category-options">
            {categories.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </label>
        <label className="wide">
          <span>Abstract</span>
          <textarea
            value={abstract}
            onChange={(e) => setAbstract(e.target.value)}
            placeholder="A concise summary for the article feed"
          />
        </label>
        <label>
          <span>Author</span>
          <input value={author} onChange={(e) => setAuthor(e.target.value)} />
        </label>
      </div>

      <label
        className={dragging ? "dropzone dragging" : "dropzone"}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input type="file" accept=".md,text/markdown" onChange={handleFile} />
        <Upload size={18} />
        <span>
          <strong>Drop a Markdown file</strong> or browse your computer
        </span>
      </label>

      <div className="editor-layout">
        <section className="editor-pane">
          <div className="pane-toolbar">
            <span>Markdown</span>
            <label>
              <ImagePlus size={15} />
              <input type="file" accept="image/*" onChange={uploadImage} />{" "}
              Image
            </label>
          </div>
          <textarea
            ref={textareaRef}
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            spellCheck="false"
          />
        </section>
        <section className="preview-pane">
          <div className="pane-toolbar">
            <span>Live preview</span>
          </div>
          <div className="markdown-body preview">
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkMath]}
              rehypePlugins={[rehypeKatex, rehypeHighlight]}
            >
              {markdown}
            </ReactMarkdown>
          </div>
        </section>
      </div>

      <div className="publish-actions">
        <button
          className="save-button"
          onClick={() => saveArticle(false)}
          disabled={saving}
        >
          <Check size={16} /> {saving ? "Saving" : "Save"}
        </button>
        <button onClick={() => saveArticle(true)} disabled={saving}>
          <Upload size={16} /> {isEditing ? "Update" : "Publish"} article
        </button>
      </div>
    </main>
  );
}

function About() {
  return (
    <main className="about-page">
      <p className="eyebrow">Curriculum vitae</p>
      <h1>Avanish V.</h1>
      <p className="about-lead">
        Researcher and engineer working across distributed systems, machine
        learning, and verifiable computation.
      </p>
      <div className="about-grid">
        <section>
          <h2>Research focus</h2>
          <p>
            Consensus under weak synchrony, efficient learning systems,
            zero-knowledge protocols, and high-performance infrastructure.
          </p>
        </section>
        <section>
          <h2>Selected work</h2>
          <ul>
            <li>
              <strong>Asynchronous DAG Consensus</strong>
              <span>Distributed Systems · 2026</span>
            </li>
            <li>
              <strong>Kernelized Sparse Attention</strong>
              <span>Machine Learning · 2026</span>
            </li>
            <li>
              <strong>Succinct Verification Protocols</strong>
              <span>Cryptography · 2025</span>
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/article/:slug" element={<ArticlePage />} />
        <Route path="/publish" element={<Publish />} />
        <Route path="/publish/:slug" element={<Publish />} />
        <Route path="/about" element={<About />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  );
}

export default App;
