import { text } from "@/core/lib/i18n";
import { SITE, wedding } from "@/data/site";
import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource/indie-flower/latin-400.css";
import "./globals.css";
import { ThemeProvider } from "next-themes";

export const metadata: Metadata = {
  title:
    wedding.names + " · " + text("Wedding Invitation") + " · " + wedding.date,
  openGraph: {
    title:
      wedding.names + " · " + text("Wedding Invitation") + " · " + wedding.date,
    description: SITE.description,
    images: ["/images/share.webp"],
  },
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  description: SITE.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={SITE.language}
      data-color={SITE.theme}
      className={`h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <link
          rel={`preload`}
          href={`/images/sprig.webp`}
          as={`image`}
          fetchPriority={`high`}
        />
      </head>
      <body className={`min-h-full flex flex-col`}>
        <ThemeProvider attribute={`class`} defaultTheme={`system`} enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
