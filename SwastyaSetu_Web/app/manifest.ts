import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SwasthSetu — Community Health Platform",
    short_name: "SwasthSetu",
    description:
      "Offline-first digital healthcare ecosystem connecting citizens, ASHA frontline workers, and district health administrators. Designed & Engineered by Harsh Shirke.",
    start_url: "/",
    display: "standalone",
    background_color: "#e8f4f1",
    theme_color: "#0a4f45",
    icons: [
      {
        src: "/logo.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
