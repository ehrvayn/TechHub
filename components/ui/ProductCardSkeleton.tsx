"use client";

import { useDarkMode } from "@/context/DarkModeContext";

export default function ProductCardSkeleton() {
  const { isDarkMode } = useDarkMode();
  const block = isDarkMode ? "bg-zinc-800" : "bg-zinc-200";

  return (
    <div
      aria-hidden="true"
      className={`overflow-hidden rounded-sm border ${
        isDarkMode
          ? "border-zinc-800 bg-zinc-900"
          : "border-zinc-200 bg-white"
      }`}
    >
      <div
        className={`relative aspect-square animate-pulse ${
          isDarkMode ? "bg-zinc-950" : "bg-zinc-100"
        }`}
      >
        <div
          className={`absolute left-1.5 top-1.5 h-4 w-12 rounded-sm sm:left-2 sm:top-2 ${block}`}
        />
      </div>

      <div
        className={`border-t p-2 sm:p-3 ${
          isDarkMode ? "border-zinc-800" : "border-zinc-200"
        }`}
      >
        <div className={`h-3 w-3/4 animate-pulse rounded-sm ${block}`} />
        <div
          className={`mt-2 h-2 w-1/2 animate-pulse rounded-sm ${block}`}
        />
        <div className="mt-3 flex items-end justify-between gap-2">
          <div
            className={`h-4 w-16 animate-pulse rounded-sm ${block}`}
          />
          <div
            className={`h-2 w-10 animate-pulse rounded-sm ${block}`}
          />
        </div>
        <div
          className={`mt-2 h-7 w-full animate-pulse rounded-sm sm:mt-3 sm:h-8 ${block}`}
        />
      </div>
    </div>
  );
}
