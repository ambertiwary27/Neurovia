import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Neurovia — Cognitive Care & Monitoring",
    short_name: "Neurovia",
    description: "Cognitive monitoring, daily routines, and explainable AI support for elderly care",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f0e8",
    theme_color: "#153f45",
    orientation: "portrait",
    icons: [
      {
        src: "/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/neurovia-icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/neurovia-icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
    categories: ["medical", "health", "lifestyle"],
  };
}
