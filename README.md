# Avanish Research Notes

A minimal research journal for publishing and reading technical notes with Markdown, formulas, code highlighting, images, categories, search, and a SQLite-backed API.

## Architecture

The application has three main parts:

- **React client** — The Vite frontend provides article feeds, filtering, search, article rendering, and the publishing editor.
- **Express API** — The server in `server/index.ts` exposes article, category, and image-upload endpoints.
- **SQLite database** — `server/db.ts` creates and manages `blog.db`, with automatic category and sample-article seeding.

```text
Browser
  ├─ React + React Router
  ├─ Markdown rendering and live preview
  │
  └─ /api requests and /uploads images
           │
           ▼
      Vite dev proxy
           │
           ▼
      Express API (:3001)
           │
           ├─ SQLite (blog.db)
           └─ public/uploads
```

During development, Vite runs on port `5173` and proxies `/api` and `/uploads` requests to the Express server on port `3001`.

## Technology stack

### Frontend

- React 19
- TypeScript
- Vite 8
- React Router
- React Markdown
- Remark GFM and math support
- Rehype KaTeX and Highlight.js
- Lucide React icons

### Backend

- Node.js
- Express 5
- TypeScript/tsx
- better-sqlite3
- Multer
- gray-matter
- slugify

## Getting started

### Requirements

- Node.js 20 or newer
- npm

### Install

```powershell
npm install
```

### Run the complete application

```powershell
npm run dev
```

This starts:

- Frontend: `http://localhost:5173`
- API: `http://localhost:3001`

If a Vite or API process is already running, stop it before starting another instance.

### Run frontend and API separately

```powershell
npm run dev:web
npm run dev:server
```

Run these commands in separate terminals.

## Usage

### Browse research

Open `http://localhost:5173`. Use the category filters or search field to narrow the article feed.

### Read an article

Select a research note from the feed. Article pages support:

- Markdown headings and tables
- Inline and block LaTeX formulas
- Syntax-highlighted code blocks
- GitHub-flavored Markdown
- Expandable article images
- A generated page table of contents
- Copyable citations

### Publish a note

Open `http://localhost:5173/publish`.

Enter:

- Title
- Category
- Abstract
- Author
- Markdown content

The category field supports existing categories and accepts new category names. When publishing, a new category is added to SQLite automatically.

You can also:

- Drop or select a `.md` file
- Upload an image and insert it into the Markdown editor
- Preview Markdown live on the right

### Create a category directly

New categories are created automatically by article publishing or can be created through the API:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3001/api/categories `
  -ContentType "application/json" `
  -Body '{"name":"Robotics"}'
```

Category names are not case-sensitively duplicated.

## API

| Method | Endpoint              | Purpose                                           |
| ------ | --------------------- | ------------------------------------------------- |
| `GET`  | `/api/categories`     | List categories                                   |
| `POST` | `/api/categories`     | Create a category                                 |
| `GET`  | `/api/articles`       | List articles; optionally accept `?category=Name` |
| `GET`  | `/api/articles/:slug` | Get one article by slug                           |
| `POST` | `/api/articles`       | Publish an article                                |
| `POST` | `/api/upload`         | Upload an image                                   |

## Data and uploads

- Database: `blog.db`
- Uploaded images: `public/uploads/`
- Uploaded image URLs: `/uploads/<filename>`
- The database and default categories are initialized automatically when the API starts.

## Production build

```powershell
npm run build
```

The frontend production output is written to `dist/`.

## Available scripts

| Script               | Description                                        |
| -------------------- | -------------------------------------------------- |
| `npm run dev`        | Start the frontend and API concurrently            |
| `npm run dev:web`    | Start only Vite                                    |
| `npm run dev:server` | Start only the Express API                         |
| `npm run build`      | Run TypeScript compilation and create a Vite build |
| `npm run lint`       | Run Oxlint                                         |
| `npm run preview`    | Preview the production frontend build              |
