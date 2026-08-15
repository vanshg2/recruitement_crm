import { seedDatabaseIfEmpty } from "../src/lib/seed";
import { db } from "../src/lib/db";

async function main() {
  await seedDatabaseIfEmpty();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
