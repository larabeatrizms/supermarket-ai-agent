import { StateGraph, START, END, MessagesZodMeta } from "@langchain/langgraph";
import { withLangGraph } from "@langchain/langgraph/zod";
import type { BaseMessage } from "@langchain/core/messages";
import { z } from "zod/v3";

import { createAddToCartNode } from "./nodes/addToCartNode.ts";
import { createCheckoutNode } from "./nodes/checkoutNode.ts";
import { createGetCartNode } from "./nodes/getCartNode.ts";
import { createIdentifyIntentNode } from "./nodes/identifyIntentNode.ts";
import { createLoadClientNode } from "./nodes/loadClientNode.ts";
import { createMessageGeneratorNode } from "./nodes/messageGeneratorNode.ts";
import { createSaveClientNode } from "./nodes/savePreferencesNode.ts";
import { createSearchProductNode } from "./nodes/searchProductNode.ts";
import { createUpdateCartNode } from "./nodes/updateCartNode.ts";
import { IntentNameSchema } from "../prompts/v1/identifyIntent.ts";
import { OpenRouterService } from "../services/openRouterService.ts";
import {
  CartActionSchema,
  CartItemSchema,
  MarketService,
  ProductSchema,
} from "../services/marketService.ts";
import { MemoryService } from "../services/memoryService.ts";

export const OrderSchema = z.object({
  items: z.array(CartItemSchema),
  total: z.number(),
  status: z.enum(["pending", "confirmed"]),
});

export type Order = z.infer<typeof OrderSchema>;

const MarketStateAnnotation = z.object({
  messages: withLangGraph(z.custom<BaseMessage[]>(), MessagesZodMeta),

  intent: IntentNameSchema.optional(),
  userId: z.string().optional(),
  clientName: z.string().nullable().optional(),

  productId: z.number().nullable().optional(),
  quantity: z.number().nullable().optional(),
  cartAction: CartActionSchema.nullable().optional(),
  confirmCheckout: z.boolean().optional(),

  cart: z.array(CartItemSchema).optional(),
  searchResult: ProductSchema.nullable().optional(),
  order: OrderSchema.nullable().optional(),

  actionSuccess: z.boolean().nullable().optional(),
  actionError: z.string().nullable().optional(),
  error: z.string().nullable().optional(),
});

export type GraphState = z.infer<typeof MarketStateAnnotation>;

export function buildMarketGraph(
  llmClient: OpenRouterService,
  marketService: MarketService,
  memoryService: MemoryService,
) {
  const workflow = new StateGraph({
    stateSchema: MarketStateAnnotation,
  })
    .addNode("loadClient", createLoadClientNode(memoryService))
    .addNode("identifyIntent", createIdentifyIntentNode(llmClient))
    .addNode("searchProduct", createSearchProductNode(marketService))
    .addNode("addToCart", createAddToCartNode(marketService))
    .addNode("updateCart", createUpdateCartNode(marketService))
    .addNode("getCart", createGetCartNode())
    .addNode("checkout", createCheckoutNode(marketService))
    .addNode("message", createMessageGeneratorNode(llmClient))
    .addNode("saveClient", createSaveClientNode(memoryService))

    .addEdge(START, "loadClient")
    .addEdge("loadClient", "identifyIntent")
    .addConditionalEdges(
      "identifyIntent",
      (state: GraphState): string => {
        if (
          state.error ||
          !state.intent ||
          state.intent === "unknown" ||
          state.intent === "greet"
        ) {
          return "message";
        }

        console.log(`➡️  Routing based on intent: ${state.intent}`);
        return state.intent;
      },
      {
        searchProduct: "searchProduct",
        addToCart: "addToCart",
        updateCart: "updateCart",
        getCart: "getCart",
        checkout: "checkout",
        message: "message",
      },
    )
    .addEdge("searchProduct", "message")
    .addEdge("addToCart", "message")
    .addEdge("updateCart", "message")
    .addEdge("getCart", "message")
    .addEdge("checkout", "message")
    .addEdge("message", "saveClient")
    .addEdge("saveClient", END);

  return workflow.compile({
    checkpointer: memoryService.checkpointer,
    store: memoryService.store,
  });
}
