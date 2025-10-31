import { defineConfig } from "drizzle-kit";
import { env } from "./server/utils/env";

export default defineConfig({
  dialect: "mysql",
  schema: "./server/db/schema.ts",
  out: "./server/db/migrations",
  dbCredentials: {
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_SCHEMA,
  },
  introspect: {
    casing: "camel",
  },
});
