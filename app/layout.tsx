import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ильдан и Шарфик — VK + Telegram, 2018–2026",
  description: "Восемь с половиной лет дружбы: общая хронология, статистика и цитаты из VK и Telegram.",
  robots: { index: false, follow: false },
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ru"><body>{children}</body></html>;
}
