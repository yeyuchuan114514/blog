/*
 * Misthaven 发布 — Obsidian 插件（无构建步骤）
 *
 * 把 Obsidian 仓库指向博客的 src/content 目录，即可在 Obsidian 里完成
 * 新建草稿 → 体检 → 本地预览 → 发布。
 */
"use strict";

const obsidian = require("obsidian");
const { App, Modal, Notice, Plugin, PluginSettingTab, Setting, TFile, normalizePath } = obsidian;

const DEFAULT_SETTINGS = {
  repoPath: "",
  postsFolder: "posts",
  branch: "main",
  defaultCategory: "随笔",
  defaultTags: "",
  autoFillDescription: true,
  runChecksOnPublish: true,
  pushAfterCommit: true,
  folderMode: false,
};

const RESERVED_DATES = new Set(["9999-12-31"]);

/* ------------------------------------------------------------------ */
/* 工具函数                                                            */
/* ------------------------------------------------------------------ */

function todayString() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

const PINYIN = {
  爱: "ai",
  安: "an",
  白: "bai",
  本: "ben",
  笔: "bi",
  边: "bian",
  变: "bian",
  别: "bie",
  部: "bu",
  才: "cai",
  操: "cao",
  测: "ce",
  产: "chan",
  常: "chang",
  成: "cheng",
  城: "cheng",
  程: "cheng",
  出: "chu",
  处: "chu",
  传: "chuan",
  春: "chun",
  词: "ci",
  次: "ci",
  从: "cong",
  存: "cun",
  达: "da",
  大: "da",
  带: "dai",
  单: "dan",
  到: "dao",
  道: "dao",
  的: "de",
  等: "deng",
  地: "di",
  第: "di",
  点: "dian",
  电: "dian",
  调: "diao",
  定: "ding",
  东: "dong",
  动: "dong",
  都: "dou",
  读: "du",
  对: "dui",
  多: "duo",
  发: "fa",
  方: "fang",
  分: "fen",
  风: "feng",
  服: "fu",
  改: "gai",
  感: "gan",
  高: "gao",
  个: "ge",
  更: "geng",
  工: "gong",
  功: "gong",
  构: "gou",
  关: "guan",
  管: "guan",
  光: "guang",
  归: "gui",
  过: "guo",
  还: "hai",
  好: "hao",
  和: "he",
  很: "hen",
  后: "hou",
  花: "hua",
  话: "hua",
  环: "huan",
  回: "hui",
  会: "hui",
  基: "ji",
  机: "ji",
  几: "ji",
  记: "ji",
  技: "ji",
  加: "jia",
  间: "jian",
  简: "jian",
  见: "jian",
  建: "jian",
  将: "jiang",
  教: "jiao",
  接: "jie",
  结: "jie",
  解: "jie",
  界: "jie",
  进: "jin",
  经: "jing",
  静: "jing",
  就: "jiu",
  局: "ju",
  觉: "jue",
  开: "kai",
  看: "kan",
  空: "kong",
  口: "kou",
  快: "kuai",
  来: "lai",
  里: "li",
  理: "li",
  力: "li",
  立: "li",
  例: "li",
  连: "lian",
  两: "liang",
  量: "liang",
  了: "le",
  列: "lie",
  流: "liu",
  录: "lu",
  路: "lu",
  论: "lun",
  落: "luo",
  码: "ma",
  没: "mei",
  每: "mei",
  面: "mian",
  名: "ming",
  明: "ming",
  命: "ming",
  目: "mu",
  那: "na",
  内: "nei",
  能: "neng",
  你: "ni",
  年: "nian",
  念: "nian",
  页: "ye",
  排: "pai",
  配: "pei",
  篇: "pian",
  品: "pin",
  平: "ping",
  其: "qi",
  起: "qi",
  气: "qi",
  前: "qian",
  情: "qing",
  请: "qing",
  区: "qu",
  去: "qu",
  全: "quan",
  然: "ran",
  让: "rang",
  人: "ren",
  日: "ri",
  容: "rong",
  如: "ru",
  三: "san",
  色: "se",
  上: "shang",
  少: "shao",
  设: "she",
  身: "shen",
  什: "shen",
  生: "sheng",
  时: "shi",
  实: "shi",
  使: "shi",
  世: "shi",
  事: "shi",
  是: "shi",
  收: "shou",
  手: "shou",
  书: "shu",
  数: "shu",
  术: "shu",
  树: "shu",
  谁: "shui",
  说: "shuo",
  思: "si",
  四: "si",
  素: "su",
  算: "suan",
  随: "sui",
  所: "suo",
  他: "ta",
  它: "ta",
  太: "tai",
  态: "tai",
  题: "ti",
  体: "ti",
  天: "tian",
  条: "tiao",
  听: "ting",
  通: "tong",
  同: "tong",
  统: "tong",
  头: "tou",
  图: "tu",
  外: "wai",
  完: "wan",
  万: "wan",
  网: "wang",
  为: "wei",
  位: "wei",
  文: "wen",
  问: "wen",
  我: "wo",
  无: "wu",
  物: "wu",
  希: "xi",
  系: "xi",
  细: "xi",
  下: "xia",
  先: "xian",
  现: "xian",
  线: "xian",
  相: "xiang",
  想: "xiang",
  向: "xiang",
  小: "xiao",
  效: "xiao",
  写: "xie",
  些: "xie",
  新: "xin",
  心: "xin",
  信: "xin",
  行: "xing",
  形: "xing",
  性: "xing",
  修: "xiu",
  需: "xu",
  许: "xu",
  学: "xue",
  寻: "xun",
  压: "ya",
  亚: "ya",
  言: "yan",
  研: "yan",
  样: "yang",
  要: "yao",
  也: "ye",
  业: "ye",
  一: "yi",
  以: "yi",
  已: "yi",
  意: "yi",
  义: "yi",
  用: "yong",
  有: "you",
  又: "you",
  于: "yu",
  与: "yu",
  语: "yu",
  域: "yu",
  元: "yuan",
  原: "yuan",
  远: "yuan",
  愿: "yuan",
  约: "yue",
  月: "yue",
  越: "yue",
  云: "yun",
  运: "yun",
  在: "zai",
  再: "zai",
  站: "zhan",
  这: "zhe",
  真: "zhen",
  整: "zheng",
  正: "zheng",
  知: "zhi",
  只: "zhi",
  中: "zhong",
  重: "zhong",
  周: "zhou",
  主: "zhu",
  住: "zhu",
  专: "zhuan",
  转: "zhuan",
  装: "zhuang",
  自: "zi",
  子: "zi",
  字: "zi",
  总: "zong",
  走: "zou",
  最: "zui",
  做: "zuo",
  作: "zuo",
  的: "de",
  得: "de",
  着: "zhe",
  我: "wo",
  你: "ni",
  他: "ta",
};

/** 中文标题转拼音 slug：逐字查表，未收录的字跳过，避免整段被抹掉。 */
function slugify(title) {
  const text = String(title).normalize("NFKD");
  let out = "";

  for (const char of text) {
    if (/[a-zA-Z0-9]/.test(char)) {
      out += char.toLowerCase();
      continue;
    }

    if (PINYIN[char]) {
      out += `-${PINYIN[char]}-`;
      continue;
    }

    if (/[\s\p{P}\p{S}]/u.test(char)) out += "-";
  }

  const slug = out.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  return slug || "";
}

function splitList(value) {
  return String(value || "")
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function unquote(value) {
  const text = String(value ?? "").trim();
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) {
    return text.slice(1, -1);
  }
  return text;
}

function parseInlineList(value) {
  const text = String(value ?? "").trim();
  const inner = text.startsWith("[") && text.endsWith("]") ? text.slice(1, -1) : text;

  return splitList(inner).map(unquote);
}

/** 极简 YAML frontmatter 解析：只处理本主题用到的标量、数组与块数组。 */
function parseFrontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return null;

  const [, raw, body] = match;
  const data = {};
  let currentKey = "";
  let blockKey = "";

  for (const line of raw.split(/\r?\n/)) {
    const keyValue = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);

    if (keyValue) {
      const [, key, value] = keyValue;
      currentKey = key;
      blockKey = value === "" ? key : "";
      data[key] = value;
      continue;
    }

    const listItem = line.match(/^\s+-\s*(.+)$/);
    if (listItem && blockKey) {
      data[blockKey] = data[blockKey] ? `${data[blockKey]}, ${listItem[1]}` : listItem[1];
      continue;
    }

    if (currentKey && /^\s+\S/.test(line)) {
      data[currentKey] = `${data[currentKey]} ${line.trim()}`;
    }
  }

  return { data, body };
}

function stripMarkdown(body) {
  return body
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`]*`/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^>\s?/gm, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isFutureDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(value)) return false;
  return new Date(value).getTime() > Date.now();
}

/* ------------------------------------------------------------------ */
/* 命令行执行                                                          */
/* ------------------------------------------------------------------ */

function createRunner(app, plugin) {
  const vaultPath = app.vault.adapter.getBasePath();
  const repoPath = plugin.settings.repoPath.trim() || plugin.guessRepoPath();

  const env = Object.assign({}, process.env, {
    PATH: [
      process.env.PATH,
      "/usr/local/bin",
      "/opt/homebrew/bin",
      `${process.env.HOME}/.local/bin`,
      `${process.env.HOME}/.volta/bin`,
    ]
      .filter(Boolean)
      .join(":"),
  });

  const run = (command) =>
    new Promise((resolve) => {
      if (!repoPath) {
        resolve({ ok: false, code: -1, out: "", err: "还没有设置博客仓库路径" });
        return;
      }

      require("child_process").exec(
        command,
        { cwd: repoPath, env, timeout: 180_000, maxBuffer: 8 * 1024 * 1024 },
        (error, stdout, stderr) => {
          resolve({
            ok: !error,
            code: error ? (typeof error.code === "number" ? error.code : 1) : 0,
            out: stdout || "",
            err: stderr || "",
          });
        },
      );
    });

  return { run, repoPath, vaultPath };
}

/* ------------------------------------------------------------------ */
/* 文章文件判定（支持 posts/xxx.md 与 posts/xxx/index.md）              */
/* ------------------------------------------------------------------ */

function isPostFile(file, postsFolder) {
  if (!file || file.extension !== "md" || file.name.startsWith("_")) return false;

  const root = normalizePath(postsFolder);
  const path = normalizePath(file.path);
  if (!path.startsWith(`${root}/`)) return false;

  const segments = path.slice(root.length + 1).split("/");
  if (segments.some((segment) => segment.startsWith("_") || segment.startsWith("."))) return false;

  // 任意深度的 .md 都算文章；文件夹里的 index.md 也是文章本身
  return true;
}

/* ------------------------------------------------------------------ */
/* 体检                                                                */
/* ------------------------------------------------------------------ */

async function collectPosts(app, plugin) {
  const files = app.vault.getMarkdownFiles().filter((file) => isPostFile(file, plugin.settings.postsFolder));
  const posts = [];

  for (const file of files.sort((a, b) => a.name.localeCompare(b.name))) {
    const source = await app.vault.cachedRead(file);
    posts.push(checkPost(app, file, source));
  }

  return posts;
}

function checkPost(app, file, source) {
  const issues = [];
  const add = (level, message) => issues.push({ level, message });
  const parsed = parseFrontmatter(source);

  if (!parsed) {
    add("error", "缺少 frontmatter（文件需要以 --- 开头）");
    return { file, title: file.basename, draft: false, issues, data: {} };
  }

  const { data, body } = parsed;
  const title = unquote(data.title);
  const draft = unquote(data.draft) === "true";
  const publishedAt = unquote(data.publishedAt);
  const description = unquote(data.description);
  const category = unquote(data.category);
  const tags = parseInlineList(data.tags);
  const cover = unquote(data.cover);

  if (!title) add("error", "缺少 title");
  if (!description) add("error", "缺少 description（列表与搜索摘要会用）");
  if (!publishedAt) add("error", "缺少 publishedAt");
  if (!category) add("error", "缺少 category");
  if (!/^(true|false)$/.test(unquote(data.draft))) add("error", "draft 必须是 true 或 false");
  if (String(data.tags ?? "").trim() === "") add("warning", "缺少 tags 字段");
  if (tags.includes("未分类")) add("warning", "标签仍是占位值「未分类」");
  if (RESERVED_DATES.has(publishedAt)) add("info", "publishedAt 是占位日期 9999-12-31，会固定在列表最前");
  if (isFutureDate(publishedAt) && !RESERVED_DATES.has(publishedAt)) {
    add("info", `publishedAt 在未来（${publishedAt}），列表里会排在最前`);
  }

  const contentLength = body.replace(/\s/g, "").length;
  if (contentLength < 50) add("warning", `正文只有 ${contentLength} 个字符，可能还没写完`);

  const headings = [...body.matchAll(/^(#{1,6})\s+\S/gm)].map((match) => match[1].length);
  if (headings.includes(1)) add("warning", "正文里出现了 H1，标题层级请从 H2 开始");
  if (headings.length > 0 && !headings.includes(2)) add("info", "正文没有 H2，文章目录会是空的");

  const fences = (body.match(/^```/gm) ?? []).length;
  if (fences % 2 !== 0) add("error", "代码块没有闭合");

  const parentPath = file.parent?.path ?? "";
  const exists = (relative) => {
    const target = normalizePath(`${parentPath}/${decodeURIComponent(relative.split("?")[0])}`);
    return app.vault.getAbstractFileByPath(target) instanceof TFile;
  };

  if (cover && !exists(cover)) add("error", `封面文件不存在：${cover}`);

  for (const [, alt, src] of body.matchAll(/!\[([^\]]*)\]\(([^)\s]+)/g)) {
    if (!alt.trim()) add("warning", `图片缺少替代文字：${src}`);
    if (/^(https?:)?\/\//.test(src)) continue;
    if (!exists(src)) add("error", `正文图片不存在：${src}`);
  }

  return { file, title: title || file.basename, draft, issues, data };
}

/* ------------------------------------------------------------------ */
/* 弹窗                                                                */
/* ------------------------------------------------------------------ */

class CheckReportModal extends Modal {
  constructor(app, posts) {
    super(app);
    this.posts = posts;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h2", { text: "文章体检" });

    const drafts = this.posts.filter((post) => post.draft);
    const errors = this.posts.reduce((sum, post) => sum + post.issues.filter((i) => i.level === "error").length, 0);
    const warnings = this.posts.reduce((sum, post) => sum + post.issues.filter((i) => i.level === "warning").length, 0);

    contentEl.createEl("p", {
      text: `共 ${this.posts.length} 篇：已发布 ${this.posts.length - drafts.length}，草稿 ${drafts.length}。${errors} 个错误，${warnings} 个警告。`,
    });

    for (const post of this.posts) {
      if (post.issues.length === 0) continue;

      const section = contentEl.createDiv({ cls: "misthaven-check-post" });
      const heading = section.createEl("h4");
      const link = heading.createEl("a", { text: `${post.draft ? "[草稿] " : ""}${post.title}` });
      link.addEventListener("click", () => {
        this.close();
        this.app.workspace.getLeaf(false).openFile(post.file);
      });

      for (const issue of post.issues) {
        const mark = issue.level === "error" ? "✗" : issue.level === "warning" ? "!" : "·";
        const row = section.createEl("div", { text: `${mark} ${issue.message}` });
        row.style.paddingLeft = "1em";
        row.style.opacity = issue.level === "info" ? "0.7" : "1";
      }
    }

    if (drafts.length > 0) {
      const draftSection = contentEl.createDiv();
      draftSection.createEl("h4", { text: "草稿（构建时不发布，本地预览可见）" });
      for (const post of drafts) draftSection.createEl("div", { text: post.file.basename, cls: "misthaven-draft" });
    }
  }

  onClose() {
    this.contentEl.empty();
  }
}

class NewPostModal extends Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen() {
    const { contentEl } = this;
    const categories = this.plugin.getCategories();
    const state = {
      title: "",
      slug: "",
      category: this.plugin.settings.defaultCategory || categories[0] || "随笔",
      tags: this.plugin.settings.defaultTags,
    };

    contentEl.empty();
    contentEl.createEl("h2", { text: "新建文章" });
    contentEl.createEl("p", {
      text: this.plugin.settings.folderMode
        ? "将生成 posts/<slug>/index.md，封面与插图放在同一目录。"
        : "将生成 posts/<slug>.md，封面放在同名目录里。",
      cls: "setting-item-description",
    });

    new Setting(contentEl).setName("标题").addText((text) =>
      text.setPlaceholder("文章标题").onChange((value) => {
        state.title = value;
        if (!slugTouched) {
          state.slug = slugify(value);
          slugInput.setValue(state.slug);
        }
      }),
    );

    let slugTouched = false;
    let slugInput;
    new Setting(contentEl)
      .setName("文件名 slug")
      .setDesc("留空时由标题自动生成")
      .addText((text) => {
        slugInput = text;
        text.onChange((value) => {
          slugTouched = value.trim() !== "";
          state.slug = value;
        });
      });

    new Setting(contentEl)
      .setName("分类")
      .setDesc(categories.length > 0 ? `已有：${categories.join(" / ")}` : "")
      .addText((text) => text.setValue(state.category).onChange((value) => (state.category = value)));

    new Setting(contentEl)
      .setName("标签")
      .setDesc("用逗号分隔，可留空")
      .addText((text) => text.setValue(state.tags).onChange((value) => (state.tags = value)));

    const footer = contentEl.createDiv({ cls: "modal-button-container" });
    footer.createEl("button", { text: "取消" }).addEventListener("click", () => this.close());
    const submit = footer.createEl("button", { text: "创建草稿", cls: "mod-cta" });
    submit.addEventListener("click", async () => {
      if (!state.title.trim()) {
        new Notice("标题不能为空");
        return;
      }

      this.close();
      await this.plugin.createDraft({
        title: state.title.trim(),
        slug: state.slug.trim(),
        category: state.category.trim(),
        tags: splitList(state.tags),
      });
    });

    const titleInput = contentEl.querySelector("input");
    if (titleInput) titleInput.focus();
  }

  onClose() {
    this.contentEl.empty();
  }
}

/* ------------------------------------------------------------------ */
/* 插件主体                                                            */
/* ------------------------------------------------------------------ */

class MisthavenPublisherPlugin extends Plugin {
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new MisthavenPublisherSettingsTab(this.app, this));

    this.addCommand({
      id: "new-post",
      name: "新建文章草稿",
      callback: () => new NewPostModal(this.app, this).open(),
    });

    this.addCommand({
      id: "check-posts",
      name: "文章体检",
      callback: async () => new CheckReportModal(this.app, await collectPosts(this.app, this)).open(),
    });

    this.addCommand({
      id: "publish-current",
      name: "发布当前文章（关草稿并提交）",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!isPostFile(file, this.settings.postsFolder)) return false;
        if (!checking) this.publish(file);
        return true;
      },
    });

    this.addCommand({
      id: "unpublish-current",
      name: "撤回当前文章为草稿",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!isPostFile(file, this.settings.postsFolder)) return false;
        if (!checking) this.setDraft(file, true);
        return true;
      },
    });

    this.addCommand({
      id: "start-preview",
      name: "本地预览（启动 npm run dev）",
      callback: () => this.startPreview(),
    });

    this.addCommand({
      id: "stop-preview",
      name: "停止本地预览",
      callback: () => this.stopPreview(),
    });

    this.addCommand({
      id: "open-dev-site",
      name: "在浏览器打开本地预览",
      callback: () => this.openPreviewUrl(),
    });

    this.statusBarEl = this.addStatusBarItem();
    this.updateStatusBar();

    this.addRibbonIcon("pen-line", "新建文章草稿", () => new NewPostModal(this.app, this).open());
    this.addRibbonIcon("list-checks", "文章体检", async () =>
      new CheckReportModal(this.app, await collectPosts(this.app, this)).open(),
    );
    this.addRibbonIcon("rocket", "发布当前文章", async () => {
      const file = this.app.workspace.getActiveFile();
      if (!file) {
        new Notice("请先打开一篇文章");
        return;
      }
      await this.publish(file);
    });

    this.addStatusBarItem();
  }

  onunload() {
    this.stopPreview();
  }

  /* ---------------- 设置 ---------------- */

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  guessRepoPath() {
    const base = this.app.vault.adapter.getBasePath?.() ?? "";
    // 仓库指向 src/content 时，上两级就是博客根目录
    return base.replace(/[\\/]src[\\/]content$/, "");
  }

  runner() {
    return createRunner(this.app, this);
  }

  getCategories() {
    const categories = new Set();

    for (const file of this.app.vault.getMarkdownFiles()) {
      if (!isPostFile(file, this.settings.postsFolder)) continue;
      const cache = this.app.metadataCache.getFileCache(file);
      const category = cache?.frontmatter?.category;
      if (typeof category === "string" && category.trim()) categories.add(category.trim());
    }

    return [...categories].sort((a, b) => a.localeCompare(b, "zh-CN"));
  }

  /* ---------------- 文章操作 ---------------- */

  async createDraft({ title, slug, category, tags }) {
    const folder = normalizePath(this.settings.postsFolder);
    const baseName = (slug || slugify(title) || "post").replace(/\.md$/, "");
    const folderMode = Boolean(this.settings.folderMode);
    const toPath = (name) => (folderMode ? `${folder}/${name}/index.md` : `${folder}/${name}.md`);

    let name = baseName;
    let counter = 2;

    while (this.app.vault.getAbstractFileByPath(normalizePath(toPath(name)))) {
      name = `${baseName}-${counter}`;
      counter += 1;
    }

    const lines = [
      "---",
      `title: ${JSON.stringify(title)}`,
      `description: ${JSON.stringify("")}`,
      `publishedAt: ${todayString()}`,
      `category: ${JSON.stringify(category || "随笔")}`,
      `tags: [${(tags.length > 0 ? tags : ["未分类"]).map((tag) => JSON.stringify(tag)).join(", ")}]`,
      "draft: true",
      "---",
      "",
      `## ${title}`,
      "",
      "",
    ];

    const path = normalizePath(toPath(name));
    const parent = path.slice(0, path.lastIndexOf("/"));
    if (!this.app.vault.getAbstractFileByPath(parent)) {
      await this.app.vault.createFolder(parent).catch(() => undefined);
    }

    const file = await this.app.vault.create(path, lines.join("\n"));

    // 单文件模式下另外建同名目录放封面图；文件夹模式下 index.md 就在资源目录里
    if (!folderMode) {
      const assetFolder = normalizePath(`${folder}/${name}`);
      if (!this.app.vault.getAbstractFileByPath(assetFolder)) {
        await this.app.vault.createFolder(assetFolder).catch(() => undefined);
      }
    }

    await this.app.workspace.getLeaf(false).openFile(file);
    new Notice(`已创建草稿：${folderMode ? `${name}/index.md` : `${name}.md`}`);
  }

  async setDraft(file, draft) {
    await this.app.vault.process(file, (content) => {
      if (/^draft:\s*(true|false)\s*$/m.test(content)) {
        return content.replace(/^draft:\s*(true|false)\s*$/m, `draft: ${draft}`);
      }

      return content.replace(/^---\r?\n([\s\S]*?)\r?\n---/, (block, inner) => `---\n${inner}\ndraft: ${draft}\n---`);
    });

    new Notice(draft ? "已撤回为草稿" : "已标记为发布");
  }

  async fillDescription(file) {
    const source = await this.app.vault.read(file);
    const parsed = parseFrontmatter(source);
    if (!parsed || unquote(parsed.data.description)) return false;

    const plain = stripMarkdown(parsed.body);
    if (!plain) return false;

    const summary = plain.length > 100 ? `${plain.slice(0, 100)}…` : plain;
    await this.app.vault.process(file, (content) =>
      content.replace(/^description:\s*(""|'')?\s*$/m, `description: ${JSON.stringify(summary)}`),
    );

    return true;
  }

  async publish(file) {
    if (this.settings.autoFillDescription) {
      const filled = await this.fillDescription(file);
      if (filled) new Notice("已根据正文自动补全 description");
    }

    if (this.settings.runChecksOnPublish) {
      const source = await this.app.vault.read(file);
      const report = checkPost(this.app, file, source);
      const errors = report.issues.filter((issue) => issue.level === "error");

      if (errors.length > 0) {
        new CheckReportModal(this.app, [report]).open();
        new Notice("还有错误未修复，已取消发布");
        return;
      }
    }

    await this.setDraft(file, false);
    await this.commitAndPush(file, "publish");
  }

  async commitAndPush(file, action) {
    const { run } = this.runner();
    const relative = file.path;
    const message = `post: ${action} ${file.basename.replace(/\.md$/, "")}`;

    const add = await run(`git add -- "${relative}"`);
    if (!add.ok) {
      new Notice(`git add 失败：${(add.err || add.out).trim().split("\n").pop()}`);
      return;
    }

    const commit = await run(`git commit -m ${JSON.stringify(message)}`);
    if (!commit.ok && !/nothing to commit/i.test(commit.out + commit.err)) {
      new Notice(`git commit 失败：${(commit.err || commit.out).trim().split("\n").pop()}`);
      return;
    }

    if (!this.settings.pushAfterCommit) {
      new Notice("已提交到本地仓库（未推送）");
      return;
    }

    const push = await run(`git push origin ${this.settings.branch}`);
    new Notice(
      push.ok ? "已推送，GitHub Actions 正在发布" : `推送失败：${(push.err || push.out).trim().split("\n").pop()}`,
    );
  }

  /* ---------------- 本地预览 ---------------- */

  startPreview() {
    if (this.previewProcess) {
      new Notice("本地预览已经在运行");
      return;
    }

    const { repoPath } = this.runner();
    if (!repoPath) {
      new Notice("请先在插件设置里填写博客仓库路径");
      return;
    }

    const { spawn } = require("child_process");
    const child = spawn("npm", ["run", "dev"], {
      cwd: repoPath,
      env: Object.assign({}, process.env, {
        PATH: [process.env.PATH, "/usr/local/bin", "/opt/homebrew/bin"].join(":"),
      }),
      shell: false,
      detached: true,
    });

    this.previewProcess = child;
    this.previewOutput = "";

    const capture = (chunk) => {
      this.previewOutput += chunk.toString();
      const match = this.previewOutput.match(/http:\/\/localhost:(\d+)/);
      if (match && !this.previewUrl) {
        this.previewUrl = match[0];
        new Notice(`本地预览已启动：${this.previewUrl}`);
        this.updateStatusBar();
      }
    };

    child.stdout.on("data", capture);
    child.stderr.on("data", capture);
    child.on("exit", () => {
      this.previewProcess = undefined;
      this.previewUrl = undefined;
      this.updateStatusBar();
    });

    new Notice("正在启动本地预览…");
  }

  stopPreview() {
    if (!this.previewProcess) return;
    try {
      // npm run dev 会再派生 astro，杀进程组才能一起收掉
      process.kill(-this.previewProcess.pid, "SIGTERM");
    } catch {
      this.previewProcess.kill("SIGTERM");
    }
    this.previewProcess = undefined;
    this.previewUrl = undefined;
    this.updateStatusBar();
    new Notice("已停止本地预览");
  }

  openPreviewUrl() {
    if (!this.previewUrl) {
      new Notice("本地预览还没有启动");
      return;
    }
    require("electron").shell.openExternal(this.previewUrl);
  }

  updateStatusBar() {
    if (!this.statusBarEl) return;
    this.statusBarEl.setText(this.previewUrl ? `预览 ${this.previewUrl.replace("http://", "")}` : "");
  }
}

class MisthavenPublisherSettingsTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("博客仓库路径")
      .setDesc("Astro 项目根目录（含 package.json 的目录）。留空时按当前仓库位置自动推断。")
      .addText((text) =>
        text
          .setPlaceholder(this.plugin.guessRepoPath())
          .setValue(this.plugin.settings.repoPath)
          .onChange(async (value) => {
            this.plugin.settings.repoPath = value.trim();
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("文章目录")
      .setDesc("相对于仓库根目录，默认 posts")
      .addText((text) =>
        text.setValue(this.plugin.settings.postsFolder).onChange(async (value) => {
          this.plugin.settings.postsFolder = value.trim() || "posts";
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl).setName("默认分类").addText((text) =>
      text.setValue(this.plugin.settings.defaultCategory).onChange(async (value) => {
        this.plugin.settings.defaultCategory = value.trim();
        await this.plugin.saveSettings();
      }),
    );

    new Setting(containerEl)
      .setName("默认标签")
      .setDesc("新建草稿时填入，逗号分隔")
      .addText((text) =>
        text.setValue(this.plugin.settings.defaultTags).onChange(async (value) => {
          this.plugin.settings.defaultTags = value;
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl).setName("发布分支").addText((text) =>
      text.setValue(this.plugin.settings.branch).onChange(async (value) => {
        this.plugin.settings.branch = value.trim() || "main";
        await this.plugin.saveSettings();
      }),
    );

    new Setting(containerEl)
      .setName("自动补全 description")
      .setDesc("发布时若 description 为空，用正文开头自动填写")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.autoFillDescription).onChange(async (value) => {
          this.plugin.settings.autoFillDescription = value;
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl)
      .setName("发布前体检")
      .setDesc("有错误时中止发布")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.runChecksOnPublish).onChange(async (value) => {
          this.plugin.settings.runChecksOnPublish = value;
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl)
      .setName("文件夹模式")
      .setDesc("新建文章时生成 posts/<slug>/index.md，把封面和插图放在同一目录；关闭时生成 posts/<slug>.md")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.folderMode).onChange(async (value) => {
          this.plugin.settings.folderMode = value;
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl)
      .setName("提交后自动推送")
      .setDesc("推送到远端触发 GitHub Actions 部署")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.pushAfterCommit).onChange(async (value) => {
          this.plugin.settings.pushAfterCommit = value;
          await this.plugin.saveSettings();
        }),
      );
  }
}

module.exports = MisthavenPublisherPlugin;
module.exports.default = MisthavenPublisherPlugin;
