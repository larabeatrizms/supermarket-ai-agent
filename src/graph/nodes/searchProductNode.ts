import { MarketService } from "../../services/marketService.ts";
import type { GraphState } from "../graph.ts";

export function createSearchProductNode(marketService: MarketService) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Searching product...");
    const text = state.messages.at(-1)?.text ?? "";
    const resolved = marketService.resolveProduct({
      text,
      productId: state.productId,
    });

    if (resolved.ambiguous) {
      return {
        actionSuccess: false,
        actionError: "Encontrei mais de um produto. Qual deles você procura?",
        searchResult: null,
      };
    }

    if (!resolved.product) {
      return {
        actionSuccess: false,
        actionError: "Não encontrei esse produto no catálogo.",
        searchResult: null,
        productId: null,
      };
    }

    return {
      actionSuccess: true,
      actionError: null,
      searchResult: resolved.product,
      productId: resolved.product.id,
    };
  };
}
