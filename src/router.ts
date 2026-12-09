export interface Page {
  html: string;
  styles: string;
  icon: string;
  theme: string;
  mount?: (root: HTMLElement) => (() => void) | void;
}

interface Route {
  path: string;
  title: string;
  load: () => Promise<Page>;
}

const VISION: Route = {
  path: "/vision/",
  title: "Ricochet Robots — photo in, solution out",
  load: () => import("./vision/page.js"),
};

const ROUTES: Route[] = [VISION];

const base = import.meta.env.BASE_URL;

/** The route path, with the deployment base removed and a trailing slash added. */
function routePath(pathname: string): string {
  const path = pathname.startsWith(base) ? pathname.slice(base.length - 1) : pathname;
  return path.endsWith("/") ? path : `${path}/`;
}

function routeFor(path: string): Route | undefined {
  return ROUTES.find((route) => route.path === path);
}

let dispose: (() => void) | undefined;
let style: HTMLStyleElement | undefined;

async function render(): Promise<void> {
  const route = routeFor(routePath(location.pathname));
  // One page: anything else, the bare host included, lands on the reader.
  if (!route) history.replaceState(null, "", `${base}vision/${location.search}${location.hash}`);
  const page = await (route ?? VISION).load();

  dispose?.();
  dispose = undefined;
  style?.remove();
  style = undefined;

  const root = document.querySelector<HTMLElement>("#app");
  if (!root) return;
  root.innerHTML = page.html;

  style = document.createElement("style");
  style.textContent = page.styles;
  document.head.append(style);

  document.title = (route ?? VISION).title;
  document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.setAttribute("href", base + page.icon);
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", page.theme);

  dispose = page.mount?.(root) ?? undefined;
}

function follows(event: MouseEvent): HTMLAnchorElement | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const anchor = (event.target as Element | null)?.closest("a");
  if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return null;
  return anchor;
}

export function start(): void {
  document.addEventListener("click", (event) => {
    const anchor = follows(event);
    if (!anchor) return;
    const url = new URL(anchor.href, location.href);
    if (url.origin !== location.origin || !routeFor(routePath(url.pathname))) return;
    event.preventDefault();
    history.pushState(null, "", url.pathname + url.search + url.hash);
    void render();
  });

  window.addEventListener("popstate", () => void render());
  void render();
}
