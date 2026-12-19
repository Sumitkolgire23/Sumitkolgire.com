import { articles, perspectives, projects, docs, papers } from "#site/content";

// id = "<collection>/<slug>" (e.g. "articles/my-slug") for DB/embedding keys
// slug = bare leaf slug (e.g. "my-slug") for URL routing
function urlSlug(pathOrSlug: string) {
  return pathOrSlug.split("/").pop() ?? pathOrSlug;
}

/**
 * Filter published content only
 */
function isPublished<T extends { status: string }>(item: T) {
  return process.env.NODE_ENV === "development" || item.status === "published";
}

/**
 * Sort by date descending
 */
function sortDesc<T extends { date: string }>(a: T, b: T) {
  return new Date(b.date).getTime() - new Date(a.date).getTime();
}

// ── ARTICLES ───────────────────────────────────────────────────

export function getArticles() {
  return articles.filter(isPublished).sort(sortDesc);
}

export function getArticleBySlug(slug: string) {
  const leaf = urlSlug(slug);
  return getArticles().find((a) => a.slug === leaf);
}

export function getFeaturedArticles() {
  return getArticles().filter((a) => a.featured);
}

export function getRelatedArticles(slug: string, tags: string[], limit = 3) {
  const leaf = urlSlug(slug);
  return getArticles()
    .filter((a) => a.slug !== leaf && a.tags.some((t: string) => tags.includes(t)))
    .slice(0, limit);
}


// ── PERSPECTIVES ───────────────────────────────────────────────

export function getPerspectives() {
  return perspectives.filter(isPublished).sort(sortDesc);
}

export function getPerspectiveBySlug(slug: string) {
  const leaf = urlSlug(slug);
  return getPerspectives().find((p) => p.slug === leaf);
}

export function getFeaturedPerspectives() {
  return getPerspectives().filter((p) => p.featured);
}

// ── PROJECTS ───────────────────────────────────────────────────

export function getProjects() {
  return projects.filter(isPublished).sort(sortDesc);
}

export function getProjectBySlug(slug: string) {
  const leaf = urlSlug(slug);
  return getProjects().find((p) => p.slug === leaf);
}

// ── DOCS ───────────────────────────────────────────────────────

export function getDocs() {
  return docs.filter(isPublished).sort(sortDesc);
}

export function getDocBySlug(slug: string) {
  const leaf = urlSlug(slug);
  return getDocs().find((d) => d.slug === leaf);
}

// ── PAPERS ─────────────────────────────────────────────────────

export function getPapers() {
  return [...papers].sort(sortDesc);
}

export function getPaperBySlug(slug: string) {
  const leaf = urlSlug(slug);
  return getPapers().find((p) => p.slug === leaf);
}

export function getFeaturedPapers() {
  return getPapers().filter((p) => p.featured);
}

/**
 * Total words written across published articles, perspectives, docs, and papers (excluding projects).
 */
export function getTotalWrittenWords(): number {
  const sumWords = (items: { wordCount?: number }[]) =>
    items.reduce((acc, item) => acc + (item.wordCount ?? 0), 0);
  return (
    sumWords(getArticles()) +
    sumWords(getPerspectives()) +
    sumWords(getDocs()) +
    sumWords(getPapers())
  );
}

/** Returns the URL-safe last segment of a Velite s.path() slug */
export { urlSlug };

// ── TAGS ───────────────────────────────────────────────────────

export function getAllTags() {
  const allTags = new Set<string>();
  
  getArticles().forEach(a => a.tags.forEach((t: string) => allTags.add(t)));
  getPerspectives().forEach(p => p.tags.forEach((t: string) => allTags.add(t)));
  getProjects().forEach(p => p.tags.forEach((t: string) => allTags.add(t)));
  getDocs().forEach(d => d.tags.forEach((t: string) => allTags.add(t)));
  getPapers().forEach(p => p.keywords.forEach((k: string) => allTags.add(k)));
  
  return Array.from(allTags).sort();
}

export function getContentByTag(tag: string) {
  return {
    articles: getArticles().filter(a => a.tags.includes(tag)),
    perspectives: getPerspectives().filter(p => p.tags.includes(tag)),
    projects: getProjects().filter(p => p.tags.includes(tag)),
    docs: getDocs().filter(d => d.tags.includes(tag)),
    papers: getPapers().filter(p => p.keywords.includes(tag)),
  };
}
