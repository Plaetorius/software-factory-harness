import { always } from "@antithesishq/bombadil";
import { extract } from "@antithesishq/bombadil/browser";
export * from "@antithesishq/bombadil/browser/defaults";
const preview = extract((state) => {
  const node = state.document.querySelector("[data-preview]");
  if (!node) return null;
  return {
    count: Number(
      node.querySelector("[data-count]")?.getAttribute("data-count") ?? -1,
    ),
    rendered: node.querySelectorAll("tbody tr").length,
    ids: Array.from(
      node.querySelectorAll("tbody td:first-child"),
      (td) => td.textContent,
    ),
    invalid: !!state.document.querySelector("[role=alert]"),
    canExport: Array.from(state.document.querySelectorAll("button")).some(
      (b) =>
        b.textContent?.includes("Export request") &&
        !b.hasAttribute("disabled"),
    ),
  };
});
export const countIsHonest = always(() => {
  const p = preview.current;
  return !p || (p.count === p.rendered && p.count >= 0 && p.count <= 6);
});
export const uniqueResults = always(() => {
  const p = preview.current;
  return !p || new Set(p.ids).size === p.ids.length;
});
export const mismatchesBlockExport = always(() => {
  const p = preview.current;
  return !p || !p.invalid || !p.canExport;
});
