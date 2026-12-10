import pg from "pg";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { PostgresStore } from "@langchain/langgraph-checkpoint-postgres/store";
import { config } from "../config.ts";
import type { CartItem } from "./marketService.ts";

const { Pool } = pg;

const CREATE_USER_PREFERENCES = `
CREATE TABLE IF NOT EXISTS user_preferences (
  id SERIAL PRIMARY KEY,
  client_id TEXT UNIQUE NOT NULL,
  name TEXT,
  cart JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

const UPSERT_USER_PREFERENCES = `
INSERT INTO user_preferences (client_id, name, cart)
VALUES ($1, $2, $3::jsonb)
ON CONFLICT (client_id) DO UPDATE SET
  name = COALESCE(EXCLUDED.name, user_preferences.name),
  cart = EXCLUDED.cart,
  updated_at = NOW()
`;

const SELECT_USER_PREFERENCES = `
SELECT name, cart
FROM user_preferences
WHERE client_id = $1
`;

export type PreferenceContext = {
  userId?: unknown;
  name?: unknown;
};

export type PreferenceState = {
  userId?: string;
  clientName?: string | null;
  cart?: CartItem[];
};

export type StoredPreferences = {
  name: string | null;
  cart: CartItem[];
};

function parseCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const candidate = item as Partial<CartItem>;
    if (
      typeof candidate.productId !== "number" ||
      typeof candidate.name !== "string" ||
      typeof candidate.price !== "number" ||
      typeof candidate.quantity !== "number"
    ) {
      return [];
    }
    return [
      {
        productId: candidate.productId,
        name: candidate.name,
        price: candidate.price,
        quantity: candidate.quantity,
      },
    ];
  });
}

export class MemoryService {
  store: PostgresStore;
  checkpointer: PostgresSaver;
  private pool: InstanceType<typeof Pool>;
  private isSetupTables: boolean;

  constructor() {
    const dbUri = config.memory.dbUri;
    const store = PostgresStore.fromConnString(dbUri);
    const checkpointer = PostgresSaver.fromConnString(dbUri);
    const pool = new Pool({ connectionString: dbUri });

    store
      .setup()
      .then(() => checkpointer.setup())
      .then(() => this.setupTables())
      .then(() => {
        console.log(`✅ Memória configurada: PostgreSQL`);
      })
      .catch((error) => {
        console.error("Falha ao configurar a memória:", error);
      });

    this.store = store;
    this.checkpointer = checkpointer;
    this.pool = pool;
    this.isSetupTables = false;
  }

  async setupTables(): Promise<void> {
    if (this.isSetupTables) return;

    await this.pool.query(CREATE_USER_PREFERENCES);
    this.isSetupTables = true;
  }

  async getPreferences(clientId: string): Promise<StoredPreferences | null> {
    await this.setupTables();

    const result = await this.pool.query(SELECT_USER_PREFERENCES, [clientId]);
    const row = result.rows[0] as { name?: unknown; cart?: unknown } | undefined;
    if (!row) return null;

    return {
      name: typeof row.name === "string" ? row.name : null,
      cart: parseCart(row.cart),
    };
  }

  async mergePreferences(
    context: PreferenceContext | undefined,
    state: PreferenceState,
  ): Promise<void> {
    await this.setupTables();

    const clientId = String(context?.userId || state.userId || "unknown");
    const stateName =
      typeof state.clientName === "string" ? state.clientName.trim() : "";
    const contextName = typeof context?.name === "string" ? context.name : null;
    const name = stateName || contextName;

    await this.pool.query(UPSERT_USER_PREFERENCES, [
      clientId,
      name,
      JSON.stringify(state.cart ?? []),
    ]);
  }
}
