import { config } from "../config.ts";
import { MarketService } from "../services/marketService.ts";
import { MemoryService } from "../services/memoryService.ts";
import { OpenRouterService } from "../services/openRouterService.ts";
import { buildMarketGraph } from "./graph.ts";

export async function buildGraph() {
  const llmClient = new OpenRouterService(config);
  const marketService = new MarketService();

  const memoryService = new MemoryService();

  return buildMarketGraph(llmClient, marketService, memoryService);
}

export const graph = async () => {
  return buildGraph();
};
