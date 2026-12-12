import type { Metadata } from "next";
import "./globals.css";
import { SiteShell } from "@/components/shell";

export const metadata: Metadata = {
  title: { default: "Boldside — Little ideas. Big possibility.", template: "%s | Boldside" },
  description:
    "Little ideas. Big possibility. Discover independent projects, back creative people, and bring your own bold idea to life.",
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
