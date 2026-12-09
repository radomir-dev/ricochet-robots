import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { NuqsAdapter } from "nuqs/adapters/react-router/v8";
import { App } from "./App";
import { legacyQuery } from "./vision/link";
import "./site.css";

migrateLegacyLink();

createRoot(document.getElementById("app")!).render(
  <StrictMode>
    <BrowserRouter basename={basePath()}>
      <NuqsAdapter>
        <App />
      </NuqsAdapter>
    </BrowserRouter>
  </StrictMode>,
);

function basePath(): string {
  return import.meta.env.BASE_URL.replace(/\/$/, "") || "/";
}

function migrateLegacyLink(): void {
  const url = new URL(location.href);
  const migrated = legacyQuery(url.hash);
  if (!migrated) return;
  for (const [key, value] of migrated) if (!url.searchParams.has(key)) url.searchParams.set(key, value);
  url.hash = "";
  history.replaceState(null, "", url);
}
