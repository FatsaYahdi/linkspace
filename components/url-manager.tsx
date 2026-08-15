"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  FileJson,
  Filter,
  Globe,
  Link2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  createId,
  isSavedUrl,
  normalizeUrl,
  starterUrls,
  type SavedUrl,
} from "@/lib/types";

type FormState = Omit<SavedUrl, "id" | "createdAt" | "tags"> & { tags: string };
const emptyForm: FormState = {
  name: "",
  url: "",
  category: "Uncategorized",
  tags: "",
  preview: "",
};
const STORAGE_KEY = "url_bookmarks";

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return url;
  }
}
function favicon(url: string) {
  return `https://www.google.com/s2/favicons?domain=${hostname(url)}&sz=64`;
}

export function UrlManager() {
  const [items, setItems] = useState<SavedUrl[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [selected, setSelected] = useState<SavedUrl | null>(null);
  const [editing, setEditing] = useState<SavedUrl | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [bookmarkletOpen, setBookmarkletOpen] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      setItems(stored ? JSON.parse(stored).filter(isSavedUrl) : starterUrls);
    } catch {
      setItems(starterUrls);
    }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2600);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const captureUrl = new URLSearchParams(window.location.search).get(
      "capture",
    );
    if (!captureUrl) return;
    const capture = async () => {
      try {
        const response = await fetch(
          `/api/bookmark?url=${encodeURIComponent(captureUrl)}`,
        );
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || "Could not capture bookmark");
        const saved = {
          id: createId(),
          name: data.name,
          url: data.url,
          category: "Uncategorized",
          tags: [],
          preview: data.preview || data.url,
          createdAt: new Date().toISOString(),
        };
        setItems((current) => [
          saved,
          ...current.filter((item) => item.url !== saved.url),
        ]);
        setNotice("Bookmark captured automatically");
        window.history.replaceState({}, "", window.location.pathname);
      } catch (error) {
        setNotice(
          error instanceof Error ? error.message : "Could not capture bookmark",
        );
      }
    };
    capture();
  }, []);
  const categories = useMemo(
    () => [
      "All categories",
      ...Array.from(new Set(items.map((item) => item.category))).sort(),
    ],
    [items],
  );
  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const text = `${item.name} ${item.url} ${
          item.category
        } ${item.tags.join(" ")} ${item.preview}`.toLowerCase();
        return (
          text.includes(query.toLowerCase()) &&
          (category === "All categories" || item.category === category)
        );
      }),
    [items, query, category],
  );

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  }
  function openEdit(item: SavedUrl) {
    setEditing(item);
    setForm({ ...item, tags: item.tags.join(", ") });
    setShowForm(true);
    setSelected(null);
  }
  function saveForm(event: React.FormEvent) {
    event.preventDefault();
    try {
      const url = normalizeUrl(form.url);
      if (!form.name.trim()) throw new Error("Name is required");
      const next = {
        ...form,
        name: form.name.trim(),
        url,
        tags: form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        preview: form.preview.trim() || url,
      };
      if (editing)
        setItems((current) =>
          current.map((item) =>
            item.id === editing.id ? { ...item, ...next } : item,
          ),
        );
      else
        setItems((current) => [
          { ...next, id: createId(), createdAt: new Date().toISOString() },
          ...current,
        ]);
      setShowForm(false);
      setNotice(editing ? "Bookmark updated" : "Bookmark saved");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Please check the form",
      );
    }
  }
  function remove(id: string) {
    if (window.confirm("Delete this bookmark?")) {
      setItems((current) => current.filter((item) => item.id !== id));
      setSelected(null);
      setNotice("Bookmark deleted");
    }
  }
  function exportJson() {
    const blob = new Blob([JSON.stringify(items, null, 2)], {
      type: "application/json",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "bookmarks.json";
    link.click();
    URL.revokeObjectURL(link.href);
    setNotice("Bookmarks exported");
  }
  function importJson(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed) || !parsed.every(isSavedUrl))
          throw new Error("That file does not contain valid bookmarks.");
        const next = parsed.map((item) => ({
          ...item,
          id: item.id || createId(),
        }));
        setItems((current) => (importOpen ? [...next, ...current] : next));
        setImportOpen(false);
        setNotice(
          `${next.length} bookmark${next.length === 1 ? "" : "s"} imported`,
        );
      } catch (error) {
        setNotice(
          error instanceof Error ? error.message : "Could not import file",
        );
      }
    };
    reader.readAsText(file);
  }

  function handleCopyUrl(url: string) {
    navigator.clipboard.writeText(url);
    setNotice("URL copied to clipboard");
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Link2 className="size-4" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Personal library
              </p>
              <h1 className="text-lg font-semibold tracking-tight">
                Linkspace
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setImportOpen(true)}
              className="hidden items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted sm:flex"
            >
              <Upload className="size-4" />
              Import
            </button>
            <button
              onClick={exportJson}
              className="hidden items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted sm:flex"
            >
              <Download className="size-4" />
              Export
            </button>
            <button
              onClick={() => setBookmarkletOpen(true)}
              className="hidden items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted sm:flex"
            >
              <Bookmark className="size-4" />
              Save from browser
            </button>
            <button
              onClick={openCreate}
              className="flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              <Plus className="size-4" />
              Add URL
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8 lg:py-10">
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-mono text-2xl font-semibold text-foreground">
              {items.length.toString().padStart(2, "0")}
            </span>{" "}
            saved links
          </div>
        </div>
        <div className="mb-5 flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              aria-label="Search bookmarks"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, URL, tag..."
              className="h-10 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>
          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-10 w-full appearance-none rounded-lg border border-border bg-card pl-9 pr-9 text-sm outline-none md:w-52"
            >
              <option>{categories[0]}</option>
              {categories.slice(1).map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          </div>
          <button
            onClick={() => setImportOpen(true)}
            className="flex h-10 items-center justify-center gap-2 rounded-lg border border-border px-3 text-sm font-medium sm:hidden"
          >
            <Upload className="size-4" />
            Import
          </button>
        </div>
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="hidden grid-cols-[1.4fr_1.1fr_.75fr_1.2fr_2fr_44px] gap-4 border-b border-border bg-muted/50 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground md:grid">
            <span>Bookmark</span>
            <span>URL</span>
            <span>Category</span>
            <span>Tags</span>
            <span>Preview</span>
            <span />
          </div>
          {filtered.length ? (
            <div>
              {filtered.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelected(item)}
                  className="group grid cursor-pointer gap-3 border-b border-border px-5 py-4 transition last:border-0 hover:bg-muted/40 md:grid-cols-[1.4fr_1.1fr_.75fr_1.2fr_2fr_44px] md:items-center md:gap-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {item.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground md:hidden">
                        {hostname(item.url)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyUrl(item.url);
                    }}
                    className="hidden truncate text-sm text-muted-foreground hover:text-foreground md:block p-0"
                  >
                    {hostname(item.url)}
                  </button>

                  <span className="hidden w-fit rounded-md bg-muted px-2 py-1 text-xs font-medium md:block">
                    {item.category}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {item.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-border px-2 py-1 font-mono text-[10px] text-muted-foreground"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <div className="hidden items-center gap-2 md:flex">
                    <div className="size-10 overflow-hidden rounded-md border border-border bg-muted">
                      <img
                        src={item.preview || favicon(item.url)}
                        alt={`${item.name} preview`}
                        className="size-full object-cover"
                        onError={(event) => {
                          event.currentTarget.src = favicon(item.url);
                        }}
                      />
                    </div>
                  </div>
                  <button
                    aria-label={`Actions for ${item.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      openEdit(item);
                    }}
                    className="hidden justify-self-end rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground md:flex"
                  >
                    <MoreHorizontal className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
              <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-muted">
                <Bookmark className="size-5 text-muted-foreground" />
              </div>
              <h3 className="font-semibold">No bookmarks found</h3>
              <p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
                Try a different search, or save your first URL to start building
                your library.
              </p>
              <button
                onClick={openCreate}
                className="mt-5 flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground"
              >
                <Plus className="size-4" />
                Add your first URL
              </button>
            </div>
          )}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Showing {filtered.length} of {items.length} bookmarks{" "}
          <span className="float-right hidden sm:inline">
            Stored locally in your browser
          </span>
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg"
        >
          <Check className="size-4" />
          {notice}
        </div>
      )}
      {bookmarkletOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-foreground/30 p-0 backdrop-blur-sm sm:items-center sm:p-5">
          <div className="w-full max-w-lg rounded-t-2xl border border-border bg-card p-6 shadow-2xl sm:rounded-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold">Save from any page</h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Drag the button below to your browser bookmarks bar. Press it
                  on any page to capture the URL, title, and Open Graph preview
                  image.
                </p>
              </div>
              <button
                aria-label="Close bookmarklet guide"
                onClick={() => setBookmarkletOpen(false)}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="mt-6 rounded-xl border border-dashed border-border bg-muted/40 p-5 text-center">
              <a
                href={`javascript:(()=>{window.open('${window.location.origin}/?capture='+encodeURIComponent(location.href),'_blank')})()`}
                onClick={(event) => event.preventDefault()}
                className="inline-flex cursor-grab items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground"
              >
                <Bookmark className="size-4" />
                Save to Linkspace
              </a>
              <p className="mt-3 text-xs text-muted-foreground">
                Drag this button to your bookmarks bar
              </p>
            </div>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(
                  `javascript:(()=>{window.open('${window.location.origin}/?capture='+encodeURIComponent(location.href),'_blank')})()`,
                );
                setNotice("Bookmarklet copied");
              }}
              className="mt-4 w-full rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted"
            >
              Copy bookmarklet code
            </button>
          </div>
        </div>
      )}
      {showForm && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-foreground/30 p-0 backdrop-blur-sm sm:items-center sm:p-5">
          <form
            onSubmit={saveForm}
            className="w-full max-w-lg rounded-t-2xl border border-border bg-card p-6 shadow-2xl sm:rounded-2xl"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold">
                  {editing ? "Edit bookmark" : "Save a new URL"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Keep the details useful for future you.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close form"
                onClick={() => setShowForm(false)}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="grid gap-4">
              <label className="grid gap-1.5 text-sm font-medium">
                Name
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Linear"
                  className="h-10 rounded-lg border border-input bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-primary/10"
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                URL
                <input
                  required
                  type="url"
                  value={form.url}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      url: e.target.value,
                      preview: e.target.value,
                    })
                  }
                  placeholder="https://example.com"
                  className="h-10 rounded-lg border border-input bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-primary/10"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-medium">
                  Category
                  <input
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    placeholder="Work, reading..."
                    className="h-10 rounded-lg border border-input bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-primary/10"
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Tags{" "}
                  <span className="font-normal text-muted-foreground">
                    comma separated
                  </span>
                  <input
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                    placeholder="design, ideas"
                    className="h-10 rounded-lg border border-input bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-primary/10"
                  />
                </label>
              </div>
              <label className="grid gap-1.5 text-sm font-medium">
                Preview{" "}
                <span className="font-normal text-muted-foreground">
                  optional note or description
                </span>
                <textarea
                  rows={3}
                  value={form.preview}
                  onChange={(e) =>
                    setForm({ ...form, preview: e.target.value })
                  }
                  placeholder="What makes this worth saving?"
                  className="resize-none rounded-lg border border-input bg-background px-3 py-2 font-normal outline-none focus:ring-2 focus:ring-primary/10"
                />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
              >
                {editing ? "Save changes" : "Save bookmark"}
              </button>
            </div>
          </form>
        </div>
      )}
      {selected && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-foreground/30 p-0 backdrop-blur-sm sm:items-center sm:p-5">
          <div className="w-full max-w-xl rounded-t-2xl border border-border bg-card p-6 shadow-2xl sm:rounded-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-xl border border-border bg-muted">
                  <img src={favicon(selected.url)} alt="" className="size-5" />
                </div>
                <div>
                  <p className="text-xl font-semibold">{selected.name}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {selected.category}
                  </p>
                </div>
              </div>
              <button
                aria-label="Close details"
                onClick={() => setSelected(null)}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>
            <a
              href={selected.url}
              target="_blank"
              rel="noreferrer"
              className="mt-6 flex items-center gap-2 break-all rounded-lg bg-muted px-3 py-3 text-sm font-medium hover:underline"
            >
              <ExternalLink className="size-4 shrink-0" />
              {selected.url}
            </a>
            {selected.preview ? (
              <div className="mt-5 overflow-hidden rounded-xl border border-border bg-muted flex items-center justify-center">
                <img
                  src={selected.preview}
                  alt={`${selected.name} preview`}
                  className="max-h-72"
                  onError={(event) => {
                    event.currentTarget.src = favicon(selected.url);
                  }}
                />
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-border bg-muted/40 px-4 py-6 text-center text-sm text-muted-foreground">
                No preview image added for this bookmark.
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              {selected.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-border px-2.5 py-1 font-mono text-xs text-muted-foreground"
                >
                  #{tag}
                </span>
              ))}
            </div>
            <div className="mt-7 flex justify-between border-t border-border pt-5">
              <button
                onClick={() => remove(selected.id)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="size-4" />
                Delete
              </button>
              <button
                onClick={() => openEdit(selected)}
                className="flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground"
              >
                <Pencil className="size-4" />
                Edit bookmark
              </button>
            </div>
          </div>
        </div>
      )}
      {importOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-foreground/30 p-0 backdrop-blur-sm sm:items-center sm:p-5">
          <div className="w-full max-w-md rounded-t-2xl border border-border bg-card p-6 shadow-2xl sm:rounded-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold">Import bookmarks</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Choose a JSON file and how to add it.
                </p>
              </div>
              <button
                aria-label="Close import dialog"
                onClick={() => setImportOpen(false)}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="mt-6 grid gap-3">
              <button
                onClick={() => {
                  setImportOpen(true);
                  fileRef.current?.click();
                }}
                className="flex items-center gap-3 rounded-xl border border-dashed border-border p-4 text-left hover:bg-muted"
              >
                <FileJson className="size-5 text-muted-foreground" />
                <span>
                  <b className="block text-sm">Append to library</b>
                  <small className="text-muted-foreground">
                    Keep existing bookmarks and add imported ones.
                  </small>
                </span>
              </button>
              <button
                onClick={() => {
                  setImportOpen(false);
                  fileRef.current?.click();
                }}
                className="flex items-center gap-3 rounded-xl border border-border p-4 text-left hover:bg-muted"
              >
                <Trash2 className="size-5 text-muted-foreground" />
                <span>
                  <b className="block text-sm">Replace library</b>
                  <small className="text-muted-foreground">
                    Start fresh with the imported bookmarks.
                  </small>
                </span>
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) =>
                e.target.files?.[0] && importJson(e.target.files[0])
              }
            />
            <p className="mt-5 text-xs leading-5 text-muted-foreground">
              Import files should be an array exported from Linkspace.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
