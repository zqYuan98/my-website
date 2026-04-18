"use client";

import { cn } from "@/lib/utils";

type CategoryItem = {
  id: number;
  name: string;
  color: string;
};

export function CategoryNav({
  categories,
  activeCategoryId,
  onChange,
}: {
  categories: CategoryItem[];
  activeCategoryId: number | null;
  onChange: (categoryId: number | null) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => onChange(null)}
        className={cn(
          "rounded-full border px-4 py-2 text-sm transition",
          activeCategoryId === null
            ? "border-indigo-400/60 bg-indigo-500/20 text-white"
            : "border-white/10 bg-white/6 text-zinc-300 hover:bg-white/10",
        )}
      >
        全部
      </button>
      {categories.map((category) => {
        const active = activeCategoryId === category.id;
        return (
          <button
            key={category.id}
            type="button"
            onClick={() => onChange(category.id)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm transition",
              active ? "text-white" : "border-white/10 bg-white/6 text-zinc-300 hover:bg-white/10",
            )}
            style={active ? { borderColor: category.color, backgroundColor: `${category.color}26` } : undefined}
          >
            {category.name}
          </button>
        );
      })}
    </div>
  );
}
