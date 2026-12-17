import { getArticles, getDocs, getPapers, getPerspectives, getProjects } from "@/lib/velite";
import { PROFILE } from "@/content/data/profile";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

interface FeedItem {
  title: string;
  link: string;
  guid: string;
  pubDate: string;
  description: string;
  category: string;
  tags: string[];
}

export async function GET() {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://sumitkolgire.com").replace(/\/+$/, "");

  const items: FeedItem[] = [
    ...getArticles().map((a) => ({
      title: a.title,
      link: `${baseUrl}/articles/${a.slug}`,
      guid: `${baseUrl}/articles/${a.slug}`,
      pubDate: new Date(a.date).toUTCString(),
      description: a.excerpt,
      category: "Article",
      tags: a.tags,
    })),
    ...getPerspectives().map((p) => ({
      title: p.title,
      link: `${baseUrl}/perspectives/${p.slug}`,
      guid: `${baseUrl}/perspectives/${p.slug}`,
      pubDate: new Date(p.date).toUTCString(),
      description: p.stance ? `${p.stance} — ${p.excerpt}` : p.excerpt,
      category: "Perspective",
      tags: p.tags,
    })),
    ...getProjects().map((p) => ({
      title: p.title,
      link: `${baseUrl}/projects/${p.slug}`,
      guid: `${baseUrl}/projects/${p.slug}`,
      pubDate: new Date(p.date).toUTCString(),
      description: p.excerpt,
      category: "Project",
      tags: p.tags,
    })),
    ...getPapers().map((p) => ({
      title: p.title,
      link: `${baseUrl}/research/${p.slug}`,
      guid: `${baseUrl}/research/${p.slug}`,
      pubDate: new Date(p.date).toUTCString(),
      description: `${p.venue} — ${p.abstract}`,
      category: "Research",
      tags: p.keywords,
    })),
    ...getDocs().map((d) => ({
      title: d.title,
      link: `${baseUrl}/docs/${d.slug}`,
      guid: `${baseUrl}/docs/${d.slug}`,
      pubDate: new Date(d.date).toUTCString(),
      description: d.excerpt,
      category: "Doc",
      tags: d.tags,
    })),
  ].sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());

  const itemsXml = items
    .map(
      (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="true">${escapeXml(item.guid)}</guid>
      <pubDate>${escapeXml(item.pubDate)}</pubDate>
      <category>${escapeXml(item.category)}</category>
${item.tags.map((t) => `      <category>${escapeXml(t)}</category>`).join("\n")}
      <description>${escapeXml(item.description)}</description>
    </item>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(PROFILE.identity.shortName)} — Lab Notebook &amp; Research</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>${escapeXml(PROFILE.identity.headline)}</description>
    <language>en-in</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(`${baseUrl}/rss`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
