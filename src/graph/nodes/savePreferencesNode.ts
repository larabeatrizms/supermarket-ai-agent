import type { Runtime } from "@langchain/langgraph";
import type { GraphState } from "../graph.ts";
import { MemoryService } from "../../services/memoryService.ts";

export function createSaveClientNode(memoryService: MemoryService) {
  return async (
    state: GraphState,
    runtime?: Runtime,
  ): Promise<Partial<GraphState>> => {
    console.log("saveClient");
    await memoryService.mergePreferences(runtime?.context, state);
    return {};
  };
}
