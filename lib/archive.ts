import archiveJson from "@/data/archive.json";
import type { ArchiveData, Source } from "./types";

// JSON imports infer arrays rather than the fixed tuples emitted by analyze.py.
export const archive = archiveJson as unknown as ArchiveData;
export const sourceNames: Record<Source, string> = { all: "Оба архива", vk: "VK", tg: "Telegram" };
export const formatNumber = (n: number) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(n);
export const formatDate = (s: string) => new Intl.DateTimeFormat("ru-RU", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
}).format(new Date(s.slice(0, 10) + "T12:00:00Z"));
export const formatMonth = (s: string) => new Intl.DateTimeFormat("ru-RU", {
  month: "long", year: "numeric", timeZone: "UTC",
}).format(new Date(s + "-01T12:00:00Z"));
export const quoteKeys = new Set([
  "vk:437", "vk:488", "vk:2868", "vk:2934", "vk:7469", "vk:7789",
  "tg:273070", "tg:297509", "tg:534945", "tg:539326",
]);
export const selectedQuotes = archive.quotes
  .filter(q => quoteKeys.has(`${q.source}:${q.id}`))
  .sort((a, b) => a.ts - b.ts || a.source.localeCompare(b.source) || a.id - b.id);

export const monthKeys: string[] = [];
const [firstYear, firstMonth] = archive.meta.first.slice(0, 7).split("-").map(Number);
const [lastYear, lastMonth] = archive.meta.last.slice(0, 7).split("-").map(Number);
for (let y = firstYear; y <= lastYear; y++) {
  for (let m = 1; m <= 12; m++) {
    if ((y === firstYear && m < firstMonth) || (y === lastYear && m > lastMonth)) continue;
    monthKeys.push(`${y}-${String(m).padStart(2, "0")}`);
  }
}
