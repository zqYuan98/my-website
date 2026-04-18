# Edge 收藏夹导入与智能分类设计

## Context
当前项目已经具备个人导航站的基础能力：公开导航首页、管理后台、分类管理、收藏项管理、SQLite 持久化，以及基础 API。

现阶段用户的主要诉求是把 Edge 浏览器收藏夹迁移到这个导航站中，但用户过往在浏览器里的分类习惯并不稳定，因此不能只做“原样导入”。用户希望导入后能逐步整理，并且后续支持智能分类，且能接入第三方 AI 服务，例如 DeepSeek。

经过讨论，已明确以下边界：
- 首版导入来源是 **Edge 导出的 HTML 书签文件**
- 首版导入策略采用 **导入即建议**：先解析，再给出规则+AI 的分类建议，最后由用户确认后写库
- 智能分类采用 **混合模式**：规则优先，AI 补充
- AI 在首版中 **只给建议，不自动写入数据库**
- AI 接入采用 **通用 Provider 接口层**，DeepSeek 作为第一个实现，而不是把业务逻辑直接绑死到单一供应商

这次设计的目标是：在保证导入安全、可回看、可确认的前提下，为后续的智能整理能力打下稳定扩展点。

## Existing Project Context
当前项目关键落点如下：
- 后台入口：[src/app/admin/page.tsx](src/app/admin/page.tsx)
- 后台主界面：[src/components/admin-panel.tsx](src/components/admin-panel.tsx)
- 收藏数据访问层：[src/lib/db.ts](src/lib/db.ts)
- 正式数据模型：[src/db/schema.ts](src/db/schema.ts)
- 现有收藏 API：[src/app/api/bookmarks/route.ts](src/app/api/bookmarks/route.ts)、[src/app/api/bookmarks/[id]/route.ts](src/app/api/bookmarks/[id]/route.ts)
- 现有分类 API：[src/app/api/categories/route.ts](src/app/api/categories/route.ts)、[src/app/api/categories/[id]/route.ts](src/app/api/categories/[id]/route.ts)

当前系统只有“正式数据”层，没有“导入预览 / 待确认”层，因此需要新增一套临时导入数据结构与流程。

## Recommended Approach
采用三层导入架构：
1. **解析层**：将 Edge HTML 解析成统一中间结构，不直接写正式书签表
2. **建议层**：先规则分类，再对难判项调用 AI，统一输出“建议分类 / 建议标签 / 原因 / 置信度”
3. **执行层**：用户在预览页确认或修改后，才将结果批量写入正式表

这样可以让“导入安全性”和“智能能力”解耦：
- 即使 AI 失败，导入链路依然可用
- 即使未来换 AI 供应商，也不需要重写导入流程
- 即使未来支持 Chrome、Raindrop 等其他导入源，也可以复用同一中间结构和后半段流程

## User Flow
### 1. 进入导入入口
在后台 [src/components/admin-panel.tsx](src/components/admin-panel.tsx) 新增“导入 Edge 收藏夹”入口。

推荐不要放在弹窗里完成全流程，而是进入单独页面：
- [src/app/admin/import/page.tsx](src/app/admin/import/page.tsx)
- [src/app/admin/import/[jobId]/page.tsx](src/app/admin/import/[jobId]/page.tsx)

原因：导入预览可能包含大量记录，需要筛选、批量修改、冲突处理，单独页面比弹窗更适合。

### 2. 上传并解析 HTML
用户上传 Edge 导出的 HTML 文件后：
- 解析出书签标题、URL、原始文件夹路径、时间信息（如存在）
- 生成一条 import job
- 为每条书签生成 import item

这一阶段不写入正式 `bookmarks` 表。

### 3. 规则分类
对 import items 执行本地规则分类：
- 域名规则
- 标题关键词规则
- 原始文件夹路径规则

规则层输出：
- 推荐分类
- 推荐标签
- 命中原因
- 置信度

### 4. AI 补充建议
对这些项目调用 AI：
- 规则未命中
- 命中多个分类且冲突
- 标题或域名过于模糊，规则置信度不足

AI 层只返回结构化建议，不直接入库。

### 5. 导入预览
用户进入预览页面，查看每一条记录：
- 原始标题
- 原始 URL
- 原始文件夹路径
- 推荐分类
- 推荐标签
- 建议来源（rule / ai / mixed）
- 置信度
- 原因
- 是否与现有书签重复
- 当前导入决定（import / skip）

用户可以手动修改分类、标签、导入决定。

### 6. 确认导入
只有在用户确认后，系统才：
- 创建或关联正式书签
- 关联标签
- 记录导入来源

同时返回导入结果摘要：
- 成功导入数量
- 跳过数量
- 冲突数量
- 需要后续手动整理的数量

## Scope
### Included in MVP
- Edge HTML 文件上传
- HTML 解析为统一中间结构
- 导入会话（job + items）持久化
- 规则分类
- AI 补充建议
- 导入预览页面
- 用户修改分类/标签/导入决定
- 确认后写入正式表
- 通用 AI Provider 接口
- DeepSeek 作为首个 Provider 实现

### Explicitly Excluded from MVP
- 自动覆盖现有书签
- 多文件批量导入
- 导入历史回滚
- AI 自动创建大量新分类
- AI 自动改标题或重写摘要
- 整库批量重分类
- 多轮 AI 纠偏对话

## Data Model Changes
### Existing Tables Reused
继续使用现有正式表：
- `categories`
- `bookmarks`
- `tags`
- `bookmark_tags`

### New Tables
#### `import_jobs`
表示一次导入任务。

建议字段：
- `id`
- `source`（固定首版为 `edge_html`）
- `status`（`uploaded` / `classified` / `reviewing` / `finalized` / `failed`）
- `fileName`
- `totalCount`
- `createdAt`
- `updatedAt`

#### `import_items`
表示一次导入任务中的单条候选书签。

建议字段：
- `id`
- `jobId`
- `rawTitle`
- `rawUrl`
- `rawFolderPath`
- `rawAddDate`（可选）
- `suggestedCategoryName`
- `suggestedCategoryId`（如可映射到现有分类）
- `suggestedTags`（JSON 文本）
- `suggestedBy`（`rule` / `ai` / `mixed`）
- `confidence`
- `reason`
- `duplicateBookmarkId`（如检测到重复）
- `selectedCategoryId`
- `selectedTags`（JSON 文本）
- `decision`（`pending` / `import` / `skip`）
- `createdAt`
- `updatedAt`

### Optional Formal Table Fields
正式 `bookmarks` 表可选增加以下字段之一：
- `source`：如 `manual` / `edge_import`
- `importJobId`：追踪来源导入任务

这不是 MVP 的必需项，但若要支持以后追踪导入来源，会有帮助。

## Service Layer Design
建议新增以下服务文件：

- [src/lib/import/edge-parser.ts](src/lib/import/edge-parser.ts)
  - 只负责解析 Edge HTML
  - 输出统一中间结构

- [src/lib/import/rule-classifier.ts](src/lib/import/rule-classifier.ts)
  - 只负责规则分类
  - 基于域名、标题关键词、原始文件夹路径给出建议

- [src/lib/import/ai-provider.ts](src/lib/import/ai-provider.ts)
  - 定义统一 AI Provider 接口
  - 约束输入输出结构

- [src/lib/import/providers/deepseek.ts](src/lib/import/providers/deepseek.ts)
  - DeepSeek 的具体实现
  - 负责把统一请求转换成 DeepSeek 兼容调用

- [src/lib/import/import-service.ts](src/lib/import/import-service.ts)
  - 编排导入流程：上传、解析、规则分类、AI 补充、生成 import job/items

- [src/lib/import/finalize-import.ts](src/lib/import/finalize-import.ts)
  - 读取用户确认结果
  - 写入 `bookmarks / tags / bookmark_tags`

## Classification Design
### Rule-first Layer
规则层优先处理容易判断的项目，减少 API 成本并提高稳定性。

规则来源：
1. 域名规则
   - 如 `github.com` → 开发
   - `figma.com` → 设计
2. 标题关键词规则
   - 如“教程 / 文档 / SDK / API” → 开发
   - “设计 / 灵感 / 配色 / UI” → 设计
3. 原始文件夹路径规则
   - 用户历史分类虽不稳定，但仍是有效辅助信号

规则层输出：
- `suggestedCategory`
- `suggestedTags`
- `confidence`
- `reason`

目标不是百分之百正确，而是先稳定处理掉高置信项。

### AI Supplement Layer
AI 只处理规则无法高置信判断的条目：
- 无规则命中
- 多规则冲突
- 标题/域名信息不足

AI 输出必须是结构化结果：
- `suggestedCategory`
- `suggestedTags`
- `reason`
- `confidence`

AI 不允许直接操作数据库。

## AI Provider Design
### Provider Abstraction
业务层不直接依赖 DeepSeek，而是通过统一接口访问：
- 例如 `classifyImportItems(items, categories)`

接口层负责：
- 接收待分类条目与当前分类上下文
- 返回统一建议结构
- 隐藏供应商差异

### DeepSeek as First Adapter
首版用 DeepSeek 作为第一个 adapter，但实现放在 provider 目录下，而不是散落在导入业务逻辑里。

建议环境变量：
- `AI_PROVIDER=deepseek`
- `AI_BASE_URL=...`
- `AI_API_KEY=...`
- `AI_MODEL=...`

这样后续切换到其他兼容提供商时，业务层不需要改。

## API Design
建议新增以下路由：

- [src/app/api/import/edge/route.ts](src/app/api/import/edge/route.ts)
  - 上传并解析 Edge HTML
  - 创建 import job

- [src/app/api/import/[jobId]/route.ts](src/app/api/import/[jobId]/route.ts)
  - 获取某次导入任务及其预览数据

- [src/app/api/import/[jobId]/classify/route.ts](src/app/api/import/[jobId]/classify/route.ts)
  - 对 pending 项执行规则+AI 建议

- [src/app/api/import/[jobId]/items/[itemId]/route.ts](src/app/api/import/[jobId]/items/[itemId]/route.ts)
  - 修改单条记录的分类、标签和导入决定

- [src/app/api/import/[jobId]/finalize/route.ts](src/app/api/import/[jobId]/finalize/route.ts)
  - 将确认后的导入结果写入正式表

这些路由需要延续现有后台鉴权策略，与 [src/lib/auth.ts](src/lib/auth.ts) 和现有 `/api/bookmarks`、`/api/categories` 风格保持一致。

## UI Design
### Import Entry
在 [src/components/admin-panel.tsx](src/components/admin-panel.tsx) 的收藏管理区域新增“导入 Edge 收藏夹”按钮。

### Import Screens
推荐新增：
- [src/app/admin/import/page.tsx](src/app/admin/import/page.tsx)
  - 上传入口页
- [src/app/admin/import/[jobId]/page.tsx](src/app/admin/import/[jobId]/page.tsx)
  - 导入预览页

### Preview Capabilities
预览页至少支持：
- 查看全部待导入记录
- 按“建议来源 / 冲突 / 重复 / 待确认”筛选
- 修改分类和标签
- 选择导入或跳过
- 查看建议原因和置信度
- 统一确认导入

## Duplicate Handling
首版使用保守去重：
- 以 URL 为主键判断是否已存在
- 若发现重复，不自动覆盖
- 在预览中标记为：已存在 / 可跳过 / 可手动处理

这能最大限度避免污染已有导航数据。

## Error Handling
首版必须覆盖以下失败场景：

1. HTML 文件无效
- 无法解析为 Edge 收藏夹格式
- 无可导入 `<A>` 节点
- 返回明确错误，不创建正式书签

2. 单条记录数据缺失
- 缺标题或 URL
- 保留在预览中，但默认 `skip`

3. AI 调用失败
- 超时、配置缺失、Provider 返回异常
- 保留规则结果，不阻断整个导入任务

4. 重复冲突
- 发现已存在 URL
- 不自动覆盖，仅提示冲突并等待用户处理

## Testing Plan
### Parser Tests
验证：
- Edge HTML 中的标题、URL、文件夹路径是否提取正确
- 中文标题、特殊字符 URL、嵌套文件夹是否能正确解析

### Rule Classification Tests
验证：
- 域名规则是否命中正确分类
- 标题关键词规则是否误判过多
- 原始文件夹路径是否作为有效辅助信号参与推荐

### AI Integration Tests
验证：
- 待分类输入能正确送入 Provider
- Provider 返回结构能正确落到 import items
- AI 调用失败时能安全降级到规则结果

### End-to-end Flow Tests
验证：
- 上传 → 解析 → 建议 → 修改 → 确认导入完整链路
- 冲突项不会自动覆盖
- skip 项不会写入正式表
- 导入后前台与后台列表都能正确展示

## Implementation Order
推荐实施顺序：
1. 扩展 schema，新增 `import_jobs / import_items`
2. 完成 Edge HTML 解析器
3. 新增导入上传入口与预览页面骨架
4. 做规则分类层
5. 完成最终确认导入写库
6. 定义通用 AI Provider 接口
7. 接入 DeepSeek adapter
8. 完成预览页中的 AI 建议展示和人工修正交互

## Why This Design
这套设计优先解决的是“安全导入”和“可控整理”，而不是盲目追求一步到位的全自动智能化。

对于当前用户的真实问题——历史收藏很多、原始分类不稳定、希望逐步整理并未来接入 AI——最合适的路线不是自动重分类，而是：
- 先完整接住数据
- 再给出建议
- 由用户确认
- 最后落库

这样既降低了误判成本，也给 DeepSeek 等第三方 AI 的接入留足了扩展空间。
