import { SITE, wedding } from "@/data/site";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Indie_Flower } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const indieFlower = Indie_Flower({
  variable: "--font-indie-flower",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: wedding.names + " · Wedding Invitation",
  openGraph: {
    title: wedding.names + " · Wedding Invitation",
    description: SITE.description,
    images: ["/images/invitation.jpg"],
  },
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  description: SITE.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={`en`}
      className={`${geistSans.variable} ${geistMono.variable} ${indieFlower.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className={`min-h-full flex flex-col`}>
        <ThemeProvider attribute={`class`} defaultTheme={`system`} enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
