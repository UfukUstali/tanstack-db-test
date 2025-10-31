import { eq, sql } from "drizzle-orm";
import { createHash } from "node:crypto";

// import db from "db/db";
// import { migration } from "db/schema";

let countt = 0;
export default defineNitroPlugin(async () => {
  // if (countt > 0 || import.meta.dev || process.env.NODE_BUILD === "true") {
  //   return;
  // }
  // countt++;
  //
  // if (migrationSteps === "") {
  //   await pingDatabase();
  // } else {
  //   const hash = createHash("sha256").update(migrationSteps).digest("base64");
  //   const m = await pingDatabase(hash);
  //   if (m) {
  //     console.log("database is up to date");
  //     return;
  //   }
  //
  //   const steps = migrationSteps.split(";");
  //   await db
  //     .insert(migration)
  //     .values({ hash, createdAt: dayjs().toSQLFormat() });
  //   for (const migration of steps) {
  //     const m = migration.trim();
  //     if (!m) {
  //       continue;
  //     }
  //     await db.execute(sql.raw(m + ";"));
  //   }
  //   console.log("finished db migration");
  // }
});

// async function pingDatabase(): Promise<void>;
// async function pingDatabase(
//   hash: string,
// ): Promise<typeof migration.$inferSelect>;
// async function pingDatabase(hash?: string): Promise<any> {
//   const maxRetries = 60;
//   const retryInterval = 1000;
//
//   for (let attempt = 1; attempt <= maxRetries; attempt++) {
//     try {
//       const m =
//         hash ?
//           (await db.select().from(migration).where(eq(migration.hash, hash)))[0]
//         : await db.execute(sql.raw("SELECT 1"));
//       console.log(`Database connection successful on attempt ${attempt}`);
//       return m;
//     } catch (error) {
//       console.log(
//         `Database connection attempt ${attempt}/${maxRetries} failed`,
//       );
//
//       if (attempt === maxRetries) {
//         console.error("Database connection failed after all retries:", error);
//         process.exit(1);
//       }
//
//       await new Promise((resolve) => setTimeout(resolve, retryInterval));
//     }
//   }
// }

const migrationSteps = `
ALTER TABLE \`company\` DROP COLUMN \`status\`, ADD COLUMN \`application_id\` bigint unsigned NOT NULL, ADD KEY \`application_id_idx\` (\`application_id\`);
ALTER TABLE \`user\` ADD COLUMN \`created_at\` datetime NOT NULL DEFAULT current_timestamp();
CREATE TABLE \`application\` (
        \`id\` bigint unsigned NOT NULL AUTO_INCREMENT,
        \`user_id\` bigint unsigned NOT NULL,
        \`file_id\` bigint unsigned NOT NULL,
        \`status\` enum('pending', 'approved', 'denied') NOT NULL,
        \`reviewed_by\` bigint unsigned,
        \`notes\` varchar(2048),
        \`created_at\` datetime NOT NULL DEFAULT current_timestamp(),
        \`updated_at\` datetime,
        PRIMARY KEY (\`id\`),
        KEY \`user_id_idx\` (\`user_id\`)
) ENGINE InnoDB,
  AUTO_INCREMENT = 8430556,
  CHARSET utf8mb4,
  COLLATE utf8mb4_0900_ai_ci;
` as string;
