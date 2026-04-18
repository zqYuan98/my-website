# Edge 收藏夹导入与智能分类 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为现有导航站增加 Edge 收藏夹 HTML 导入、规则优先 + AI 补充的分类建议、预览确认后写库的完整链路。

**Architecture:** 在现有正式书签数据层之外新增导入会话层（`import_jobs` / `import_items`），把“解析”“分类建议”“最终写库”拆成独立模块。规则分类与 AI Provider 解耦，首版通过统一接口接入 DeepSeek，但 AI 只返回建议，不直接修改正式数据。

**Tech Stack:** Next.js 16 App Router、TypeScript、SQLite、Drizzle ORM、Zod、React Hook Form、Vitest、Testing Library

---

## File Structure

### Existing files to modify
- `package.json` — 添加测试脚本与测试依赖
- `src/db/schema.ts` — 新增导入任务与导入项表定义；可选增加正式书签来源字段
- `src/lib/db.ts` — 增加 import job / import item 的读写函数，以及 finalize 时的正式写库辅助函数
- `src/lib/validators.ts` — 增加导入相关 schema（上传、分类、单条修正、确认导入）
- `src/components/admin-panel.tsx` — 增加“导入 Edge 收藏夹”入口
- `src/app/admin/page.tsx` — 保持入口可达，必要时补充 import 链接提示
- `src/app/globals.css` — 如导入页需要表格、筛选区样式，则做最小补充
- `.env.example` — 增加 AI Provider 相关环境变量示例
- `README.md` — 补充导入与 AI 配置说明

### New backend files
- `src/lib/import/types.ts` — 导入中间结构与建议结果类型
- `src/lib/import/edge-parser.ts` — 解析 Edge HTML 为统一结构
- `src/lib/import/rule-classifier.ts` — 规则分类器
- `src/lib/import/ai-provider.ts` — 通用 AI Provider 接口与 provider 选择器
- `src/lib/import/providers/deepseek.ts` — DeepSeek adapter
- `src/lib/import/import-service.ts` — 上传、解析、规则分类、AI 补充、持久化 import job/items 的编排
- `src/lib/import/finalize-import.ts` — 将确认后的 import items 写入正式表
- `src/app/api/import/edge/route.ts` — 上传并创建导入任务
- `src/app/api/import/[jobId]/route.ts` — 获取导入任务与预览数据
- `src/app/api/import/[jobId]/classify/route.ts` — 对待判定项执行规则 + AI 建议
- `src/app/api/import/[jobId]/items/[itemId]/route.ts` — 修改单条导入项的分类、标签、decision
- `src/app/api/import/[jobId]/finalize/route.ts` — 确认导入并写库

### New frontend files
- `src/app/admin/import/page.tsx` — 上传入口页
- `src/app/admin/import/[jobId]/page.tsx` — 导入预览页
- `src/components/import/upload-form.tsx` — HTML 文件上传表单
- `src/components/import/import-preview-table.tsx` — 导入预览列表
- `src/components/import/import-item-editor.tsx` — 单条记录分类/标签/dedup 决策编辑器
- `src/components/import/import-filters.tsx` — 按建议来源、冲突、decision 筛选
- `src/components/import/finalize-summary.tsx` — 最终导入结果摘要

### Test files
- `src/lib/import/edge-parser.test.ts`
- `src/lib/import/rule-classifier.test.ts`
- `src/lib/import/ai-provider.test.ts`
- `src/lib/import/finalize-import.test.ts`
- `src/app/api/import/edge/route.test.ts`
- `src/app/api/import/[jobId]/finalize/route.test.ts`
- `src/components/import/upload-form.test.tsx`
- `src/components/import/import-preview-table.test.tsx`
- `src/components/import/import-item-editor.test.tsx`
- `src/test/db.ts`
- `src/test/fixtures/edge-bookmarks-basic.html`
- `src/test/fixtures/edge-bookmarks-nested.html`

### Notes for implementers
- 不要把导入逻辑塞进 `src/components/admin-panel.tsx` 或 route 文件；复杂逻辑必须放在 `src/lib/import/*`
- 首版不做自动覆盖正式书签，重复 URL 只允许 `skip` 或手动确认导入为新项（若产品没有显式要求，不实现“覆盖”）
- AI 仅补充建议；即使 AI 失败，整个导入流程仍必须可用
- 若项目当前没有测试基础设施，先补 Vitest，再开始功能开发

---

### Task 1: 建立测试基础设施与夹具

**Files:**
- Modify: `package.json`
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`
- Create: `src/test/db.ts`
- Create: `src/test/fixtures/edge-bookmarks-basic.html`
- Create: `src/test/fixtures/edge-bookmarks-nested.html`

- [ ] **Step 1: Write the failing config smoke test**

```ts
// src/lib/import/edge-parser.test.ts
import { describe, expect, it } from "vitest";

describe("test infrastructure", () => {
  it("runs vitest in this project", () => {
    expect(true).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails because Vitest is missing**

Run: `npm --prefix /d/website run test -- --run`
Expected: FAIL with missing `test` script or missing `vitest`

- [ ] **Step 3: Add minimal test setup**

```json
// package.json
{
  "scripts": {
    "test": "vitest",
    "test:run": "vitest run"
  },
  "devDependencies": {
    "vitest": "^3.2.4",
    "jsdom": "^26.1.0",
    "@testing-library/react": "^16.3.0",
    "@testing-library/dom": "^10.4.1",
    "@testing-library/jest-dom": "^6.6.3"
  }
}
```

```ts
// vitest.config.ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
  },
});
```

```ts
// src/test/db.ts
export function useTestDatabase() {
  process.env.DATABASE_URL = `./data/test-${Date.now()}.db`;
}
```

- [ ] **Step 4: Add representative Edge fixture files**

Also call `useTestDatabase()` in DB-touching tests before importing `@/lib/db`, so tests do not share the development SQLite file.

- [ ] **Step 5: Run tests to verify the test setup passes**

Include one flat fixture and one nested-folder fixture with Chinese titles and duplicate URLs.

- [ ] **Step 5: Run tests to verify the test setup passes**

Run: `npm --prefix /d/website run test:run`
Expected: PASS for the smoke test

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json vitest.config.ts src/test
git commit -m "test: add vitest setup for import workflow"
```

---

### Task 2: 扩展 schema，增加导入任务与导入项表

**Files:**
- Modify: `src/db/schema.ts`
- Modify: `src/lib/db.ts`
- Test: `src/lib/import/finalize-import.test.ts`

- [ ] **Step 1: Write the failing schema-level test for import table behavior**

```ts
import { describe, expect, it } from "vitest";
import { createImportJob, getImportJob } from "@/lib/db";

describe("import job persistence", () => {
  it("creates an edge_html import job with pending items", () => {
    const id = createImportJob({ source: "edge_html", fileName: "bookmarks.html", totalCount: 2 });
    const job = getImportJob(id);
    expect(job?.source).toBe("edge_html");
    expect(job?.status).toBe("uploaded");
  });
});
```

- [ ] **Step 2: Run the single test to verify it fails**

Run: `npm --prefix /d/website run test:run -- src/lib/import/finalize-import.test.ts`
Expected: FAIL with missing import tables or missing DB helpers

- [ ] **Step 3: Add the new table definitions in `src/db/schema.ts`**

Add:
- `importJobs`
- `importItems`
- enums via text columns for `status`, `suggestedBy`, `decision`

Use fields from the spec exactly; keep `suggestedTags` / `selectedTags` as JSON text in MVP.

- [ ] **Step 4: Add minimal DB helpers in `src/lib/db.ts`**

Implement focused helpers:
- `createImportJob`
- `createImportItems`
- `getImportJob`
- `getImportItemsByJobId`
- `updateImportItem`
- `updateImportJobStatus`

Do not implement AI or parser logic here.

- [ ] **Step 5: Ensure DB bootstrap creates the new tables**

If `initializeDatabase()` still uses manual SQL bootstrap, extend it to create the import tables too.

- [ ] **Step 5.1: Make DB tests isolated and repeatable**

Before each DB-touching test file, set a test-specific `DATABASE_URL` and reset modules before importing `@/lib/db`, because the current DB module opens SQLite at import time.

Example pattern:

```ts
import { beforeEach, vi } from "vitest";

beforeEach(async () => {
  vi.resetModules();
  process.env.DATABASE_URL = `./data/test-${crypto.randomUUID()}.db`;
});
```

- [ ] **Step 6: Run tests again**

Run: `npm --prefix /d/website run test:run -- src/lib/import/finalize-import.test.ts`
Expected: PASS for import job creation assertions

- [ ] **Step 7: Commit**

```bash
git add src/db/schema.ts src/lib/db.ts src/lib/import/finalize-import.test.ts
git commit -m "feat: add import job persistence layer"
```

---

### Task 3: 实现 Edge HTML 解析器

**Files:**
- Create: `src/lib/import/types.ts`
- Create: `src/lib/import/edge-parser.ts`
- Test: `src/lib/import/edge-parser.test.ts`
- Test fixtures: `src/test/fixtures/edge-bookmarks-basic.html`, `src/test/fixtures/edge-bookmarks-nested.html`

- [ ] **Step 1: Write failing parser tests for flat and nested bookmarks**

```ts
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseEdgeBookmarksHtml } from "@/lib/import/edge-parser";

describe("parseEdgeBookmarksHtml", () => {
  it("extracts title, url, and folder path", () => {
    const html = readFileSync("src/test/fixtures/edge-bookmarks-basic.html", "utf8");
    const items = parseEdgeBookmarksHtml(html);
    expect(items[0]).toMatchObject({
      title: "GitHub",
      url: "https://github.com/",
      folderPath: ["开发"],
    });
  });

  it("preserves nested folder path order", () => {
    const html = readFileSync("src/test/fixtures/edge-bookmarks-nested.html", "utf8");
    const items = parseEdgeBookmarksHtml(html);
    expect(items[0].folderPath).toEqual(["工作", "前端", "参考"]);
  });
});
```

- [ ] **Step 2: Run parser tests to verify they fail**

Run: `npm --prefix /d/website run test:run -- src/lib/import/edge-parser.test.ts`
Expected: FAIL with missing parser implementation

- [ ] **Step 3: Define the import item intermediate type**

```ts
export type ParsedImportItem = {
  title: string;
  url: string;
  folderPath: string[];
  folderPathText: string;
  addDate?: string;
};
```

- [ ] **Step 4: Implement a minimal parser in `src/lib/import/edge-parser.ts`**

Requirements:
- Parse `<A>` nodes only
- Track enclosing folder names in order
- Skip nodes without URL
- Preserve Chinese text
- Return deterministic array order matching the HTML source

- [ ] **Step 5: Add one invalid-HTML test**

Verify invalid or empty HTML returns `[]` instead of throwing uncaught errors.

- [ ] **Step 6: Run parser tests again**

Run: `npm --prefix /d/website run test:run -- src/lib/import/edge-parser.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/lib/import/types.ts src/lib/import/edge-parser.ts src/lib/import/edge-parser.test.ts src/test/fixtures
git commit -m "feat: parse edge bookmark html into import items"
```

---

### Task 4: 实现规则分类器

**Files:**
- Create: `src/lib/import/rule-classifier.ts`
- Test: `src/lib/import/rule-classifier.test.ts`
- Modify: `src/lib/import/types.ts`

- [ ] **Step 1: Write failing tests for domain, keyword, and folder path classification**

```ts
import { describe, expect, it } from "vitest";
import { classifyByRules } from "@/lib/import/rule-classifier";

describe("classifyByRules", () => {
  it("maps github.com to 开发", () => {
    const result = classifyByRules({ title: "GitHub", url: "https://github.com/", folderPath: ["杂项"] }, ["开发", "设计"]);
    expect(result.suggestedCategoryName).toBe("开发");
    expect(result.suggestedBy).toBe("rule");
  });

  it("falls back to folder path keywords", () => {
    const result = classifyByRules({ title: "Some Link", url: "https://example.com", folderPath: ["工作", "前端"] }, ["开发", "设计"]);
    expect(result.suggestedCategoryName).toBe("开发");
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

Run: `npm --prefix /d/website run test:run -- src/lib/import/rule-classifier.test.ts`
Expected: FAIL with missing classifier

- [ ] **Step 3: Define the suggestion result type**

Include:
- `suggestedCategoryName`
- `suggestedTags`
- `suggestedBy`
- `confidence`
- `reason`
- `needsAi`

- [ ] **Step 4: Implement a minimal rule engine**

Rules to include in MVP:
- domain map (`github.com`, `figma.com`, `sspai.com`)
- title keyword map (`教程`, `文档`, `SDK`, `API`, `设计`, `灵感`, `UI`)
- folder path keyword map (`前端`, `设计`, `阅读`, `资讯`)

Mark entries with low-confidence or conflicting matches as `needsAi: true`.

- [ ] **Step 5: Add a low-confidence test**

Verify unknown links return `needsAi: true` instead of fabricating a strong category.

- [ ] **Step 6: Run tests again**

Run: `npm --prefix /d/website run test:run -- src/lib/import/rule-classifier.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/lib/import/rule-classifier.ts src/lib/import/rule-classifier.test.ts src/lib/import/types.ts
git commit -m "feat: add rule-based import classification"
```

---

### Task 5: 定义通用 AI Provider 接口与 DeepSeek adapter

**Files:**
- Create: `src/lib/import/ai-provider.ts`
- Create: `src/lib/import/providers/deepseek.ts`
- Test: `src/lib/import/ai-provider.test.ts`
- Modify: `.env.example`
- Modify: `README.md`

- [ ] **Step 1: Write failing tests for provider selection and DeepSeek request shaping**

```ts
import { describe, expect, it } from "vitest";
import { getAiProvider } from "@/lib/import/ai-provider";

describe("getAiProvider", () => {
  it("returns the deepseek adapter when AI_PROVIDER=deepseek", () => {
    process.env.AI_PROVIDER = "deepseek";
    expect(getAiProvider().name).toBe("deepseek");
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm --prefix /d/website run test:run -- src/lib/import/ai-provider.test.ts`
Expected: FAIL with missing provider files

- [ ] **Step 3: Implement the provider interface**

Use a small interface:

```ts
export interface ImportAiProvider {
  name: string;
  classify(items: PendingAiItem[], categories: string[]): Promise<AiSuggestion[]>;
}
```

- [ ] **Step 4: Implement the DeepSeek adapter**

Requirements:
- Read `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`
- Send one structured prompt for a small batch of pending items
- Parse JSON-only response
- On malformed output, throw a controlled error

- [ ] **Step 5: Document the env contract**

Add to `.env.example` and `README.md`:
- `AI_PROVIDER`
- `AI_BASE_URL`
- `AI_API_KEY`
- `AI_MODEL`

- [ ] **Step 6: Run tests again**

Run: `npm --prefix /d/website run test:run -- src/lib/import/ai-provider.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/lib/import/ai-provider.ts src/lib/import/providers/deepseek.ts src/lib/import/ai-provider.test.ts .env.example README.md
git commit -m "feat: add pluggable ai provider layer for import suggestions"
```

---

### Task 6: 编排上传、解析、规则分类和 AI 补充

**Files:**
- Create: `src/lib/import/import-service.ts`
- Test: `src/app/api/import/edge/route.test.ts`
- Modify: `src/lib/db.ts`
- Modify: `src/lib/import/types.ts`

- [ ] **Step 1: Write a failing API/service test for creating an import job from uploaded HTML**

```ts
import { describe, expect, it } from "vitest";
import { createImportFromEdgeHtml } from "@/lib/import/import-service";

describe("createImportFromEdgeHtml", () => {
  it("creates an uploaded job and persisted import items", async () => {
    const result = await createImportFromEdgeHtml({
      fileName: "bookmarks.html",
      html: "<DT><H3>开发</H3><DL><p><DT><A HREF=\"https://github.com/\">GitHub</A>",
    });
    expect(result.jobId).toBeTypeOf("number");
    expect(result.totalCount).toBe(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm --prefix /d/website run test:run -- src/app/api/import/edge/route.test.ts`
Expected: FAIL with missing service

- [ ] **Step 3: Implement import-service orchestration**

Sequence:
1. parse HTML
2. create `import_job`
3. persist `import_items`
4. run rule classification immediately
5. mark ambiguous entries as pending AI
6. if provider is configured, run AI enrichment for pending items
7. update job status to `reviewing`

- [ ] **Step 4: Keep AI optional**

If no provider is configured:
- do not fail the import
- keep AI-needed items with low confidence and empty AI fields

- [ ] **Step 5: Run tests again**

Run: `npm --prefix /d/website run test:run -- src/app/api/import/edge/route.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/lib/import/import-service.ts src/app/api/import/edge/route.test.ts src/lib/import/types.ts src/lib/db.ts
git commit -m "feat: orchestrate edge import classification pipeline"
```

---

### Task 7: 实现导入 API 路由

**Files:**
- Create: `src/app/api/import/edge/route.ts`
- Create: `src/app/api/import/[jobId]/route.ts`
- Create: `src/app/api/import/[jobId]/classify/route.ts`
- Create: `src/app/api/import/[jobId]/items/[itemId]/route.ts`
- Create: `src/app/api/import/[jobId]/finalize/route.ts`
- Modify: `src/lib/validators.ts`
- Test: `src/app/api/import/[jobId]/finalize/route.test.ts`

- [ ] **Step 1: Write failing route tests for auth and shape validation**

Test cases:
- unauthenticated upload returns `401`
- invalid payload returns `400`
- finalize with empty import job returns a controlled error

- [ ] **Step 2: Run tests to verify failure**

Run: `npm --prefix /d/website run test:run -- src/app/api/import/[jobId]/finalize/route.test.ts`
Expected: FAIL with missing routes or validators

- [ ] **Step 3: Add import-specific Zod schemas**

Add validators for:
- HTML upload payload
- update import item payload
- finalize payload
- jobId / itemId coercion

- [ ] **Step 4: Implement the routes with existing auth style**

Each mutating route must:
- call `isAdminAuthenticated()`
- validate request body via Zod
- call a single focused import service/helper
- return JSON only

- [ ] **Step 5: Implement `GET /api/import/[jobId]`**

Return:
- job metadata
- preview items
- duplicate flags
- counts by decision/source

- [ ] **Step 6: Run route tests again**

Run: `npm --prefix /d/website run test:run -- src/app/api/import/[jobId]/finalize/route.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/app/api/import src/lib/validators.ts src/app/api/import/[jobId]/finalize/route.test.ts
git commit -m "feat: add import api routes"
```

---

### Task 8: 实现最终确认导入写库逻辑

**Files:**
- Create: `src/lib/import/finalize-import.ts`
- Test: `src/lib/import/finalize-import.test.ts`
- Modify: `src/lib/db.ts`

- [ ] **Step 1: Write failing tests for finalize behavior**

Cover:
- `decision=import` creates bookmarks and tags
- `decision=skip` does not create bookmarks
- duplicate URLs are not auto-overwritten
- import job status becomes `finalized`

- [ ] **Step 2: Run tests to verify failure**

Run: `npm --prefix /d/website run test:run -- src/lib/import/finalize-import.test.ts`
Expected: FAIL with missing finalize function

- [ ] **Step 3: Implement `finalizeImportJob(jobId)`**

Requirements:
- read selected category/tags from import items
- create tags if missing
- create bookmark only for `decision=import`
- skip duplicates unless the spec explicitly allows another path
- update import job status + return counts

- [ ] **Step 4: Keep formal-table writes isolated**

Do not duplicate bookmark/tag write logic across routes. `finalize-import.ts` should be the only place that coordinates formal writes for imports.

- [ ] **Step 5: Run finalize tests again**

Run: `npm --prefix /d/website run test:run -- src/lib/import/finalize-import.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/lib/import/finalize-import.ts src/lib/import/finalize-import.test.ts src/lib/db.ts
git commit -m "feat: finalize reviewed imports into bookmarks"
```

---

### Task 9: 构建导入上传页与入口

**Files:**
- Create: `src/app/admin/import/page.tsx`
- Create: `src/components/import/upload-form.tsx`
- Modify: `src/components/admin-panel.tsx`
- Test: `src/components/import/upload-form.test.tsx`

- [ ] **Step 1: Write failing UI test for upload form submission**

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UploadForm } from "@/components/import/upload-form";

describe("UploadForm", () => {
  it("submits a selected html file", async () => {
    const onSubmit = vi.fn();
    render(<UploadForm onSubmit={onSubmit} />);
    const file = new File(["<html></html>"], "bookmarks.html", { type: "text/html" });
    fireEvent.change(screen.getByLabelText("Edge 收藏夹 HTML 文件"), { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: "开始解析" }));
    expect(onSubmit).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm --prefix /d/website run test:run -- src/components/import/upload-form.test.tsx`
Expected: FAIL with missing component

- [ ] **Step 3: Build the upload page and component**

Requirements:
- show HTML file picker only
- submit to `/api/import/edge`
- redirect to `/admin/import/[jobId]` on success
- show parse error inline on failure

- [ ] **Step 4: Add the entry point to admin panel**

Add a clear CTA near “新增收藏”, e.g. “导入 Edge 收藏夹”.

- [ ] **Step 5: Run UI test again**

Run: `npm --prefix /d/website run test:run -- src/components/import/upload-form.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/app/admin/import/page.tsx src/components/import/upload-form.tsx src/components/admin-panel.tsx src/components/import/upload-form.test.tsx
git commit -m "feat: add edge import upload entry"
```

---

### Task 10: 构建导入预览页与单条编辑能力

**Files:**
- Create: `src/app/admin/import/[jobId]/page.tsx`
- Create: `src/components/import/import-preview-table.tsx`
- Create: `src/components/import/import-item-editor.tsx`
- Create: `src/components/import/import-filters.tsx`
- Test: `src/components/import/import-preview-table.test.tsx`
- Test: `src/components/import/import-item-editor.test.tsx`

- [ ] **Step 1: Write failing tests for preview rendering and item editing**

Cover:
- preview table shows title/url/category suggestion
- duplicate row renders a conflict badge
- editing a row updates selected category and decision

- [ ] **Step 2: Run the preview tests to verify they fail**

Run: `npm --prefix /d/website run test:run -- src/components/import/import-preview-table.test.tsx src/components/import/import-item-editor.test.tsx`
Expected: FAIL

- [ ] **Step 3: Build the preview table**

Columns:
- 标题
- URL
- 原始文件夹路径
- 建议分类
- 建议标签
- 来源/置信度
- decision

- [ ] **Step 4: Build single-item editor and filters**

Support:
- select existing category
- edit tags as comma-separated input
- set `decision` to `import` or `skip`
- filter by `suggestedBy`, duplicate status, decision

- [ ] **Step 5: Hook save actions to `PATCH /api/import/[jobId]/items/[itemId]`**

Keep row edits small and isolated; do not add bulk edit in MVP.

- [ ] **Step 6: Run the preview tests again**

Run: `npm --prefix /d/website run test:run -- src/components/import/import-preview-table.test.tsx src/components/import/import-item-editor.test.tsx`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/app/admin/import/[jobId]/page.tsx src/components/import src/components/import/import-preview-table.test.tsx src/components/import/import-item-editor.test.tsx
git commit -m "feat: add import preview and item editing ui"
```

---

### Task 11: 完成确认导入交互与结果摘要

**Files:**
- Create: `src/components/import/finalize-summary.tsx`
- Modify: `src/app/admin/import/[jobId]/page.tsx`
- Test: `src/components/import/import-preview-table.test.tsx`

- [ ] **Step 1: Write failing test for finalize action summary**

Add a test that simulates clicking “确认导入” and rendering returned counts:
- imported
- skipped
- duplicates

- [ ] **Step 2: Run the test to verify failure**

Run: `npm --prefix /d/website run test:run -- src/components/import/import-preview-table.test.tsx`
Expected: FAIL because finalize summary is missing

- [ ] **Step 3: Add the finalize CTA**

Requirements:
- disabled while request is running
- submits to `/api/import/[jobId]/finalize`
- shows summary after success
- links back to `/admin`

- [ ] **Step 4: Ensure the preview page refreshes cleanly after finalize**

Do not leave the page in an ambiguous editable state after successful finalize.

- [ ] **Step 5: Run the test again**

Run: `npm --prefix /d/website run test:run -- src/components/import/import-preview-table.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/components/import/finalize-summary.tsx src/app/admin/import/[jobId]/page.tsx src/components/import/import-preview-table.test.tsx
git commit -m "feat: add import finalize summary flow"
```

---

### Task 12: 文档、回归验证与人工冒烟测试

**Files:**
- Modify: `README.md`
- Modify: `.env.example`

- [ ] **Step 1: Add minimal user-facing docs**

Document:
- how to export Edge bookmarks HTML
- how to configure DeepSeek
- that AI suggestions are optional and non-destructive
- that duplicates are not auto-overwritten

- [ ] **Step 2: Run targeted automated tests**

Run:
```bash
npm --prefix /d/website run test:run -- src/lib/import/edge-parser.test.ts src/lib/import/rule-classifier.test.ts src/lib/import/ai-provider.test.ts src/lib/import/finalize-import.test.ts src/components/import/upload-form.test.tsx src/components/import/import-preview-table.test.tsx src/components/import/import-item-editor.test.tsx src/app/api/import/edge/route.test.ts src/app/api/import/[jobId]/finalize/route.test.ts
```
Expected: PASS

- [ ] **Step 3: Run lint and build**

Run:
```bash
npm --prefix /d/website run lint
ADMIN_PASSWORD=change-me-now SESSION_SECRET=test-secret DATABASE_URL=./data/app.db npm --prefix /d/website run build
```
Expected: PASS

- [ ] **Step 4: Run the app locally for manual smoke testing**

Run:
```bash
ADMIN_PASSWORD=change-me-now SESSION_SECRET=test-secret DATABASE_URL=./data/app.db npm --prefix /d/website run dev
```

Manual checks:
- open `/admin`
- upload a real Edge HTML file
- verify preview data renders
- verify duplicates are flagged
- verify row edits persist
- verify finalize writes bookmarks visible on `/`

- [ ] **Step 5: Commit**

```bash
git add README.md .env.example
git commit -m "docs: document edge import and ai setup"
```

---

## Verification Checklist
- Parser handles Chinese titles and nested folder paths
- Rule classifier does not fabricate high-confidence categories for unknown links
- AI provider is optional; missing config does not break imports
- Preview page supports per-row corrections before write
- Finalize step only writes rows marked `import`
- Existing bookmarks are not auto-overwritten by duplicate URL imports
- `/admin/import` flow remains protected by existing admin auth
- Lint, build, and targeted tests pass

## Suggested Execution Notes
- Keep each commit small and scoped to one task
- Do not parallelize Task 2 and Task 8; both touch the persistence layer and are easier to review sequentially
- Do not add bulk edit, rollback, or mass recategorization in this plan; those are explicitly out of MVP scope
- If route tests become awkward because of current architecture, extract smaller service helpers instead of bloating route handlers
