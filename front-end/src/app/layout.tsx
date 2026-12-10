import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";

import { SerwistProvider } from "@serwist/turbopack/react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { COLOR_THEME_META, resolveColorTheme } from "@/lib/color-theme";
import { AcademyProvider } from "@/lib/store";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Tech Masters Academy",
    template: "%s · Tech Masters",
  },
  description:
    "Internal academy desk for enquiries, admissions, fee collections, expenses and placements.",
  applicationName: "Tech Masters Academy",
  appleWebApp: {
    capable: true,
    title: "Tech Masters",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/icon-192.png",
    apple: "/icon-192.png",
  },
};

const colorTheme = resolveColorTheme();

export const viewport: Viewport = {
  themeColor: COLOR_THEME_META[colorTheme].themeColor,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme={colorTheme}
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full text-foreground">
        <SerwistProvider swUrl="/serwist/sw.js" cacheOnNavigation reloadOnOnline>
          <TooltipProvider>
            <AcademyProvider>
              {children}
              <Toaster position="top-right" />
            </AcademyProvider>
          </TooltipProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
