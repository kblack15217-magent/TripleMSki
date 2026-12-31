import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "TripleMSki: Snow Conditions for Kids",
    template: "%s · TripleMSki",
  },
  description:
    "Kid-friendly snow conditions and two-week snow outlooks for Hidden Valley, Seven Springs, and Laurel Mountain.",
};

export const viewport: Viewport = {
  themeColor: "#0ea5e9",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="bg-gradient-to-r from-sky-500 to-indigo-500 text-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-4">
            <Link href="/" className="text-2xl font-black tracking-tight sm:text-3xl">
              ⛷️ TripleMSki
            </Link>
            <nav className="flex flex-wrap items-center gap-2 text-sm font-bold sm:text-base">
              <Link href="/me" className="rounded-xl bg-white/20 px-3 py-2 hover:bg-white/30">
                📊 My Stats
              </Link>
              <Link href="/badges" className="rounded-xl bg-white/20 px-3 py-2 hover:bg-white/30">
                🏅 My Badges
              </Link>
              <Link href="/family" className="rounded-xl bg-white/20 px-3 py-2 hover:bg-white/30">
                🏆 Family
              </Link>
              <Link href="/parent" className="rounded-xl px-3 py-2 hover:bg-white/20">
                Grown-ups
              </Link>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl space-y-1 px-4 py-4 text-xs text-slate-500">
            <p>
              Weather data by{" "}
              <a href="https://open-meteo.com/" className="underline" target="_blank" rel="noopener noreferrer">
                Open-Meteo.com
              </a>{" "}
              (CC BY 4.0). Snow ratings are our best guess from weather models. Always check the
              resort&apos;s official report before you go.
            </p>
            <p>
              Trail names ©{" "}
              <a
                href="https://www.openstreetmap.org/copyright"
                className="underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                OpenStreetMap contributors
              </a>
              . Trail drops use their trail lines and ground heights from the U.S. Geological Survey.
            </p>
            <p>TripleMSki isn&apos;t connected to any of these resorts.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
