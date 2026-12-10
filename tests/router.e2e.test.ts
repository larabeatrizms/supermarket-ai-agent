import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../src/server.ts";

const app = await createServer();

async function makeARequest(question: string, userId: string) {
  return await app.inject({
    method: "POST",
    url: "/chat",
    payload: {
      question,
      userId,
    },
  });
}

describe("Market System - E2E Tests", async () => {
  it("Search product does not add to cart", async () => {
    const userId = `e2e-search-${crypto.randomUUID()}`;
    const response = await makeARequest("Tem feijão carioca?", userId);

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.equal(body.intent, "searchProduct");
    assert.equal(body.actionSuccess, true);
    assert.equal(body.searchResult.id, 2);
    assert.deepEqual(body.cart, []);
  });

  it("Search product - missing product", async () => {
    const userId = `e2e-missing-${crypto.randomUUID()}`;
    const response = await makeARequest("Tem cenoura?", userId);

    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.equal(body.intent, "searchProduct");
    assert.equal(body.actionSuccess, false);
  });

  it("Get Cart - Success", async () => {
    const userId = `e2e-cart-${crypto.randomUUID()}`;
    const response = await makeARequest("Qual meu carrinho atual", userId);
    const body = JSON.parse(response.body);
    assert.equal(response.statusCode, 200);
    assert.equal(body.intent, "getCart");
    assert.equal(body.actionSuccess, true);
    assert.deepEqual(body.cart, []);
  });

  it("Checkout asks for confirmation and then clears the cart", async () => {
    const userId = `e2e-checkout-${crypto.randomUUID()}`;

    const addResponse = await makeARequest("Adiciona 1 café", userId);
    const addBody = JSON.parse(addResponse.body);
    assert.equal(addResponse.statusCode, 200);
    assert.equal(addBody.intent, "addToCart");
    assert.equal(addBody.actionSuccess, true);
    assert.equal(addBody.cart.length, 1);

    const pendingResponse = await makeARequest("Pode fechar", userId);
    const pendingBody = JSON.parse(pendingResponse.body);
    assert.equal(pendingBody.intent, "checkout");
    assert.equal(pendingBody.actionSuccess, true);
    assert.equal(pendingBody.order.status, "pending");
    assert.equal(pendingBody.cart.length, 1);

    const confirmedResponse = await makeARequest("Confirma", userId);
    const confirmedBody = JSON.parse(confirmedResponse.body);
    assert.equal(confirmedBody.intent, "checkout");
    assert.equal(confirmedBody.actionSuccess, true);
    assert.equal(confirmedBody.order.status, "confirmed");
    assert.deepEqual(confirmedBody.cart, []);
  });
});
