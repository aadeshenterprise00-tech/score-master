import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Score Master - Challenge Over",
  description: "Realtime cricket scoring with Challenge Over bonuses and penalties"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
