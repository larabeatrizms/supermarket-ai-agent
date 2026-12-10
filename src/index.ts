import { createServer } from "./server.ts";

const app = await createServer();

await app.listen({ port: 3000, host: "0.0.0.0" });
console.log(`Server is running on http://0.0.0.0:3000`);

//  curl \
//  -X POST \
//  -H 'Content-type: application/json' \
//  --data '{"userId":"lara","question":"Tem café?"}' \
//  localhost:3000/chat
