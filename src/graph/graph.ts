import { StateGraph, START, END, MessagesZodMeta } from "@langchain/langgraph";
import { withLangGraph } from "@langchain/langgraph/zod";
import type { BaseMessage } from "@langchain/core/messages";

import { createFindProductNode } from "./nodes/findProductNode.ts";
import { createGetCartNode } from "./nodes/getCartNode.ts";
import { createIdentifyIntentNode } from "./nodes/identifyIntentNode.ts";
import { createMessageGeneratorNode } from "./nodes/messageGeneratorNode.ts";
import { createSavePreferencesNode } from "./nodes/savePreferencesNode.ts";

import { z } from "zod/v3";
import { OpenRouterService } from "../services/openRouterService.ts";
import { MarketService } from "../services/marketService.ts";
import { MemoryService } from "../services/memoryService.ts";

const MarketStateAnnotation = z.object({
  messages: withLangGraph(z.custom<BaseMessage[]>(), MessagesZodMeta),

  intent: z.enum(["getCart", "findProduct", "unknown"]).optional(),
  productId: z.number().optional(),

  actionSuccess: z.boolean().optional(),
  actionError: z.string().optional(),
  productData: z.any().optional(),
  cartData: z.any().optional(),

  extractedPreferences: z.any().optional(),
  userId: z.string().optional(),

  error: z.string().optional(),
});

export type GraphState = z.infer<typeof MarketStateAnnotation>;

export function buildMarketGraph(
  llmClient: OpenRouterService,
  marketService: MarketService,
  memoryService: MemoryService,
) {
  // Build workflow graph
  const workflow = new StateGraph({
    stateSchema: MarketStateAnnotation,
  })
    .addNode("identifyIntent", createIdentifyIntentNode(llmClient))
    .addNode("findProduct", createFindProductNode(marketService))
    .addNode("getCart", createGetCartNode(marketService))
    .addNode("message", createMessageGeneratorNode(llmClient))
    .addNode("saveClientPreferences", createSavePreferencesNode(memoryService))

    // Flow
    .addEdge(START, "identifyIntent")

    // Route based on intent
    .addConditionalEdges(
      "identifyIntent",
      (state: GraphState): string => {
        if (state.error || !state.intent || state.intent === "unknown") {
          return "message";
        }

        console.log(`➡️  Routing based on intent: ${state.intent}`);
        return state.intent;
      },
      {
        findProduct: "findProduct",
        getCart: "getCart",
        message: "message",
      },
    )

    .addEdge("findProduct", "message")
    .addEdge("getCart", "message")
    .addEdge("message", "saveClientPreferences")
    .addEdge("saveClientPreferences", END);

  return workflow.compile({
    checkpointer: memoryService.checkpointer,
    store: memoryService.store,
  });
}
