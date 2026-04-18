import { ExternalLink, Pin, ScrollText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { BookmarkRecord } from "@/lib/db";

export function BookmarkCard({ bookmark }: { bookmark: BookmarkRecord }) {
  return (
    <a
      href={bookmark.url}
      target="_blank"
      rel="noreferrer"
      className="group flex h-full flex-col overflow-hidden rounded-[28px] border border-white/10 bg-white/6 p-5 transition hover:-translate-y-1 hover:border-white/20 hover:bg-white/8"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="flex size-11 items-center justify-center rounded-2xl border border-white/10 text-sm font-semibold text-white"
            style={{ backgroundColor: `${bookmark.categoryColor}20` }}
          >
            {bookmark.faviconUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={bookmark.faviconUrl} alt="" className="size-5 rounded-sm" />
            ) : (
              bookmark.title.slice(0, 1)
            )}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-white">{bookmark.title}</h2>
              {bookmark.isPinned ? <Pin className="size-3.5 text-amber-300" /> : null}
            </div>
            <p className="text-xs text-zinc-500">{bookmark.hostname}</p>
          </div>
        </div>
        <ExternalLink className="size-4 text-zinc-500 transition group-hover:text-zinc-200" />
      </div>

      {bookmark.coverImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={bookmark.coverImageUrl}
          alt=""
          className="mb-4 h-32 w-full rounded-2xl object-cover"
        />
      ) : (
        <div
          className="mb-4 flex h-32 items-end rounded-2xl border border-white/10 p-4"
          style={{ background: `linear-gradient(135deg, ${bookmark.categoryColor}33, rgba(15, 18, 33, 0.45))` }}
        >
          <div className="rounded-full border border-white/10 bg-black/15 px-3 py-1 text-xs text-zinc-200">
            {bookmark.type === "article" ? "文章" : "网站"}
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col gap-4">
        <p className="line-clamp-3 text-sm leading-6 text-zinc-300">{bookmark.summary || bookmark.note || "暂无摘要，点击后直接打开原始内容。"}</p>

        {bookmark.note ? (
          <div className="flex items-start gap-2 rounded-2xl border border-white/8 bg-black/10 p-3 text-xs text-zinc-400">
            <ScrollText className="mt-0.5 size-3.5 shrink-0" />
            <p className="line-clamp-3 leading-5">{bookmark.note}</p>
          </div>
        ) : null}

        <div className="mt-auto flex flex-wrap gap-2">
          <Badge className="border-transparent text-white" style={{ backgroundColor: `${bookmark.categoryColor}26` }}>
            {bookmark.categoryName}
          </Badge>
          {bookmark.tags.map((tag) => (
            <Badge key={tag}>{tag}</Badge>
          ))}
        </div>
      </div>
    </a>
  );
}
