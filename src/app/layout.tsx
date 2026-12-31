import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Arcana — Find clarity in the cards",
  description: "A thoughtful AI tarot companion for reflection, perspective, and personal growth."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
