import { z } from "zod/v3";

export const ProductSchema = z.object({
  id: z.number(),
  name: z.string(),
  category: z.string(),
  price: z.number(),
});

export type Product = z.infer<typeof ProductSchema>;

export const CartItemSchema = z.object({
  productId: z.number(),
  name: z.string(),
  price: z.number(),
  quantity: z.number(),
});

export type CartItem = z.infer<typeof CartItemSchema>;

export const CartActionSchema = z.enum(["add", "remove", "setQuantity"]);

export type CartAction = z.infer<typeof CartActionSchema>;

export const products: Product[] = [
  {
    id: 1,
    name: "Arroz Tipo 1 5kg",
    category: "Mercearia",
    price: 28.9,
  },
  {
    id: 2,
    name: "Feijão Carioca 1kg",
    category: "Mercearia",
    price: 7.5,
  },
  {
    id: 3,
    name: "Leite Integral 1L",
    category: "Laticínios",
    price: 5.29,
  },
  {
    id: 4,
    name: "Café Torrado e Moído 500g",
    category: "Matinais",
    price: 18.4,
  },
  {
    id: 5,
    name: "Azeite de Oliva Extra Virgem 500ml",
    category: "Óleos e Temperos",
    price: 42.9,
  },
];

export function cartTotal(cart: CartItem[]): number {
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return Math.round(total * 100) / 100;
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export class MarketService {
  getProducts(): Product[] {
    return products;
  }

  findById(productId: number): Product | undefined {
    return products.find((product) => product.id === productId);
  }

  matchProducts(text: string): Product[] {
    const normalized = normalize(text);
    return products.filter((product) => {
      const token = normalize(product.name).split(" ")[0] ?? "";
      return token.length > 3 && normalized.includes(token);
    });
  }

  resolveProduct(input: {
    text?: string;
    productId?: number | null;
    fallback?: Product | null;
  }): { product?: Product; ambiguous: boolean } {
    const matches = input.text ? this.matchProducts(input.text) : [];
    if (matches.length > 1) {
      return { ambiguous: true };
    }
    if (matches.length === 1) {
      return { product: matches[0], ambiguous: false };
    }
    if (typeof input.productId === "number") {
      const product = this.findById(input.productId);
      if (product) {
        return { product, ambiguous: false };
      }
    }
    if (input.fallback) {
      return { product: input.fallback, ambiguous: false };
    }
    return { ambiguous: false };
  }

  addItem(cart: CartItem[], product: Product, quantity: number): CartItem[] {
    const qty = Math.max(1, Math.round(quantity));
    const existing = cart.find((item) => item.productId === product.id);
    if (!existing) {
      return [
        ...cart,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: qty,
        },
      ];
    }

    return cart.map((item) =>
      item.productId === product.id
        ? { ...item, quantity: item.quantity + qty }
        : item,
    );
  }

  updateItem(
    cart: CartItem[],
    productId: number,
    action: Exclude<CartAction, "add">,
    quantity?: number | null,
  ): CartItem[] {
    if (action === "remove") {
      return cart.filter((item) => item.productId !== productId);
    }

    const qty = Math.round(quantity ?? 0);
    if (qty <= 0) {
      return cart.filter((item) => item.productId !== productId);
    }

    return cart.map((item) =>
      item.productId === productId ? { ...item, quantity: qty } : item,
    );
  }

  total(cart: CartItem[]): number {
    return cartTotal(cart);
  }
}
