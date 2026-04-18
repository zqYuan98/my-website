import { z } from "zod";

const urlField = z
  .url({ message: "请输入有效链接" })
  .refine((value) => value.startsWith("http://") || value.startsWith("https://"), {
    message: "链接必须以 http:// 或 https:// 开头",
  });

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1, "分类名称不能为空").max(30, "分类名称最多 30 个字符"),
  color: z
    .string()
    .trim()
    .regex(/^#([0-9a-fA-F]{6})$/, "颜色必须是 6 位十六进制色值")
    .default("#64748b"),
  icon: z.string().trim().max(24, "图标名称最多 24 个字符").default("folder"),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isHidden: z.coerce.boolean().default(false),
});

export const bookmarkInputSchema = z.object({
  title: z.string().trim().min(1, "标题不能为空").max(120, "标题最多 120 个字符"),
  url: urlField,
  type: z.enum(["site", "article"]).default("site"),
  categoryId: z.coerce.number().int().positive("请选择分类"),
  summary: z.string().trim().max(220, "摘要最多 220 个字符").default(""),
  note: z.string().trim().max(1000, "备注最多 1000 个字符").default(""),
  coverImageUrl: z.union([urlField, z.literal("")]).default(""),
  faviconUrl: z.union([urlField, z.literal("")]).default(""),
  tags: z.array(z.string().trim().min(1).max(20)).max(8).default([]),
  isPinned: z.coerce.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const adminPasswordSchema = z.object({
  password: z.string().min(1, "请输入管理口令"),
});

export const edgeImportUploadSchema = z.object({
  fileName: z.string().trim().min(1, "文件名不能为空").max(255, "文件名过长"),
  html: z.string().trim().min(1, "导入内容不能为空"),
});

export const importItemUpdateSchema = z.object({
  selectedCategoryId: z.coerce.number().int().positive().nullable().optional(),
  selectedTags: z.array(z.string().trim().min(1).max(20)).max(8).optional(),
  decision: z.enum(["pending", "import", "skip"]).optional(),
});

export const importClassifySchema = z.object({}).default({});

export const importFinalizeSchema = z.object({}).default({});

export const importRouteParamsSchema = z.object({
  jobId: z.coerce.number().int().positive("无效的导入任务 ID"),
  itemId: z.coerce.number().int().positive("无效的导入项 ID").optional(),
});

export type CategoryInput = z.output<typeof categoryInputSchema>;
export type CategoryFormInput = z.input<typeof categoryInputSchema>;
export type BookmarkInput = z.output<typeof bookmarkInputSchema>;
export type BookmarkFormInput = z.input<typeof bookmarkInputSchema>;
export type EdgeImportUploadInput = z.output<typeof edgeImportUploadSchema>;
export type ImportItemUpdateInput = z.output<typeof importItemUpdateSchema>;
export type ImportClassifyInput = z.output<typeof importClassifySchema>;
export type ImportFinalizeInput = z.output<typeof importFinalizeSchema>;
export type ImportRouteParamsInput = z.output<typeof importRouteParamsSchema>;
