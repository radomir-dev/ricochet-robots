import css from "./styles.css?inline";
import { mountVision } from "./main.js";
import { VISION_HTML } from "./markup.js";

export const html = VISION_HTML;
export const styles = css;
export const icon = "vision/favicon.svg";
export const theme = "#0b1017";

export function mount(root: HTMLElement): () => void {
  return mountVision(root);
}
