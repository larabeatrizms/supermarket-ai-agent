import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { PostgresStore } from "@langchain/langgraph-checkpoint-postgres/store";
import { config } from "../config.ts";

export class MemoryService {
  store: PostgresStore;
  checkpointer: PostgresSaver;
  private isSetupTables: boolean;

  constructor() {
    const dbUri = config.memory.dbUri;
    const store = PostgresStore.fromConnString(dbUri);
    const checkpointer = PostgresSaver.fromConnString(dbUri);

    store.setup().then(() => {
      checkpointer.setup().then(() => {
        console.log(`✅ Memória configurada: PostgreSQL`);
      });
    });

    this.store = store;
    this.checkpointer = checkpointer;
    this.isSetupTables = false;
  }

  async setupTables(): Promise<void> {
    if (this.isSetupTables) return;

    // const hasTable = await this.db.schema.hasTable("user_preferences");

    // if (!hasTable) {
    //   await this.db.schema.createTable("user_preferences", (table) => {
    //     table.increments("id").primary();
    //     table.string("user_id").unique().notNullable();
    //     table.string("name");
    //     table.integer("age");
    //     table.json("favorite_genres");
    //     table.json("favorite_bands");
    //     table.text("key_preferences");
    //     table.text("important_context");
    //     table.timestamp("updated_at").defaultTo(this.db.fn.now());
    //   });
    // }

    // this.isSetup = true;
  }
}
