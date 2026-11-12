# 快知速览 (QuickDigest) · 科技与前沿资讯速览

多维一手信源聚合、自动化抓取去重聚类、客观精炼提炼的每日资讯速览平台。支持 Gemini / GPT 封面模型生成、Cloudflare R2 对象存储托管、Cloudflare Workers / Pages 极速部署。

---

## 核心特性

- 🌐 **全方位多信源矩阵**：涵盖官方技术博客（OpenAI、Anthropic、Google AI、GitHub 等）、全球权威科技媒体（TechCrunch、Ars Technica、Wired、MIT 科技评论等）、创新产品（Product Hunt）与极客社区（Hacker News、Solidot、少数派、Hugging Face 论文）。
- 🎯 **非黑盒确定性初筛**：通过 URL 规范化、标题语义与实体聚类去重，结合公信力权重、新鲜度衰减与多源交叉热度进行确定性算法打分。
- 🎨 **Gemini / GPT 封面模型自适应**：
  - 支持 **Gemini 图像模型**（如 `gemini-3.1-flash-image`）通过 OpenAI-compatible `/chat/completions` 多模态格式自动提取返回图像；
  - 兼容 GPT 图像模型（`gpt-image-*`、`dall-e-3`）的 `/images/generations` 接口；
  - 自动回退保障：若未启用封面模型或生成失败，自动回退到文章原始 `og:image`。
- ☁️ **Cloudflare R2 存储支持**：配置 R2 密钥后，每日封面图自动上传至 Cloudflare R2 存储桶，支持绑定自定义 CDN 域名。
- ⚡ **Cloudflare Workers 部署就绪**：预置 `wrangler.jsonc` 与 `public/_redirects`，一键部署为 Cloudflare Workers 单页应用（SPA）。
- 🚫 **纯粹阅读体验**：移除冗余复杂的邮箱订阅弹窗与营销商单，专注高效阅读与出处溯源。

---

## 环境变量配置 (`.env`)

```bash
# 1. LLM 接口配置（支持各类 OpenAI-compatible 代理或原生接口）
LLM_API_KEY=your_api_key
LLM_BASE_URL=https://cpa.bytesnex.site/v1
LLM_MODEL=gemini-3.5-flash-lite

# 2. 封面图像模型配置
# 开启模型封面生成：true / false
DIGEST_ENABLE_COVER_MODEL=true
# 封面模型：支持 gemini-3.1-flash-image 或 gpt-image-1 等
DIGEST_COVER_MODEL=gemini-3.1-flash-image

# 3. Cloudflare R2 存储配置（可选，不配置时保存在本地 public/images/）
R2_ACCOUNT_ID=your_cloudflare_account_id
R2_ACCESS_KEY_ID=your_r2_access_key_id
R2_SECRET_ACCESS_KEY=your_r2_secret_access_key
R2_BUCKET_NAME=your_r2_bucket_name
R2_PUBLIC_URL=https://img.yourdomain.com
```

---

## 本地开发与生成

```bash
# 安装依赖
bun install

# 启动本地开发服务 (http://localhost:3000)
bun run dev

# 采集信源并生成今日资讯速览
bun run digest:generate

# 强制重新生成今日内容
bun run digest:generate --force
```

---

## 自动化测试

```bash
# 运行确定性故事筛选测试
bun run digest:test:picker

# 运行信源抓取测试（Mock 离线稳定测试，覆盖全部 16+ 个信源）
bun run digest:test:sources

# 运行实时网络信源探测（可选）
bun run digest:test:sources:live
```

---

## Cloudflare 部署

项目内置 `wrangler`，已配置单页应用（SPA）重定向规则：

```bash
# 构建并部署到 Cloudflare Workers
bun run deploy

# 或构建并部署到 Cloudflare Pages
bun run pages:deploy
```
