import type { Runtime } from "@langchain/langgraph";
import type { GraphState } from "../graph.ts";
import { MemoryService } from "../../services/memoryService.ts";

function readUserId(state: GraphState, runtime?: Runtime): string | undefined {
  if (state.userId) return state.userId;
  const fromContext = runtime?.context?.userId;
  return typeof fromContext === "string" ? fromContext : undefined;
}

export function createLoadClientNode(memoryService: MemoryService) {
  return async (
    state: GraphState,
    runtime?: Runtime,
  ): Promise<Partial<GraphState>> => {
    console.log("loadClient");
    const userId = readUserId(state, runtime);

    if (Array.isArray(state.cart)) {
      return userId ? { userId } : {};
    }

    if (!userId) {
      return { cart: [] };
    }

    try {
      const prefs = await memoryService.getPreferences(userId);
      const update: Partial<GraphState> = {
        userId,
        cart: prefs?.cart ?? [],
      };
      if (!state.clientName && prefs?.name) {
        update.clientName = prefs.name;
      }
      return update;
    } catch (error) {
      console.error("Falha ao carregar cliente:", error);
      return { userId, cart: [] };
    }
  };
}
