import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Perfumería Azul",
    short_name: "Azul",
    description: "Fragancias de autor que se quedan en la memoria.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f2eb",
    theme_color: "#17243e",
    lang: "es-CO",
    icons: [
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
