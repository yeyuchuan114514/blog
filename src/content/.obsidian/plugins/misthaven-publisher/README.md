# Misthaven 发布（Obsidian 插件）

把 Obsidian 仓库指向博客的 `src/content` 目录，就能在 Obsidian 里完成 **新建草稿 → 体检 → 本地预览 → 发布**，不用再切终端。

## 安装

这个插件是本地插件，没有上架社区市场。

1. 在 Obsidian 里「打开文件夹作为仓库」，选择 `blog/src/content`
2. 打开「设置 → 第三方插件」，关闭安全模式，在「已安装插件」里启用 **Misthaven 发布**
3. 进入插件设置，确认「博客仓库路径」是 Astro 项目根目录（默认会从 `src/content` 向上推断）
4. 插件是 CommonJS 写法，但仓库根 `package.json` 有 `"type": "module"`。若 Obsidian 加载时报 `require is not defined`，在 `blog/src/content/.obsidian/` 下新建 `package.json`，内容写 `{"type":"commonjs"}`

## 能做什么

| 命令                           | 作用                                                              |
| :----------------------------- | :---------------------------------------------------------------- |
| 新建文章草稿                   | 弹窗填标题、分类、标签，自动生成 `posts/<slug>.md` 与同名图片目录 |
| 文章体检                       | 列出全部文章的 frontmatter 问题、草稿清单和缺失的图片             |
| 发布当前文章                   | 补全 description → 体检 → 改 `draft: false` → git commit → push   |
| 撤回当前文章为草稿             | 把 `draft` 改回 `true`                                            |
| 本地预览 / 停止预览 / 打开预览 | 启动 `npm run dev`，状态栏显示端口，点开浏览器                    |

左侧栏还有三个按钮：新建草稿、体检、发布。

### 新建文章

中文标题会自动转成拼音 slug，例如「用 Astro 做一个站点」→ `yong-astro-zuo-yi-ge-zhan-dian`。未收录的生僻字会跳过，可以在弹窗里手动改 slug。同名文件会自动加 `-2` 后缀，不会覆盖。

两种输出结构由设置里的「文件夹模式」决定：

| 模式         | 生成                                      | 适合               |
| :----------- | :---------------------------------------- | :----------------- |
| 关闭（默认） | `posts/<slug>.md` + 同名目录放封面        | 短文               |
| 开启         | `posts/<slug>/index.md`，正文与图片同目录 | 长文、多图、带附录 |

两种结构的文章 URL 相同（`/posts/<slug>`），可以混用。

### 文章体检

检查项与仓库里的 `npm run drafts` 一致：

- 缺 `title` / `description` / `publishedAt` / `category` / `draft`
- `draft` 不是布尔值、`tags` 字段缺失
- 正文过短、出现 H1、代码块未闭合
- 封面图或正文图片找不到、图片缺替代文字
- 占位日期 `9999-12-31`、未来日期

错误会让「发布当前文章」中止，警告和提示只展示。

### 发布流程

1. `description` 为空时，用正文前 100 字自动补全（可在设置里关闭）
2. 体检有错误就停下
3. 把 `draft` 改为 `false`
4. `git add` 这篇文章 → `git commit` → `git push origin main`
5. GitHub Actions 收到推送后构建并部署到 GitHub Pages

推送失败（没有远端权限、分支名不对）会弹提示，不会静默失败。

## 设置项

| 设置                 | 默认     | 说明                     |
| :------------------- | :------- | :----------------------- |
| 博客仓库路径         | 自动推断 | 含 `package.json` 的目录 |
| 文章目录             | `posts`  | 相对于仓库根目录         |
| 默认分类             | `随笔`   | 新建草稿时填入           |
| 默认标签             | 空       | 新建草稿时填入，逗号分隔 |
| 发布分支             | `main`   | push 的目标分支          |
| 自动补全 description | 开       | 发布时从正文生成摘要     |
| 发布前体检           | 开       | 有错误时中止发布         |
| 提交后自动推送       | 开       | 关闭时只提交到本地       |

## 限制

- 只在桌面端可用（需要调用 `git` 和 `npm`）
- 依赖系统 PATH 里的 `git`、`npm`；常见安装路径已加入 PATH
- 前端界面只提供中文文案
- 没有上架社区市场，更新需要手动替换 `main.js`

## 开发

`main.js` 是手写的 CommonJS 文件，不经过打包，改完在 Obsidian 里禁用再启用插件即可生效。用到的 Obsidian API 只有 `Plugin`、`Modal`、`Setting`、`Notice`、`TFile`、`normalizePath`。
