#!/usr/bin/env tsx
import { spawn } from "child_process";
import { mkdir, writeFile } from "fs/promises";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Simple wrapper using Node primitives
// inherit shares with parent process, pipe gets the content into a string
function run(
  cmd: string,
  args: string[] = [],
  stdio: "inherit" | "pipe" = "pipe",
): Promise<string> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(cmd, args, {
      stdio,
    });

    let output = "";
    if (stdio === "pipe" && child.stdout) {
      child.stdout.on("data", (chunk) => {
        output += chunk.toString();
      });
    }
    if (child.stderr) {
      child.stderr.on("data", (chunk) => {
        process.stderr.write(chunk);
      });
    }

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolvePromise(output.trim());
      else reject(new Error(`${cmd} exited with code ${code}`));
    });
  });
}

async function ensureCmd(cmd: string) {
  try {
    await run("which", [cmd]);
  } catch {
    console.error(`${cmd} is required but not found in PATH`);
    process.exit(1);
  }
}

async function main() {
  const branch = process.argv[2] ?? "master";
  let remote: string | undefined;
  if (process.argv[3]) {
    if (process.argv[3] !== "local") {
      remote = process.argv[3];
    }
  } else {
    remote = "origin";
  }

  const rootDir = resolve(__dirname, "..");
  const outParent = resolve(rootDir, "server/db/schemadiff");
  const runId = `${new Date()
    .toISOString()
    .replace(/[-:T]/g, "")
    .slice(0, 14)}-${Math.floor(Math.random() * 10000)}`;
  const outDir = resolve(outParent, runId);

  await mkdir(outDir, { recursive: true });

  await ensureCmd("pnpm");
  await ensureCmd("schemadiff");
  await ensureCmd("git");

  const sourceSchemaTs = resolve(outDir, "schema.source.ts");
  const currentSchemaTs = resolve(rootDir, "server/db/schema.ts");

  if (remote) {
    await run("git", ["fetch", remote, branch, "--quiet"]);
  }

  const sourceSchema = await run("git", [
    "show",
    `${remote ? remote + "/" : ""}${branch}:server/db/schema.ts`,
  ]);
  await writeFile(sourceSchemaTs, sourceSchema);

  const sourceSql = resolve(outDir, "source.sql");
  const currentSql = resolve(outDir, "target.sql");

  await run("pnpm", [
    "exec",
    "tsx",
    resolve(rootDir, "scripts/schema.ts"),
    "--schema",
    sourceSchemaTs,
    "--out",
    sourceSql,
  ]);

  await run("pnpm", [
    "exec",
    "tsx",
    resolve(rootDir, "scripts/schema.ts"),
    "--schema",
    currentSchemaTs,
    "--out",
    currentSql,
  ]);

  await run(
    "schemadiff",
    ["diff", "--source", sourceSql, "--target", currentSql],
    "inherit",
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
