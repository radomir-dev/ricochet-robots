import { useEffect } from "react";

interface Meta {
  title: string;
  description: string;
  icon: string;
  theme: string;
}

export function usePageMeta({ title, description, icon, theme }: Meta): void {
  useEffect(() => {
    document.title = title;
    setMeta("name", "description", description);
    setMeta("name", "theme-color", theme);
    document
      .querySelector<HTMLLinkElement>('link[rel="icon"]')
      ?.setAttribute("href", `${import.meta.env.BASE_URL}${icon}`);
  }, [title, description, icon, theme]);
}

function setMeta(attribute: "name" | "property", key: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.append(element);
  }
  element.content = content;
}
