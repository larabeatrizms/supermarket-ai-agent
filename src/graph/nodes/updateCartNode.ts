import { MarketService } from "../../services/marketService.ts";
import type { GraphState } from "../graph.ts";

export function createUpdateCartNode(marketService: MarketService) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Updating cart...");
    const text = state.messages.at(-1)?.text ?? "";
    const resolved = marketService.resolveProduct({
      text,
      productId: state.productId,
      fallback: state.searchResult,
    });

    if (resolved.ambiguous || !resolved.product) {
      return {
        actionSuccess: false,
        actionError: "Qual item do carrinho você quer alterar?",
      };
    }

    const cart = state.cart ?? [];
    const exists = cart.some((item) => item.productId === resolved.product!.id);
    if (!exists) {
      return {
        actionSuccess: false,
        actionError: "Esse produto não está no carrinho.",
        searchResult: resolved.product,
        productId: resolved.product.id,
      };
    }

    const action =
      state.cartAction === "setQuantity" ||
      (state.cartAction !== "remove" && typeof state.quantity === "number")
        ? "setQuantity"
        : "remove";

    return {
      actionSuccess: true,
      actionError: null,
      cart: marketService.updateItem(
        cart,
        resolved.product.id,
        action,
        state.quantity,
      ),
      productId: resolved.product.id,
      searchResult: resolved.product,
      cartAction: action,
    };
  };
}
