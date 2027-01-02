import "./styles.css";
import "./dev.css";

interface DevRoute {
  path: string;
  view: string;
  title: string;
  load: () => Promise<unknown>;
}

const ROUTES: DevRoute[] = [
  {
    path: "/review",
    view: "review",
    title: "Ricochet Robots — Board review",
    load: () => import("./review"),
  },
  {
    path: "/centres",
    view: "centres",
    title: "Ricochet Robots — Centre symbols",
    load: () => import("./centres"),
  },
  {
    path: "/race",
    view: "race",
    title: "Ricochet Robots — Solver race",
    load: () => import("./race"),
  },
  {
    path: "/table",
    view: "table",
    title: "Ricochet Robots — Tournament",
    load: () => import("./table"),
  },
];

function currentPath(): string {
  const base = import.meta.env.BASE_URL;
  let path = location.pathname;
  if (base !== "/" && path.startsWith(base)) path = path.slice(base.length - 1);
  path = path.replace(/\/+$/, "") || "/";
  if (ROUTES.some((route) => route.path === path)) return path;
  const hash = location.hash.replace(/^#\/?/, "").split("?")[0];
  if (!hash) return path;
  const fromHash = `/${hash}`;
  return ROUTES.some((route) => route.path === fromHash) ? fromHash : path;
}

const path = currentPath();
const route = ROUTES.find((entry) => entry.path === path) ?? ROUTES[0];
if (location.pathname !== route.path) {
  history.replaceState(null, "", `${route.path}${location.search}`);
}
for (const view of document.querySelectorAll<HTMLElement>("[data-dev-route]")) {
  view.hidden = view.dataset.devRoute !== route.view;
}
for (const link of document.querySelectorAll<HTMLAnchorElement>(".dev-nav a")) {
  if (link.getAttribute("href") === route.path) link.setAttribute("aria-current", "page");
  else link.removeAttribute("aria-current");
}
document.title = route.title;
void route.load();
