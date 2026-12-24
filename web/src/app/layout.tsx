import type { Metadata, Viewport } from "next";
import { Inter, Nunito } from "next/font/google";

import { SerwistProvider } from "@serwist/turbopack/react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { COLOR_THEME_META, resolveColorTheme } from "@/lib/color-theme";
import { AcademyProvider } from "@/lib/store";

import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const nunito = Nunito({
  variable: "--font-nunito",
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
      className={`${inter.variable} ${nunito.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground">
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
