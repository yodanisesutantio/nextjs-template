import { SITE } from "@/data/site";
import type { Metadata } from "next";
import {
  Geist,
  Geist_Mono,
  Jua,
  Google_Sans,
  Indie_Flower,
} from "next/font/google";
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

const jua = Jua({
  variable: "--font-jua",
  subsets: ["latin"],
  weight: "400",
});

const googleSans = Google_Sans({
  variable: "--font-google-sans",
  subsets: ["latin"],
});

const indieFlower = Indie_Flower({
  variable: "--font-indie-flower",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: SITE.name,
  description: SITE.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={`en`}
      className={`${geistSans.variable} ${geistMono.variable} ${jua.variable} ${googleSans.variable} ${indieFlower.variable} h-full antialiased`}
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
