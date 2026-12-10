import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { HumanMessage } from "langchain";

import { createAddToCartNode } from "../src/graph/nodes/addToCartNode.ts";
import { createCheckoutNode } from "../src/graph/nodes/checkoutNode.ts";
import { createGetCartNode } from "../src/graph/nodes/getCartNode.ts";
import { createSearchProductNode } from "../src/graph/nodes/searchProductNode.ts";
import { createUpdateCartNode } from "../src/graph/nodes/updateCartNode.ts";
import type { GraphState } from "../src/graph/graph.ts";
import { MarketService } from "../src/services/marketService.ts";

const marketService = new MarketService();
const searchProduct = createSearchProductNode(marketService);
const addToCart = createAddToCartNode(marketService);
const updateCart = createUpdateCartNode(marketService);
const getCart = createGetCartNode();
const checkout = createCheckoutNode(marketService);

function turn(text: string, state: Partial<GraphState> = {}): GraphState {
  return {
    messages: [new HumanMessage(text)],
    cart: [],
    ...state,
  } as GraphState;
}

describe("MarketService cart", () => {
  it("soma quantidade do mesmo produto e calcula o total", () => {
    const service = new MarketService();
    const cafe = service.findById(4)!;
    const leite = service.findById(3)!;

    const once = service.addItem([], cafe, 2);
    const twice = service.addItem(once, cafe, 1);
    const withMilk = service.addItem(twice, leite, 1);

    assert.equal(twice[0]?.quantity, 3);
    assert.equal(service.total(withMilk), 60.49);
  });

  it("remove item e zera quantidade", () => {
    const service = new MarketService();
    const cafe = service.findById(4)!;
    const cart = service.addItem([], cafe, 2);

    assert.deepEqual(service.updateItem(cart, cafe.id, "remove"), []);
    assert.deepEqual(service.updateItem(cart, cafe.id, "setQuantity", 0), []);
  });

  it("reconhece produto pelo texto e ignora pedido sem nome", () => {
    const service = new MarketService();
    assert.equal(service.matchProducts("Tem café?")[0]?.id, 4);
    assert.equal(service.matchProducts("feijao carioca")[0]?.id, 2);
    assert.equal(service.matchProducts("Coloca 2").length, 0);
  });
});

describe("Jornada de compra nos nodes", () => {
  it("busca sem adicionar, adiciona, altera, lista e fecha", async () => {
    const searched = await searchProduct(turn("Tem café?"));
    assert.equal(searched.actionSuccess, true);
    assert.equal(searched.searchResult?.id, 4);
    assert.equal(searched.cart, undefined);

    const added = await addToCart(
      turn("Coloca 2", {
        productId: null,
        quantity: 2,
        searchResult: searched.searchResult,
      }),
    );
    assert.equal(added.actionSuccess, true);
    assert.equal(added.cart?.[0]?.quantity, 2);

    const withMilk = await addToCart(
      turn("Quero leite também, 1", {
        cart: added.cart,
        quantity: 1,
        productId: 3,
      }),
    );
    assert.equal(withMilk.cart?.length, 2);

    const removed = await updateCart(
      turn("Tira o leite", {
        cart: withMilk.cart,
        cartAction: "remove",
        productId: 3,
      }),
    );
    assert.equal(removed.cart?.length, 1);
    assert.equal(removed.cart?.[0]?.productId, 4);

    const listed = await getCart(turn("Quanto ficou?", { cart: removed.cart }));
    assert.equal(listed.actionSuccess, true);
    assert.equal(listed.cart?.length, 1);

    const pending = await checkout(
      turn("Pode fechar", { cart: removed.cart, confirmCheckout: false }),
    );
    assert.equal(pending.actionSuccess, true);
    assert.equal(pending.order?.status, "pending");
    assert.equal(pending.cart, undefined);

    const confirmed = await checkout(
      turn("Confirma", {
        cart: removed.cart,
        confirmCheckout: true,
        order: pending.order,
      }),
    );
    assert.equal(confirmed.actionSuccess, true);
    assert.equal(confirmed.order?.status, "confirmed");
    assert.equal(confirmed.order?.total, 36.8);
    assert.deepEqual(confirmed.cart, []);
  });

  it("não encontra produto fora do catálogo", async () => {
    const missing = await searchProduct(
      turn("Tem cenoura?", { productId: null, searchResult: null }),
    );
    assert.equal(missing.actionSuccess, false);
    assert.equal(missing.searchResult, null);
  });
});
