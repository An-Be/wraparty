import type { MetadataRoute } from "next";
import { site } from "@/config/site";

// Browser tab icons (favicon.ico, icon.svg) and the iOS home screen icon
// (apple-icon.png) are picked up from src/app by Next. These are for installs.
// All are drawn from src/app/icon.svg; the maskable one keeps the mark inside
// the safe zone so Android's round crop doesn't clip it.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name,
    short_name: site.name,
    description: site.description,
    // Today's puzzle always lives at /.
    start_url: "/",
    display: "standalone",
    background_color: site.themeColor,
    theme_color: site.themeColor,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
