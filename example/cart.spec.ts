import { always } from "@antithesishq/bombadil";
import { extract } from "@antithesishq/bombadil/browser";
export * from "@antithesishq/bombadil/browser/defaults";

// Use the displayed fields, independent of the app's rendering function.
const cart = extract((state) => {
  const root = state.document.body.querySelector("[data-cart]");
  if (!root) return null;
  return {
    quantity: root.querySelector("#count")?.textContent?.trim() ?? "",
    total: root.querySelector("#total")?.textContent?.trim() ?? "",
  };
});
export const validQuantity = always(() => {
  const c = cart.current;
  return c === null || (/^\d+$/.test(c.quantity) && Number(c.quantity) <= 20);
});
export const correctSubtotal = always(() => {
  const c = cart.current;
  return c === null || c.total === "$" + (Number(c.quantity) * 12).toFixed(2);
});
