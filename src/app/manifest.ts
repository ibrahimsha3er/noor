import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NOOR — نور",
    short_name: "نور",
    description: "منصة نور: القرآن الكريم بالرسم العثماني، مواقيت الصلاة، ووردك اليومي.",
    id: "/ar",
    start_url: "/ar",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#05121B",
    theme_color: "#0E4F3C",
    lang: "ar",
    dir: "rtl",
    categories: ["education", "lifestyle"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
