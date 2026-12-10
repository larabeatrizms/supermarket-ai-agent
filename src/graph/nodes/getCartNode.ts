import type { GraphState } from "../graph.ts";

export function createGetCartNode() {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Get cart...");
    return {
      actionSuccess: true,
      actionError: null,
      cart: state.cart ?? [],
    };
  };
}
