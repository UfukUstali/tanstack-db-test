import * as z from "zod";

// const prefix = process.env.SETEC_PREFIX ?? "";
// async function fetchSecret(s: string) {
//   const res = await fetch("https://setec.taild0517.ts.net/api/get", {
//     method: "post",
//     headers: {
//       "content-type": "application/json",
//       "sec-x-tailscale-no-browsers": "setec",
//     },
//     body: JSON.stringify({ Name: prefix + s }),
//   });
//   if (!res.ok) {
//     throw new Error("CRITICAL: couldn't get secret");
//   }
//   const v = (await res.json()).Value as string;
//   return Buffer.from(v, "base64").toString("utf-8");
// }
// async function fetchEnv() {
//   const appSecrets = await fetchSecret("/app/secrets");
//   return {
//     ...JSON.parse(appSecrets),
//     DB_USER: prefix,
//     DB_PASSWORD: await fetchSecret("/mysql/password"),
//     DB_HOST: "localhost",
//     DB_PORT: 3306,
//     DB_SCHEMA: prefix,
//   };
// }

const envSchema = z.object({});

const env = (
  process.env.NODE_BUILD === "true" ?
    envSchema.catch({})
  : envSchema).parse(
  process.env.NODE_ENV === "production" ?
    // await fetchEnv()
    process.env
  : process.env,
);

export { env };
