# bolg

跑在 Cloudflare Workers 上的极简博客：Hono + Markdown，无数据库，文章随代码部署。

## 开发

```sh
npm install
npm run dev      # http://localhost:5173
npm run check    # 类型检查
npm test         # 单元测试
npm run build    # 输出 dist/index.js
```

## 写文章

在 `src/content/` 新建 `.md`，文件名即 URL（`hello.md` → `/posts/hello`）：

```md
---
title: 文章标题
date: 2026-12-16
description: 一句话摘要
tags: 写作, 笔记
---

正文从二级标题开始写，页面已有 h1 标题。
```

首页按 `date` 倒序排列。正文里的 `##` 标题自动生成锚点 id。

图片放在 `public/img/`，统一用 WebP（动图也用动画 WebP），引用 `/img/xxx.webp`。

## 页面

| 路径 | 内容 |
| --- | --- |
| `/` | 文章列表（分页，每页 4 篇）+ 搜索框 |
| `/posts/<slug>` | 文章详情（目录、代码高亮、上下篇） |
| `/archive` | 按年份归档 |
| `/about` | 关于页（`src/about.md`） |
| `/search?q=` | 站内搜索（标题、摘要、正文、标签） |
| `/tags/<标签>` | 按标签筛选 |
| `/feed.xml` | RSS 订阅 |

## 部署

```sh
npx wrangler login
npm run deploy
```

首次部署会在账号下创建名为 `blog` 的 Worker。自定义域名在 Cloudflare 控制台的 Worker 设置里绑定，或在 `wrangler.jsonc` 加 `routes`。

## 结构

```
src/index.ts        路由
src/pages.ts        各页面 HTML
src/components.ts   布局、导航、文章列表等片段
src/posts.ts        文章解析、排序、搜索、归档
src/markdown.ts     Markdown 渲染、代码高亮、目录
src/client.js       主题切换、代码复制、目录高亮
src/style.css       样式（明暗主题，可手动切换）
src/content/*.md    文章
src/about.md        关于页
src/other.md        其他页
public/             静态资源（文章图片）
vite.config.ts      dev server + Workers 构建
wrangler.jsonc      Worker 配置
```
