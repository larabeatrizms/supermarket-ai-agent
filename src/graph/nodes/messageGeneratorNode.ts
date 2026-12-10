import {
  getSystemPrompt,
  getUserPromptTemplate,
  MessageSchema,
} from "../../prompts/v1/messageGenerator.ts";
import { cartTotal } from "../../services/marketService.ts";
import { OpenRouterService } from "../../services/openRouterService.ts";
import type { GraphState } from "../graph.ts";
import { AIMessage } from "langchain";

function scenarioFor(state: GraphState): string {
  if (state.intent === "unknown" || !state.intent) return "unknown";

  if (state.intent === "checkout" && state.actionSuccess) {
    return state.order?.status === "confirmed"
      ? "checkout_confirmed"
      : "checkout_pending";
  }

  const outcome = state.actionSuccess ? "success" : "error";
  return `${state.intent}_${outcome}`;
}

export function createMessageGeneratorNode(llmClient: OpenRouterService) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log(`💬 Generating response message...`);

    try {
      const cart = state.cart ?? [];
      const scenario = scenarioFor(state);
      const details = {
        clientName: state.clientName,
        productId: state.productId,
        quantity: state.quantity,
        searchResult: state.searchResult,
        cart,
        total: cartTotal(cart),
        order: state.order,
        error: state.actionError ?? state.error,
      };

      const result = await llmClient.generateStructured(
        getSystemPrompt(),
        getUserPromptTemplate({ scenario, details }),
        MessageSchema,
      );
      console.log(
        `✅ Message generated:`,
        result.data?.message ?? result.data ?? result,
      );

      if (!result.success || !result.data?.message) {
        console.log(`⚠️  Message generation failed: ${result.error}`);
        return {
          messages: [new AIMessage("Desculpe, não consegui responder agora.")],
        };
      }

      return {
        messages: [new AIMessage(result.data.message)],
      };
    } catch (error) {
      console.error("❌ Error in messageGenerator node:", error);
      return {
        messages: [
          new AIMessage("Desculpe, não consegui responder agora."),
        ],
      };
    }
  };
}
