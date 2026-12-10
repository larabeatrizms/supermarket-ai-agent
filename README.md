# supermarket-ai-agent

Agente de supermercado em TypeScript: API HTTP com Fastify e um grafo LangGraph. Cada `POST /chat` continua a conversa de um `userId`. O LLM classifica uma intenção, os nodes de compra leem ou alteram o carrinho daquele cliente e, no fim, o LLM responde em português.

O catálogo é fixo no processo. O carrinho e o histórico ficam no Postgres, um thread por `userId`.

## O que o agente faz

Intenções suportadas:

- `greet` — saudação, recupera nome e carrinho
- `searchProduct` — descreve um produto do catálogo, sem colocar no carrinho
- `addToCart` — adiciona um produto, com quantidade
- `updateCart` — remove um item ou troca a quantidade
- `getCart` — lista o carrinho e o total
- `checkout` — resume o pedido e, na confirmação, grava o pedido e esvazia o carrinho
- `unknown` — recusa pedidos fora do domínio (clima, assuntos gerais, etc.)

Catálogo mock:

| ID  | Produto                            | Categoria        | Preço    |
| --- | ---------------------------------- | ---------------- | -------- |
| 1   | Arroz Tipo 1 5kg                   | Mercearia        | R$ 28,90 |
| 2   | Feijão Carioca 1kg                 | Mercearia        | R$ 7,50  |
| 3   | Leite Integral 1L                  | Laticínios       | R$ 5,29  |
| 4   | Café Torrado e Moído 500g          | Matinais         | R$ 18,40 |
| 5   | Azeite de Oliva Extra Virgem 500ml | Óleos e Temperos | R$ 42,90 |

```mermaid
flowchart LR
  Chat["POST /chat"] --> LoadClient --> IdentifyIntent
  IdentifyIntent -->|searchProduct| SearchProduct
  IdentifyIntent -->|addToCart| AddToCart
  IdentifyIntent -->|updateCart| UpdateCart
  IdentifyIntent -->|getCart| GetCart
  IdentifyIntent -->|checkout| Checkout
  IdentifyIntent -->|greet_or_unknown| Message
  SearchProduct --> Message
  AddToCart --> Message
  UpdateCart --> Message
  GetCart --> Message
  Checkout --> Message
  Message --> SaveClient
```

## Pré-requisitos

- Node.js `>= 24.10.0` (veja `.nvmrc`)
- Conta e chave de API no [OpenRouter](https://openrouter.ai/)
- (Opcional) conta no [LangSmith](https://smith.langchain.com/) para tracing

## Setup

```bash
npm install
cp .env.example .env
```

Preencha `.env`:

| Variável               | Obrigatória | Descrição                                                        |
| ---------------------- | ----------- | ---------------------------------------------------------------- |
| `OPENROUTER_API_KEY`   | Sim         | Chave da API OpenRouter                                          |
| `LANGSMITH_API_KEY`    | Não         | Tracing no LangSmith                                             |
| `LANGCHAIN_TRACING_V2` | Não         | `true` para habilitar tracing                                    |
| `LANGCHAIN_PROJECT`    | Não         | Nome do projeto no LangSmith, por exemplo `supermarket-ai-agent` |

O modelo usado está em `src/config.ts`: `nvidia/nemotron-3-super-120b-a12b:free`.

Para escolher um novo modelo, sempre [escolha](https://openrouter.ai/models?max_price=0&output_modalities=text&supported_parameters=response_format,structured_outputs&input_modalities=text) um com suporte a response_format e structured_outputs.

## Como rodar

```bash
npm start
```

Servidor em `http://0.0.0.0:3000`.

```bash
npm run dev
```

Mesmo servidor, com `--watch` e `--inspect`.

```bash
npm run langgraph:serve
```

Sobe o LangGraph CLI (grafo `supermarket_ai_agent` definido em `langgraph.json`).

## API

`POST /chat` — body JSON com `userId` e `question` (strings não vazias). O `userId` é o `thread_id` da conversa.

```bash
curl \
  -X POST \
  -H 'Content-Type: application/json' \
  --data '{"userId":"lara","question":"Tem feijão carioca?"}' \
  localhost:3000/chat
```

```bash
curl \
  -X POST \
  -H 'Content-Type: application/json' \
  --data '{"userId":"lara","question":"Qual meu carrinho atual"}' \
  localhost:3000/chat
```

A resposta é o estado do grafo (mensagens, `intent`, dados do produto ou do carrinho, `actionSuccess`, etc.). Em erro interno, o servidor devolve HTTP 500.

## Estrutura

| Caminho           | Função                                                    |
| ----------------- | --------------------------------------------------------- |
| `src/index.ts`    | Sobe o Fastify na porta 3000                              |
| `src/server.ts`   | Rota `POST /chat` e invocação do grafo                    |
| `src/config.ts`   | Configuração do modelo OpenRouter                         |
| `src/graph/`      | Grafo LangGraph, factory e nós                            |
| `src/services/`   | `MarketService` (catálogo), `MemoryService` (carrinho por cliente) e `OpenRouterService` |
| `src/prompts/v1/` | Prompts de intenção e de mensagem                         |
| `tests/`          | Testes e2e com o test runner do Node                      |
| `langgraph.json`  | Registro do grafo para o LangGraph CLI                    |

## Testes

Os testes e2e usam `app.inject` do Fastify, o Node test runner e dependem de `.env` + LLM.

```bash
npm run test:e2e
npm run test:e2e:dev
```

Os testes de jornada do carrinho, sem LLM, estão em `tests/cartJourney.test.ts`. Os e2e em `tests/router.e2e.test.ts` dependem de `.env`, Postgres e do LLM.
