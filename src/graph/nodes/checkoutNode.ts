import { MarketService } from "../../services/marketService.ts";
import type { GraphState } from "../graph.ts";

export function createCheckoutNode(marketService: MarketService) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Checkout...");
    const cart = state.cart ?? [];

    if (state.confirmCheckout) {
      const items = cart.length > 0 ? cart : (state.order?.items ?? []);
      if (items.length === 0) {
        return {
          actionSuccess: false,
          actionError: "Não há pedido para confirmar.",
        };
      }

      return {
        actionSuccess: true,
        actionError: null,
        order: {
          items,
          total: marketService.total(items),
          status: "confirmed",
        },
        cart: [],
      };
    }

    if (cart.length === 0) {
      return {
        actionSuccess: false,
        actionError: "Seu carrinho está vazio.",
      };
    }

    return {
      actionSuccess: true,
      actionError: null,
      order: {
        items: cart,
        total: marketService.total(cart),
        status: "pending",
      },
    };
  };
}
