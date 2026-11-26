import React from "react";
import { NotFoundView } from "@/components/not-found-view";

export const metadata = {
  title: "Page Not Found (404) — Neurovia",
  description: "The page you requested could not be found.",
};

export default function NotFound() {
  return <NotFoundView />;
}
