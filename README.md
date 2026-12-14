# 毛选研读 · 静心版（静态网页）

把原 Android App（`maoxuan-study` v3.3）改造成纯静态网页：**1–4 卷共 159 篇**，去掉「影像成片」幕，AI 生成内容全部**提前固化为静态 JSON**，无需后端、无需 API Key、无网络请求，可托管在 GitHub Pages。

## 目录结构

```
maoxuan-web/
├── index.html          主页面（单页应用）
├── css/style.css       样式（明暗双主题）
├── js/app.js           全部交互逻辑
├── data/
│   ├── index.json      目录索引（51 KB，首屏加载）
│   └── v1.json ~ v4.json  各卷全文与学习数据（按需加载）
├── tools/build_data.py 数据固化生成器（从原 App assets 重建数据，可选）
└── README.md
```

## 上传到 GitHub Pages

1. 注册 GitHub → 新建仓库（建议名 `maoxuan-web`），设为 **Public**。
2. 把本目录**全部文件上传**到仓库根目录（保持 `css/`、`js/`、`data/` 结构）。
   - 可直接把文件夹拖进网页版上传框；或用 Git：
     ```
     cd maoxuan-web
     git init
     git add .
     git commit -m "init: 毛选研读静心版"
     git remote add origin https://github.com/你的用户名/maoxuan-web.git
     git push -u origin main
     ```
3. 仓库 **Settings → Pages** → Build and deployment：
   - Source 选 **Deploy from a branch**
   - Branch 选 `main`，目录选 `/ (root)` → Save
4. 等待 1–2 分钟，访问：`https://你的用户名.github.io/maoxuan-web/`

> 若仓库名不是 `maoxuan-web`，把链接末尾换成你的仓库名。
> 根目录已有 `.nojekyll` 空文件，避免 Jekyll 处理导致资源 404。

## 本地预览（上传前先自测）

在本目录执行任一命令，再浏览器打开 `http://localhost:8000`：

```
python -m http.server 8000
```

> 不要直接双击 `index.html`——浏览器会拦截本地 `fetch`，需用上述本地服务器或 GitHub Pages。

## 功能对照（与原 App）

| 原 App | 网页版 |
|---|---|
| 第1幕 身临其境 | ✅ 场景三维背景（逐字派生自原文） |
| 第2幕 临危抉择 | ✅ 依据导图选择题 |
| 第3幕 历史回响 | ✅ 作者判断脉络 |
| 第4幕 回读原文 | ✅ 全文 + 段落批注 + 字号 + 进度 |
| 第5幕 影像成片 | ❌ 按要求移除 |
| 第6幕 导图拼图 | ✅ 本地出题（归位 / 辨伪） |
| 第7幕 精要导图 + 掩卷试讲 | ✅ 折叠导图 + 掩卷试讲本地 rubric 自查 |
| 第8幕 活学活用 | ✅ 固化场景题 + 引导式自评 + 参考答案 |
| 感悟合集 / 存档 | ✅ localStorage 本机存档 |
| 在线 AI / API Key | ❌ 全部预生成固化，无网络 |

## 合规提示

- 页面已标注「AI 辅助生成、仅供参考」。
- 原文引句来自原文结构导图；2027-01-01 起毛选原文进入公有领域，但整理本的注释/校点仍受保护，本页未使用整理本注释。
- 内容为个人非商业研读用途；若日后要发布传播，请自行确认当地法规与平台规则。
