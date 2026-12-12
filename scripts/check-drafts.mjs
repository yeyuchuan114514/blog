#!/usr/bin/env node
/**
 * 上线前的文章体检。
 *
 *   npm run drafts
 *
 * 读取 src/content/posts 下的文章 frontmatter，检查草稿状态、必填字段、正文长度、
 * 标题层级、资源引用和未来日期，并列出草稿清单。只读，不修改任何文件。
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";

const POSTS_DIR = join(process.cwd(), "src", "content", "posts");
const PLACEHOLDER_DATES = new Set(["9999-12-31"]);
const ISSUE_ORDER = ["error", "warning", "info"];

/** 递归收集文章：支持 posts/xxx.md 与 posts/xxx/index.md 两种结构 */
function listPostFiles(directory, prefix = "") {
  const files = [];

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith("_") || entry.name.startsWith(".")) continue;

    const relative = prefix ? posix.join(prefix, entry.name) : entry.name;
    if (entry.isDirectory()) {
      files.push(...listPostFiles(join(directory, entry.name), relative));
      continue;
    }

    if (entry.name.endsWith(".md")) files.push(relative);
  }

  return files.sort();
}

function readFrontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return null;

  const [, raw, body] = match;
  const data = {};
  let currentKey = "";

  for (const line of raw.split(/\r?\n/)) {
    const entry = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);

    if (entry) {
      currentKey = entry[1];
      data[currentKey] = entry[2].trim();
      continue;
    }

    // 支持 yaml 的多行字符串 / 数组续行，仅用于判断是否为空
    if (currentKey && /^\s+\S/.test(line)) {
      data[currentKey] += ` ${line.trim()}`;
    }
  }

  return { data, body };
}

function stripValue(value) {
  return value.replace(/^["']|["']$/g, "").trim();
}

function parseTags(value) {
  const inline = value.match(/^\[(.*)\]$/);
  const raw = inline ? inline[1].split(",") : value.split(",");

  return raw.map(stripValue).filter(Boolean);
}

function checkPost(file, source) {
  const issues = [];
  const parsed = readFrontmatter(source);
  const add = (level, message) => issues.push({ level, message });

  if (!parsed) {
    add("error", "缺少 frontmatter（文件需要以 --- 开头）");
    return { file, title: file, draft: false, issues };
  }

  const { data, body } = parsed;
  const title = stripValue(data.title ?? "");
  const draft = stripValue(data.draft ?? "") === "true";
  const publishedAt = stripValue(data.publishedAt ?? "");
  const description = stripValue(data.description ?? "");
  const category = stripValue(data.category ?? "");
  const tags = parseTags(stripValue(data.tags ?? ""));
  const cover = stripValue(data.cover ?? "");

  if (!title) add("error", "缺少 title");
  if (!description) add("error", "缺少 description（列表与搜索摘要会用）");
  if (!publishedAt) add("error", "缺少 publishedAt");
  if (!category) add("error", "缺少 category");
  if (!/^(true|false)$/.test(stripValue(data.draft ?? ""))) add("error", "draft 必须是 true 或 false");

  // 模板默认写入 tags: []，空标签数组是允许的写法
  if (stripValue(data.tags ?? "") === "") add("warning", "缺少 tags 字段");
  if (tags.includes("未分类")) add("warning", "标签仍是占位值「未分类」");
  if (PLACEHOLDER_DATES.has(publishedAt)) add("info", "publishedAt 是占位日期 9999-12-31，会固定在列表最前");

  if (publishedAt && /^\d{4}-\d{2}-\d{2}/.test(publishedAt)) {
    const published = new Date(publishedAt);
    if (published.getTime() > Date.now() && !PLACEHOLDER_DATES.has(publishedAt)) {
      add("info", `publishedAt 在未来（${publishedAt}），列表里会排在最前`);
    }
  }

  const contentLength = body.replace(/\s/g, "").length;
  if (contentLength < 50) add("warning", `正文只有 ${contentLength} 个字符，可能还没写完`);

  const headings = [...body.matchAll(/^(#{1,6})\s+\S/gm)].map((match) => match[1].length);
  if (headings.includes(1)) add("warning", "正文里出现了 H1，标题层级请从 H2 开始");
  if (headings.length > 0 && !headings.includes(2)) add("info", "正文没有 H2，文章目录会是空的");

  const fences = (body.match(/^```/gm) ?? []).length;
  if (fences % 2 !== 0) add("error", "代码块没有闭合");

  if (cover) {
    const coverPath = join(POSTS_DIR, posix.dirname(file), cover);
    if (!existsSync(coverPath)) add("error", `封面文件不存在：${cover}`);
  }

  for (const [, alt, src] of body.matchAll(/!\[([^\]]*)\]\(([^)\s]+)/g)) {
    if (!alt.trim()) add("warning", `图片缺少替代文字：${src}`);
    if (/^(https?:)?\/\//.test(src)) continue;

    const assetPath = join(POSTS_DIR, posix.dirname(file), decodeURIComponent(src.split("?")[0]));
    if (!existsSync(assetPath)) add("error", `正文图片不存在：${src}`);
  }

  return { file, title: title || file, draft, issues };
}

function main() {
  const files = listPostFiles(POSTS_DIR);

  const posts = files.map((file) => checkPost(file, readFileSync(join(POSTS_DIR, file), "utf8")));
  const drafts = posts.filter((post) => post.draft);
  const published = posts.filter((post) => !post.draft);
  const total = (level) => posts.reduce((sum, post) => sum + post.issues.filter((i) => i.level === level).length, 0);

  console.log(`共 ${posts.length} 篇文章：已发布 ${published.length}，草稿 ${drafts.length}\n`);

  for (const post of posts) {
    if (post.issues.length === 0) continue;

    const sorted = [...post.issues].sort((a, b) => ISSUE_ORDER.indexOf(a.level) - ISSUE_ORDER.indexOf(b.level));
    console.log(`${post.draft ? "[草稿] " : ""}${post.file} — ${post.title}`);
    for (const issue of sorted) {
      const mark = issue.level === "error" ? "✗" : issue.level === "warning" ? "!" : "·";
      console.log(`  ${mark} ${issue.message}`);
    }
    console.log("");
  }

  if (drafts.length > 0) {
    console.log("草稿（构建时不发布，本地预览可见）：");
    for (const post of drafts) console.log(`  - ${post.file}`);
    console.log("");
  }

  const errors = total("error");
  const warnings = total("warning");
  console.log(`结果：${errors} 个错误，${warnings} 个警告，${total("info")} 条提示`);
  if (errors > 0) process.exitCode = 1;
}

main();
