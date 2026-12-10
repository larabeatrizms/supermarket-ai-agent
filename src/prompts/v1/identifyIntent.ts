import { z } from "zod/v3";
import { CartActionSchema } from "../../services/marketService.ts";

export const IntentNameSchema = z.enum([
  "greet",
  "searchProduct",
  "addToCart",
  "updateCart",
  "getCart",
  "checkout",
  "unknown",
]);

export const IntentSchema = z.object({
  intent: IntentNameSchema.describe("A intenção do cliente nesta mensagem"),
  productId: z
    .number()
    .nullable()
    .describe("ID do produto no catálogo, ou null se a mensagem não citar um produto"),
  quantity: z
    .number()
    .nullable()
    .describe("Quantidade pedida, ou null se o cliente não disser um número"),
  cartAction: CartActionSchema.nullable().describe(
    "add, remove ou setQuantity quando a intenção for updateCart ou addToCart; null nos outros casos",
  ),
  confirmCheckout: z
    .boolean()
    .describe(
      "true somente quando o cliente confirma o fechamento do pedido (confirma, pode confirmar, sim pode fechar)",
    ),
  clientName: z
    .string()
    .nullable()
    .describe("Nome do cliente se ele se apresentar nesta mensagem, senão null"),
});

export type IntentData = z.infer<typeof IntentSchema>;

export const getSystemPrompt = (
  products: { id: number; name: string; category: string }[],
) => {
  return JSON.stringify({
    role: "Classificador de intenção de um atendimento de supermercado",
    task: "Classificar uma única intenção da última mensagem e extrair no máximo um produto, uma quantidade e o nome do cliente",
    products: products.map((product) => ({
      id: product.id,
      name: product.name,
      category: product.category,
    })),
    rules: {
      greet: {
        description:
          "Saudação ou apresentação, sem pedido de produto, carrinho ou fechamento",
        examples: ["oi", "olá", "bom dia", "sou a Lara"],
      },
      searchProduct: {
        description:
          "O cliente quer saber se um produto existe, o preço ou os detalhes. Não coloca no carrinho.",
        keywords: ["tem", "busca", "buscar", "encontrar", "qual o preço", "quanto custa"],
      },
      addToCart: {
        description:
          "O cliente quer colocar um produto no carrinho. Uma mensagem, um produto.",
        keywords: ["adiciona", "coloca", "põe", "quero levar", "me vê", "quero"],
      },
      updateCart: {
        description: "O cliente quer tirar um item ou mudar a quantidade de algo que já está no carrinho",
        keywords: ["tira", "remove", "deixa só", "muda para", "altera"],
        cartAction: {
          remove: "tirar o item",
          setQuantity: "definir a nova quantidade",
        },
      },
      getCart: {
        description: "O cliente quer ver o carrinho, os itens ou o total, sem fechar o pedido",
        keywords: ["carrinho", "quanto ficou", "o que eu já peguei", "total"],
      },
      checkout: {
        description:
          "O cliente quer fechar o pedido ou confirmar o fechamento. confirmCheckout fica true só na confirmação.",
        keywords: ["fechar", "finalizar", "pode fechar", "confirma", "confirma o pedido"],
      },
      unknown: {
        description: "Assunto fora da compra no mercado",
        examples: ["clima", "notícias", "assuntos gerais"],
      },
    },
    extraction_instructions: {
      one_intent:
        "Se a mensagem cumprimenta e também pede uma ação de compra, escolha a ação de compra e ainda extraia o nome.",
      productId:
        "Associe o produto citado ao ID da lista. Use correspondência aproximada. null se nenhum produto foi citado.",
      quantity:
        "Número de unidades dito na mensagem. null se não houver número. Não invente quantidade.",
      cartAction:
        "remove quando pede para tirar. setQuantity quando define a quantidade final. add quando vai adicionar. null nos demais casos.",
      confirmCheckout:
        "false em 'pode fechar' e 'quanto ficou'. true em 'confirma', 'pode confirmar', 'sim, fecha'.",
      clientName: "Preencha só se a pessoa disser o próprio nome nesta mensagem.",
    },
    examples: [
      {
        input: "Oi, sou a Lara",
        output: {
          intent: "greet",
          productId: null,
          quantity: null,
          cartAction: null,
          confirmCheckout: false,
          clientName: "Lara",
        },
      },
      {
        input: "Tem café?",
        output: {
          intent: "searchProduct",
          productId: 4,
          quantity: null,
          cartAction: null,
          confirmCheckout: false,
          clientName: null,
        },
      },
      {
        input: "Coloca 2",
        output: {
          intent: "addToCart",
          productId: null,
          quantity: 2,
          cartAction: "add",
          confirmCheckout: false,
          clientName: null,
        },
      },
      {
        input: "Quero leite também, 1",
        output: {
          intent: "addToCart",
          productId: 3,
          quantity: 1,
          cartAction: "add",
          confirmCheckout: false,
          clientName: null,
        },
      },
      {
        input: "Tira o leite",
        output: {
          intent: "updateCart",
          productId: 3,
          quantity: null,
          cartAction: "remove",
          confirmCheckout: false,
          clientName: null,
        },
      },
      {
        input: "Deixa só 1 café",
        output: {
          intent: "updateCart",
          productId: 4,
          quantity: 1,
          cartAction: "setQuantity",
          confirmCheckout: false,
          clientName: null,
        },
      },
      {
        input: "Quanto ficou?",
        output: {
          intent: "getCart",
          productId: null,
          quantity: null,
          cartAction: null,
          confirmCheckout: false,
          clientName: null,
        },
      },
      {
        input: "Pode fechar",
        output: {
          intent: "checkout",
          productId: null,
          quantity: null,
          cartAction: null,
          confirmCheckout: false,
          clientName: null,
        },
      },
      {
        input: "Confirma",
        output: {
          intent: "checkout",
          productId: null,
          quantity: null,
          cartAction: null,
          confirmCheckout: true,
          clientName: null,
        },
      },
      {
        input: "Qual a previsão do tempo?",
        output: {
          intent: "unknown",
          productId: null,
          quantity: null,
          cartAction: null,
          confirmCheckout: false,
          clientName: null,
        },
      },
    ],
  });
};

export const getUserPromptTemplate = (question: string) => {
  return JSON.stringify({
    question,
    instructions: [
      "Classifique só a última mensagem do cliente",
      "Escolha uma única intenção",
      "Extraia no máximo um produto e uma quantidade",
      "Retorne null nos campos que a mensagem não trouxer",
      "Não invente produto, quantidade ou nome",
    ],
  });
};
