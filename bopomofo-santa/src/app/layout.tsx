import type { Metadata, Viewport } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "第一屆露營注音交換禮物大會",
  description:
    "選一樣想收到的禮物，拆成用途與名稱的注音暗號。抽到誰，就負責破解並準備。",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#2f5d45",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
