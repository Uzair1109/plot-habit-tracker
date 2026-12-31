import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://plot-life-os.vercel.app";
const description = "Plot is a calm personal life OS for habits, time, goals, money, routines and reflection — designed to feel like warm paper, not a dashboard.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Plot — Your quiet life OS", template: "%s · Plot" },
  description,
  applicationName: "Plot",
  keywords: ["habit tracker", "life OS", "daily planner", "time blocking", "personal finance", "goals", "routines"],
  authors: [{ name: "Plot" }],
  openGraph: {
    type: "website", locale: "en_US", url: "/", siteName: "Plot",
    title: "Plot — Your quiet life OS",
    description: "Habits, time, goals, money and routines — gathered onto one calm sheet of paper.",
  },
  twitter: {
    card: "summary_large_image", title: "Plot — Your quiet life OS",
    description: "A calm personal life OS for the things that matter. Warm linen, botanical sage, room to breathe.",
  },
  icons: { icon: "/icon.svg", shortcut: "/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EAE7DF" },
    { media: "(prefers-color-scheme: dark)", color: "#181A17" },
  ],
};

const themeBootstrap = `(function(){try{var t=JSON.parse(localStorage.getItem('plot-theme-v2')||'null')||{};var p=t.palette||'linen';var r=document.documentElement;r.dataset.palette=p;r.classList.toggle('dark',!!t.dark||p==='moss');var m={canvas:'--canvas',surface:'--surface',accent:'--accent',progress:'--progress',water:'--water',pond:'--pond-water'};var c=t.custom||{};for(var k in m){if(c[k])r.style.setProperty(m[k],c[k]);}}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
