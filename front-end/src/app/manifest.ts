import type { MetadataRoute } from "next";

import { COLOR_THEME_META, resolveColorTheme } from "@/lib/color-theme";

export default function manifest(): MetadataRoute.Manifest {
  const theme = COLOR_THEME_META[resolveColorTheme()];

  return {
    name: "Tech Masters Academy",
    short_name: "Tech Masters",
    description:
      "Internal desk for enquiries, admissions, fees, expenses and placements.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: theme.backgroundColor,
    theme_color: theme.themeColor,
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
