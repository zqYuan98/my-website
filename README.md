# Lobster Nav

一个适合个人与少量共享的导航网站，用来替代 Edge 收藏夹。

## 特性

- 分类、标签、置顶、搜索
- 网站与文章统一收纳
- `/admin` 管理页
- SQLite 持久化
- Docker 部署到 VPS

## 本地运行

```bash
npm install
cp .env.example .env
npm run dev
```

默认管理口令读取 `ADMIN_PASSWORD`。

## Edge 收藏夹导入

1. 在 Edge 中打开“收藏夹管理”。
2. 使用“导出收藏夹”得到 HTML 文件。
3. 登录 `/admin` 后点击“导入 Edge 收藏夹”。
4. 上传 HTML，先在预览页检查分类建议、重复项、标签和导入决定。
5. 确认无误后再执行“确认导入全部”。

注意：
- 导入不会直接覆盖现有收藏。
- 检测到重复 URL 时会先标记出来，默认不会自动覆写。
- AI 建议是可选的，只用于补充分类和标签建议。

## AI 导入建议配置

导入功能的 AI 建议是可选的，并且只用于给出分类建议，不会直接写入正式书签数据。

需要启用时，在 `.env` 中配置：

```bash
AI_PROVIDER=deepseek
AI_BASE_URL=https://api.deepseek.com/v1
AI_API_KEY=your-key
AI_MODEL=deepseek-chat
```

如果未配置这些变量，导入流程仍可继续运行，只使用规则分类结果。
AI 返回异常时也不会阻断整个导入流程。

## 管理后台

- `/admin` 需要 `ADMIN_PASSWORD`
- `/admin/import` 与 `/admin/import/[jobId]` 同样受后台鉴权保护
- 导入完成后，首页 `/` 会立即显示新写入的收藏项

## Docker

```bash
docker compose up -d --build
```

首次运行会自动创建 `data/app.db`。
