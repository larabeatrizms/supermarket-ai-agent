import { HumanMessage } from "langchain";
import { buildGraph } from "./graph/factory.ts";

import Fastify from "fastify";

export const createServer = async () => {
  const graph = await buildGraph();
  const app = Fastify();

  app.post(
    "/chat",
    {
      schema: {
        body: {
          type: "object",
          required: ["question", "userId"],
          properties: {
            question: { type: "string", minLength: 1 },
            userId: { type: "string", minLength: 1 },
          },
        },
      },
    },
    async function (request, reply) {
      try {
        const { question, userId } = request.body as {
          question: string;
          userId: string;
        };

        const response = await graph.invoke(
          {
            messages: [new HumanMessage(question)],
            userId,
          },
          {
            configurable: { thread_id: userId },
            context: { userId },
          },
        );

        return response;
      } catch (error) {
        console.error("❌ Error processing request:", error);
        return reply.status(500).send({
          error: "An error occurred while processing your request.",
        });
      }
    },
  );

  return app;
};
