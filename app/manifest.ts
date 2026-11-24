import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Neurovia — Cognitive Care & Monitoring",
    short_name: "Neurovia",
    description: "Cognitive monitoring, daily routines, and explainable AI support for elderly care",
    start_url: "/",
    display: "standalone",
    background_color: "#FDFDFE",
    theme_color: "#FDFDFE",
    orientation: "portrait",
    icons: [
      {
        src: "/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/neurovia-icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/neurovia-icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/neurovia-icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
    categories: ["medical", "health", "lifestyle"],
  };
}
