import {
  getSystemPrompt,
  getUserPromptTemplate,
  IntentSchema,
} from "../../prompts/v1/identifyIntent.ts";
import { products } from "../../services/marketService.ts";
import { OpenRouterService } from "../../services/openRouterService.ts";
import type { GraphState } from "../graph.ts";

export function createIdentifyIntentNode(llmClient: OpenRouterService) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log(`🔍 Identifying intent...`);
    const input = state.messages.at(-1)?.text ?? "";

    try {
      const systemPrompt = getSystemPrompt(products);
      const userPrompt = getUserPromptTemplate(input);
      const result = await llmClient.generateStructured(
        systemPrompt,
        userPrompt,
        IntentSchema,
      );
      if (!result.success || !result.data) {
        console.log(`⚠️  Intent identification failed: ${result.error}`);
        return {
          intent: "unknown",
          confirmCheckout: false,
          actionSuccess: false,
          actionError: null,
          error: result.error ?? "Intent identification failed",
        };
      }

      const intentData = result.data;
      console.log(`✅ Intent Data: `, intentData);
      console.log(`✅ Intent identified: ${intentData.intent}`);

      const update: Partial<GraphState> = {
        intent: intentData.intent,
        productId:
          typeof intentData.productId === "number" ? intentData.productId : null,
        quantity:
          typeof intentData.quantity === "number" ? intentData.quantity : null,
        cartAction: intentData.cartAction,
        confirmCheckout: Boolean(intentData.confirmCheckout),
        actionSuccess: intentData.intent === "greet",
        actionError: null,
        error: null,
      };

      if (intentData.clientName?.trim()) {
        update.clientName = intentData.clientName.trim();
      }

      return update;
    } catch (error) {
      console.error("❌ Error in identifyIntent node:", error);
      return {
        intent: "unknown",
        confirmCheckout: false,
        actionSuccess: false,
        actionError: null,
        error:
          error instanceof Error
            ? error.message
            : "Intent identification failed",
      };
    }
  };
}
