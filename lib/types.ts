export type Source = "all" | "vk" | "tg";
export type Messenger = Exclude<Source, "all">;

export interface PersonStats {
  name: string;
  count: number;
  text: number;
  voice: number;
  video: number;
  stickers: number;
  photos: number;
  voiceSeconds: number;
  night: number;
  hours: number[];
  week: number[];
  words: [string, number][];
  median: number | null;
  mean: number | null;
  sample: number;
  starts3: number;
  starts6: number;
}
export interface Stats {
  count: number;
  people: PersonStats[];
  days: [string, number][];
  months: Record<string, number>;
  activeDays: number;
  gaps: [number, string, string, string][];
  bySource: Partial<Record<Messenger, number>>;
  first: string | null;
  last: string | null;
}
export interface Quote {
  source: Messenger;
  id: number;
  date: string;
  ts: number;
  name: string;
  text: string;
}
export interface ArchiveData {
  views: Record<Source, Record<string, Stats>>;
  quotes: Quote[];
  meta: {
    first: string;
    last: string;
    years: string[];
    timezone: string;
    telegramOriginalOffset: string;
    service: number;
    crossExactMatches: number;
    sources: Record<Messenger, { first: string; last: string; count: number }>;
  };
}
