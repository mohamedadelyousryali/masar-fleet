import type { MetadataRoute } from "next";

// Makes the driver app installable ("Add to Home Screen"): it then opens
// full-screen with its own icon, like a native app, with no app store.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Masar Driver · مسار للسائق",
    short_name: "Masar",
    start_url: "/ar/driver",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#0f5f5a",
    icons: [
      { src: "/api/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/api/icon/512", sizes: "512x512", type: "image/png" },
      { src: "/api/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
