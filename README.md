# Inkprint

> AI writes its own. I write mine.
>
> AI 写的是 AI 的，我写的才是我的。

Inkprint is a mobile-first daily journal plugin for Obsidian. It brings quick capture, Markdown checkboxes, future tasks, tags, statistics, search, long-form notes, and vault management into one focused workspace while keeping plain Markdown as the source of truth.

## Features

- Write daily entries directly beneath the calendar date.
- Keep in-progress quick captures as local, per-day drafts so reopening or refreshing the view does not lose text.
- Follow Obsidian's Daily Notes core plugin folder, date format, template, and existing files when configured. If it is unavailable, use Inkprint's configurable own folder, which defaults to `Inkprint/`.
- Create only missing daily notes from the configured template, resolving Obsidian's `{{date}}`, `{{time}}`, and `{{title}}` placeholders for the selected date. Existing notes and their properties are left untouched.
- Edit a saved entry in place without changing its timestamp or block ID.
- Press `Enter` for a new line and `Cmd/Ctrl+Enter` to save, with IME composition handled safely.
- Turn any entry into a collectible PNG share card saved to `Attachments/`. Cards support playful, soft-line, and clean styles, an optional ink-drop character, customizable footer text, and a locally generated QR code.
- Create standard Markdown checkboxes from the future task list and toggle them directly in place.
- Review completion rates and overdue tasks by week, month, or all time.
- Schedule a future task with `@YYYY-MM-DD`; it resurfaces on the chosen date.
- Link daily entries and long-form notes with native Obsidian block links, then review incoming and outgoing context together.
- Attach any file from the composer. Images show thumbnails, while PDFs, audio, video, and other files follow Obsidian's attachment path and link settings.
- Pick dates with today, tomorrow, 7-day, 30-day shortcuts, or a full month calendar.
- On mobile, show the selected week by default and pull down the calendar handle to reveal the full month.
- Switch from quick capture to deep writing with the current draft or a blank note. Deep writing creates a standalone Markdown file from the selected folder's template, preserves template properties and core date placeholders, keeps a Daily return link, and opens immediately in Obsidian's native editor.
- Browse related entries by tag and search across the workspace.
- Browse folders and notes in the vault overview, detect templates, rename folders, and create or edit Markdown files. Deletion uses Obsidian's native confirmation and trash settings.
- Share the same page state between the desktop sidebar and the mobile drawer.
- On mobile, writing opens in a dedicated keyboard-aware bottom sheet; tags appear only when requested. Desktop keeps the compact progressive composer. Mobile navigation reuses Obsidian's native action bar with an Inkprint sidebar action and one accent create button.
- Use Obsidian 1.13 or later and its declarative plugin settings API.

## Where your data lives

When Obsidian's Daily Notes core plugin is configured, Inkprint follows its folder, date format, and template. Otherwise it uses the Inkprint folder setting and creates that folder plus the missing daily note on the first save:

| Content | Default path |
| --- | --- |
| Daily entries | Obsidian Daily Notes when configured, otherwise `Inkprint/YYYY-MM-DD.md` |
| Long-form notes | `Longform/<title>.md` |
| Book index | `Books/` |

Daily entries stay compact plain Markdown with stable inline block IDs. Extra `journal-meta` metadata is added only for edited or structured entries, so ordinary notes do not show a metadata row in Obsidian. Regular checkboxes remain standard Markdown so Obsidian's native search and other plugins can read them. Inkprint also recognizes the legacy Thino/Knomo formats `- HH:mm`, `- HH:mm:ss`, and `- [ ] HH:mm` without migrating or rewriting existing files.

## Installation

### Community plugins

1. Open **Settings → Community plugins → Browse** in Obsidian.
2. Search for **Inkprint** and install it.
3. Enable the plugin.

Inkprint requires Obsidian **1.13.0 or later** and works on desktop and mobile.

### Manual installation

Copy `main.js`, `manifest.json`, and `styles.css` into your vault's plugin folder. With the default Obsidian configuration folder, the path is:

```text
<Vault>/.obsidian/plugins/inkprint/
```

Restart Obsidian, then enable **Inkprint** under Community plugins.

## Development

```bash
npm install
npm test
npm run typecheck
npm run build
```

The production build writes `main.js` to the repository root. A GitHub release must include:

- `main.js`
- `manifest.json`
- `styles.css`

Pushing a version tag also runs the release workflow, which tests and rebuilds the plugin, creates GitHub build provenance attestations, and publishes those three files.

## Privacy

Inkprint runs entirely locally. It contains no accounts, telemetry, remote AI, advertising, or network requests, and only accesses the current vault.

## License

Copyright (C) 2026 spikek

Inkprint is licensed under the GNU General Public License v3.0. See [LICENSE](LICENSE) for the full terms.

---

## 中文说明

Inkprint 是一个移动端优先的 Obsidian 日记插件。它把随手记录、Markdown checkbox、来日清单、标签、统计、搜索、长文和 Vault 文件管理放在同一个主视图里，同时保持 Markdown 为标准数据源。

### 当前能力

- 从日期下方直接写 Daily 记录。
- 未发送的快记会按日期保存为本地草稿，刷新视图或重新打开后仍可恢复。
- Obsidian 日记核心插件已配置时，沿用它的目录、日期格式、模板与已有文件；未配置或禁用时，使用 Inkprint 自己的可配置目录，默认是 `Inkprint/`。
- 仅在日记文件缺失时按配置模板创建，并按所选日期解析 Obsidian 的 `{{date}}`、`{{time}}`、`{{title}}`；已有日记及其属性不会被改写。
- 已发送的 Inkprint 记录可回到输入框原位编辑，保持时间与块 ID 不变。
- `Enter` 插入换行，`Cmd/Ctrl+Enter` 保存记录，并兼容中文输入法组合状态。
- 将任意记录生成带小墨滴角色、手绘线条和品牌宣言的收藏式 PNG 分享卡，保存到 `Attachments/`。
- 快记可一键切换到深写：携带当前草稿或从空白开始，按目标文件夹模板创建独立 Markdown，保留模板属性与 Obsidian 日期变量，在 Daily 保留返回入口，并立即交给 Obsidian 原生编辑器继续写作。
- 分享卡支持俏皮墨滴、轻柔线条和极简文字三种风格；底部署名与本地生成二维码可自定义，二维码默认指向 Inkprint 仓库。
- 从来日清单新建标准 Markdown 待办，并直接勾选回写。
- 在来日清单中按本周、本月或全部查看完成率与逾期情况。
- 用“未来待办”选择日期并写入 `@YYYY-MM-DD`，到指定日期重新浮现。
- 输入框可直接选择并关联其他 Daily 记录或长文，自动插入 Obsidian block link，并在“查看关联”中集中展示双向上下文。
- 输入框可添加任意附件；图片显示缩略图，PDF、音频、视频和其他文件按 Obsidian 的附件路径与链接设置插入。
- “未来待办”按钮内置今天、明天、7 天、30 天快捷日期和完整月历。
- 手机端日历默认只展示所选日期所在的一周，下拉日历把手可展开完整月，上拉可收起回本周。
- 从输入框创建独立长文，可选择任意目录，并自动套用该目录的 Template。
- 按标签浏览所有相关记录，并在工作区中搜索。
- 在文件总览中浏览文件夹、检测 Template、重命名文件夹、新建或编辑 Markdown；删除交由 Obsidian 原生确认与回收站设置处理。
- 桌面侧栏与手机抽屉共享同一套页面状态。
- 手机端的写作入口会打开独立的键盘友好底部面板，标签仅在主动点击时展开；桌面端继续使用简洁的渐进式输入卡片。
- 手机端直接复用 Obsidian 原生底部工具栏，并注入 Inkprint 侧栏入口与单一强调色新建按钮；抽屉衔接 Obsidian 原生顶部工具栏。
- 使用 Obsidian 1.13+ 声明式插件设置 API。

### 数据位置

启用 Obsidian 日记核心插件时，Inkprint 会直接沿用其中的目录、日期格式和模板；以下路径仅作为后备：

| 内容 | 默认路径 |
| --- | --- |
| Daily | `Daily/YYYY-MM-DD.md` |
| 长文 | `Longform/长文标题.md` |
| 书籍索引 | `Books/` |

Daily 记录保持紧凑的纯 Markdown 和稳定的内联块 ID。只有已编辑或带结构化信息的记录才附加 `journal-meta`，普通随笔不会在 Obsidian 正文中显示额外元数据行。普通 checkbox 保持标准 Markdown 写法，可以被 Obsidian 原生搜索和其他插件读取。Inkprint 也会只读识别 Thino/Knomo 常见的 `- HH:mm`、`- HH:mm:ss` 和 `- [ ] HH:mm` 旧日记格式，无需迁移或改写原文件。

### 手动安装

将 `main.js`、`manifest.json` 和 `styles.css` 放入：

```text
<Vault>/.obsidian/plugins/inkprint/
```

重启 Obsidian 后在第三方插件中启用“Inkprint”。

推送版本标签时，发布 workflow 会自动运行测试与构建、生成 GitHub 构建来源证明，并发布 `main.js`、`manifest.json` 和 `styles.css`。

### 隐私

当前版本完全本地运行：不包含账号、遥测、远程 AI、广告或网络请求。插件只访问当前 Vault。

### 许可证

Copyright (C) 2026 spikek

本项目使用 GNU General Public License v3.0，完整条款见 [LICENSE](LICENSE)。
