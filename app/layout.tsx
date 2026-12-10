import type { Metadata } from "next";
import "./globals.css";
import { SiteShell } from "@/components/shell";
export const metadata: Metadata = {
  title: { default: "Boldside — Back bold ideas.", template: "%s | Boldside" },
  description:
    "A little belief goes a long way. Discover independent projects, back creative people, and bring your own bold idea to life.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
