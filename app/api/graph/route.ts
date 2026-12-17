import { NextResponse } from "next/server";
import { getArticles, getPerspectives, getProjects, getDocs, getPapers } from "@/lib/velite";

export async function GET() {
  const articles = getArticles();
  const perspectives = getPerspectives();
  const projects = getProjects();
  const docs = getDocs();
  const papers = getPapers();

  const nodes: Record<string, unknown>[] = [];
  const links: { source: string; target: string }[] = [];
  const tagSet = new Set<string>();
  const edgeKeys = new Set<string>();

  const addLink = (source: string, target: string) => {
    const key = `${source}->${target}`;
    if (!edgeKeys.has(key)) {
      edgeKeys.add(key);
      links.push({ source, target });
    }
  };

  // Add Articles (graph node id = item.id)
  articles.forEach((item) => {
    const id = item.id;
    nodes.push({
      id,
      label: item.title,
      type: "article",
      url: `/articles/${item.slug}`,
      description: item.excerpt || "",
      tags: item.tags || [],
      date: item.date || "",
    });
    item.tags.forEach((t: string) => {
      tagSet.add(t);
      addLink(id, `tag:${t}`);
    });
  });

  // Add Perspectives
  perspectives.forEach((item) => {
    const id = item.id;
    nodes.push({
      id,
      label: item.title,
      type: "perspective",
      url: `/perspectives/${item.slug}`,
      description: item.excerpt || "",
      tags: item.tags || [],
      date: item.date || "",
    });
    item.tags.forEach((t: string) => {
      tagSet.add(t);
      addLink(id, `tag:${t}`);
    });
  });

  // Add Projects
  const projectBySlug = new Map(projects.map((p) => [p.slug, p]));
  projects.forEach((item) => {
    const id = item.id;
    nodes.push({
      id,
      label: item.title,
      type: "project",
      url: `/projects/${item.slug}`,
      description: item.excerpt || "",
      tags: item.tags || [],
      date: item.date || "",
    });
    item.tags.forEach((t: string) => {
      tagSet.add(t);
      addLink(id, `tag:${t}`);
    });
  });

  // Add Docs
  docs.forEach((item) => {
    const id = item.id;
    nodes.push({
      id,
      label: item.title,
      type: "doc",
      url: `/docs/${item.slug}`,
      description: item.excerpt || "",
      tags: item.tags || [],
      date: item.date || "",
    });
    item.tags.forEach((t: string) => {
      tagSet.add(t);
      addLink(id, `tag:${t}`);
    });
  });

  // Add Research Papers + bidirectional edges to related projects & keywords
  papers.forEach((item) => {
    const id = item.id; // "papers/<slug>"
    nodes.push({
      id,
      label: item.title,
      type: "paper",
      url: `/research/${item.slug}`,
      description: item.abstract.slice(0, 180) + (item.abstract.length > 180 ? "…" : ""),
      tags: item.keywords || [],
      date: item.date || "",
    });
    item.keywords.forEach((kw: string) => {
      tagSet.add(kw);
      addLink(id, `tag:${kw}`);
    });
    if (item.relatedProject) {
      const targetProj = projectBySlug.get(item.relatedProject);
      if (targetProj) {
        addLink(id, targetProj.id);
      }
    }
  });

  // Also wire project.paper -> paper.id if not already linked
  const paperBySlug = new Map(papers.map((p) => [p.slug, p]));
  projects.forEach((proj) => {
    if (proj.paper) {
      const targetPaper = paperBySlug.get(proj.paper);
      if (targetPaper) {
        addLink(targetPaper.id, proj.id);
      }
    }
  });

  // Add Tags as nodes
  tagSet.forEach((tag) => {
    nodes.push({
      id: `tag:${tag}`,
      label: `#${tag}`,
      type: "tag",
      url: `/tags/${encodeURIComponent(tag)}`,
      description: `Posts, projects, and papers tagged with #${tag}`,
      tags: [],
      date: "",
    });
  });

  return NextResponse.json({ nodes, links });
}
