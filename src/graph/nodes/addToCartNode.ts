import { MarketService } from "../../services/marketService.ts";
import type { GraphState } from "../graph.ts";

export function createAddToCartNode(marketService: MarketService) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Adding to cart...");
    const text = state.messages.at(-1)?.text ?? "";
    const resolved = marketService.resolveProduct({
      text,
      productId: state.productId,
      fallback: state.searchResult,
    });

    if (resolved.ambiguous || !resolved.product) {
      return {
        actionSuccess: false,
        actionError: "Qual produto você quer adicionar?",
      };
    }

    const quantity =
      typeof state.quantity === "number" && state.quantity > 0
        ? state.quantity
        : 1;
    const cart = marketService.addItem(state.cart ?? [], resolved.product, quantity);

    return {
      actionSuccess: true,
      actionError: null,
      cart,
      productId: resolved.product.id,
      quantity,
      searchResult: resolved.product,
    };
  };
}
