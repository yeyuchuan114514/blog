#!/usr/bin/env node
/**
 * 新建一篇草稿文章。
 *
 *   npm run new "文章标题"
 *   npm run new -- "文章标题" --slug my-post --category 技术 --tags Astro,前端
 *   npm run new "文章标题" --published    # 直接以发布状态创建
 *
 * 生成 src/content/posts/<slug>.md（默认 draft: true），并创建同名资源目录用于放封面图，
 * frontmatter 的 cover 字段相对于文章所在目录解析。
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";

const POSTS_DIR = join(process.cwd(), "src", "content", "posts");
const VALUE_FLAGS = new Set(["--slug", "--category", "--tags", "--cover"]);

function parseArgs(argv) {
  const options = { title: [], slug: "", category: "", tags: [], cover: "", draft: true };
  const rest = [...argv];

  while (rest.length > 0) {
    const arg = rest.shift();

    if (arg === "--published") {
      options.draft = false;
      continue;
    }

    if (VALUE_FLAGS.has(arg)) {
      const value = rest.shift() ?? "";

      if (arg === "--slug") options.slug = value;
      else if (arg === "--category") options.category = value;
      else if (arg === "--cover") options.cover = value;
      else options.tags = splitList(value);

      continue;
    }

    options.title.push(arg);
  }

  return { ...options, title: options.title.join(" ").trim() };
}

function splitList(value) {
  return value
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function slugify(title) {
  return title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function readCategories() {
  const categories = new Set();

  for (const file of readdirSync(POSTS_DIR)) {
    if (!file.endsWith(".md") || file.startsWith("_")) continue;

    const match = readFileSync(join(POSTS_DIR, file), "utf8").match(/^category:\s*"?([^"\n]+)"?\s*$/m);
    if (match) categories.add(match[1].trim());
  }

  return [...categories].sort((left, right) => left.localeCompare(right, "zh-CN"));
}

/** 输入流在结尾被关闭时 question() 不会 resolve，这里统一转成空字符串 */
function askQuestion(rl, question, fallback = "") {
  const prompt = `${question}${fallback ? ` (${fallback})` : ""}: `;

  return new Promise((resolve) => {
    const onClose = () => resolve(fallback);
    rl.once("close", onClose);
    rl.question(prompt).then(
      (answer) => {
        rl.off("close", onClose);
        resolve(answer.trim() || fallback);
      },
      () => resolve(fallback),
    );
  });
}

async function collectInteractively(categories) {
  if (!stdin.isTTY) {
    return null;
  }

  const rl = createInterface({ input: stdin, output: stdout });

  try {
    const title = await askQuestion(rl, "文章标题");
    if (!title) return null;

    const slug = await askQuestion(rl, "文件名 slug", slugify(title) || "post");
    const hint = categories.length > 0 ? `，已有：${categories.join(" / ")}` : "";
    const category = await askQuestion(rl, `分类${hint}`, categories[0] ?? "随笔");
    const tags = splitList(await askQuestion(rl, "标签（逗号分隔，可留空）"));

    return { title, slug, category, tags, cover: "", draft: true };
  } finally {
    rl.close();
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const categories = readCategories();
  const input = options.title ? options : await collectInteractively(categories);

  if (!input?.title) {
    console.error('缺少文章标题。用法：npm run new -- "文章标题"');
    process.exitCode = 1;
    return;
  }

  const slug = (input.slug || slugify(input.title) || "post").replace(/\.md$/, "");
  const fileName = `${slug}.md`;
  const filePath = join(POSTS_DIR, fileName);

  if (existsSync(filePath)) {
    console.error(`已存在同名文件：src/content/posts/${fileName}`);
    process.exitCode = 1;
    return;
  }

  const category = input.category || categories[0] || "随笔";
  const tags = input.tags.length > 0 ? input.tags : ["未分类"];
  const frontmatter = [
    "---",
    `title: ${JSON.stringify(input.title)}`,
    `description: ${JSON.stringify("")}`,
    `publishedAt: ${today()}`,
    `category: ${JSON.stringify(category)}`,
    `tags: [${tags.map((tag) => JSON.stringify(tag)).join(", ")}]`,
    ...(input.cover ? [`cover: ${JSON.stringify(input.cover)}`] : []),
    `draft: ${input.draft}`,
    "---",
    "",
    "",
  ].join("\n");

  writeFileSync(filePath, frontmatter, "utf8");

  const coverDir = join(POSTS_DIR, slug);
  if (!input.cover && !existsSync(coverDir)) {
    mkdirSync(coverDir, { recursive: true });
    writeFileSync(join(coverDir, ".gitkeep"), "", "utf8");
  }

  console.log(`已创建 src/content/posts/${fileName}`);
  console.log(`状态：draft: ${input.draft}${input.draft ? "（本地预览可见，构建时不发布）" : ""}`);
  console.log("下一步：");
  console.log("  1. 填写 description（必填，用于列表与搜索结果）");
  console.log("  2. 正文写在 frontmatter 之后");
  if (!input.cover) console.log(`  3. 封面图放到 src/content/posts/${slug}/，再填 cover: "cover.png"`);
}

await main();
