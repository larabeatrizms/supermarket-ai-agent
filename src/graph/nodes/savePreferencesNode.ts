import type { Runtime } from "@langchain/langgraph";
import type { GraphState } from "../graph.ts";
import { MemoryService } from "../../services/memoryService.ts";

export function createSavePreferencesNode(memoryService: MemoryService) {
  return async (
    state: GraphState,
    runtime?: Runtime,
  ): Promise<Partial<GraphState>> => {
    // if (!state.extractedPreferences) return {};

    const userId = String(
      runtime?.context?.userId || state.userId || "unknown",
    );
    console.log("createSavePreferencesNode");
    // await memoryService.mergePreferences(userId, state.extractedPreferences);

    return {
      extractedPreferences: undefined,
    };
  };
}
