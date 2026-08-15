# Linkspace

A personal URL library for saving, organizing, and revisiting bookmarks.

## Features

- Create, edit, delete, and browse saved URLs
- Store bookmark name, URL, category, tags, and image preview
- Search and filter bookmarks
- Table view with bookmark detail view
- Automatically use the URL as the fallback preview
- Browser bookmarklet for capturing the current page
- Import and export bookmarks as JSON
- LocalStorage persistence

## Getting Started

Install dependencies and start the development server:

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Bookmarklet

1. Open **Save from browser** in Linkspace.
2. Drag **Save to Linkspace** to your browser bookmarks bar.
3. Visit any webpage and click the bookmarklet.
4. Linkspace opens and saves the page URL, title, and available Open Graph image.

## Import and Export

Use the **Import** action to load a JSON file. You can append bookmarks to the current collection or replace it. Use **Export** to download the current collection as JSON.

Imported bookmarks use this shape:

```json
{
  "name": "Example",
  "url": "https://example.com",
  "category": "Reference",
  "tags": ["web", "reference"],
  "preview": "https://example.com/image.jpg"
}
```

## Storage

Bookmarks are stored in the browser's `localStorage`, so data stays on the current device and browser. Export your bookmarks regularly if you need a portable backup.

## Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide icons
- Browser LocalStorage API

## License

Private project. Add your preferred license here if this project becomes public.
