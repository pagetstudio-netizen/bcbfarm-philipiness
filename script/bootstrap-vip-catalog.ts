import { sql } from "drizzle-orm";
import { db, pool } from "../server/db";
import { products } from "../shared/schema";
import { INITIAL_STABLE_PRODUCTS } from "../server/initial-stable-products";

async function bootstrapCatalog() {
  await db.transaction(async (transaction) => {
    await transaction.execute(sql`LOCK TABLE "products" IN EXCLUSIVE MODE`);
    const existing = await transaction
      .select({ id: products.id })
      .from(products)
      .limit(1);

    if (existing.length > 0) {
      console.log("Existing products found; catalog was left unchanged.");
      return;
    }

    await transaction.insert(products).values(INITIAL_STABLE_PRODUCTS);
    console.log(`Inserted ${INITIAL_STABLE_PRODUCTS.length} initial stable products.`);
  });
}

bootstrapCatalog()
  .catch((error) => {
    console.error("VIP catalog bootstrap failed:", error instanceof Error ? error.message : "Unknown error");
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
