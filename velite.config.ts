import { defineConfig, defineCollection, s } from "velite";

const withIdentity = <T extends { slug: string; metadata?: { readingTime: number; wordCount: number } }>(
  data: T
) => ({
  ...data,
  id: data.slug,
  slug: data.slug.split("/").pop() ?? data.slug,
  readingTime: data.metadata?.readingTime,
  wordCount: data.metadata?.wordCount,
});

const articles = defineCollection({
  name: "Article",
  pattern: "articles/**/*.mdx",
  schema: s
    .object({
      title: s.string(),
      slug: s.path(),
      date: s.isodate(),
      updated: s.isodate().optional(),
      excerpt: s.string(),
      tags: s.array(s.string()).default([]),
      status: s.enum(["draft", "published"]).default("published"),
      featured: s.boolean().default(false),
      metadata: s.metadata(),
      body: s.mdx(),
      toc: s.toc(),
    })
    .transform(withIdentity),
});

const perspectives = defineCollection({
  name: "Perspective",
  pattern: "perspectives/**/*.mdx",
  schema: s
    .object({
      title: s.string(),
      slug: s.path(),
      date: s.isodate(),
      updated: s.isodate().optional(),
      excerpt: s.string(),
      tags: s.array(s.string()).default([]),
      status: s.enum(["draft", "published"]).default("published"),
      featured: s.boolean().default(false),
      stance: s.string(),
      counterView: s.string().optional(),
      contested: s.boolean().default(false),
      metadata: s.metadata(),
      body: s.mdx(),
    })
    .transform(withIdentity),
});

const projects = defineCollection({
  name: "Project",
  pattern: "projects/**/*.mdx",
  schema: s
    .object({
      title: s.string(),
      slug: s.path(),
      code: s.string().optional(),
      date: s.isodate(),
      period: s.string().optional(),
      role: s.string().optional(),
      excerpt: s.string(),
      tags: s.array(s.string()).default([]),
      status: s.enum(["draft", "published"]).default("published"),
      projectStatus: s.enum(["active", "experimental", "paused", "completed"]).default("active"),
      stack: s.array(s.string()).default([]),
      metrics: s.array(s.string()).default([]),
      githubUrl: s.string().optional(),
      liveUrl: s.string().optional(),
      paper: s.string().optional(),
      featured: s.boolean().default(false),
      metadata: s.metadata(),
      body: s.mdx(),
    })
    .transform(withIdentity),
});

const docs = defineCollection({
  name: "Doc",
  pattern: "docs/**/*.mdx",
  schema: s
    .object({
      title: s.string(),
      slug: s.path(),
      date: s.isodate(),
      excerpt: s.string(),
      tags: s.array(s.string()).default([]),
      status: s.enum(["draft", "published"]).default("published"),
      difficulty: s.enum(["beginner", "intermediate", "advanced"]).optional(),
      domain: s.string().optional(),
      version: s.string().optional(),
      metadata: s.metadata(),
      body: s.mdx(),
      toc: s.toc(),
    })
    .transform(withIdentity),
});

export default defineConfig({
  root: "content",
  output: {
    data: ".velite",
    assets: "public/static",
    base: "/static/",
    name: "[name]-[hash:6].[ext]",
    clean: true,
  },
  collections: { articles, perspectives, projects, docs },
});
