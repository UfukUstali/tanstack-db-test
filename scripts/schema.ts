import { sql } from "drizzle-orm";
import { getTableConfig, MySqlDialect } from "drizzle-orm/mysql-core";
import type { MySqlTable } from "drizzle-orm/mysql-core";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import fs from "node:fs/promises";

const end = `ENGINE InnoDB,
  CHARSET utf8mb4,
  COLLATE utf8mb4_0900_ai_ci;`;

// TODO: BLOB and GEOMETRY
const noDefault = ["MySqlJson", "MySqlText"];

type Args = {
  schemaPath?: string;
  outPath?: string;
};

function parseArgs(argv: string[]): Args {
  const args: Args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--schema" || a === "-s") {
      args.schemaPath = argv[++i];
    } else if (a === "--out" || a === "-o") {
      args.outPath = argv[++i];
    }
  }
  return args;
}

async function loadSchemaModule(
  schemaPath?: string,
): Promise<Record<string, MySqlTable>> {
  if (schemaPath) {
    const url = pathToFileURL(resolve(schemaPath)).href;
    return await import(url);
  }
  // Fallback to project alias
  return await import("../server/db/schema");
}

async function generateSQL(schemaModule: Record<string, MySqlTable>) {
  const dialect = new MySqlDialect();
  let schemaString = "";

  const tables = Object.values(schemaModule).slice();

  // Ensure stable order by table name
  tables.sort((a: any, b: any) => {
    const ac = getTableConfig(a);
    const bc = getTableConfig(b);
    return ac.baseName.localeCompare(bc.baseName);
  });

  for (const table of tables as any[]) {
    const config = getTableConfig(table);
    const lines: string[] = [];

    config.columns.forEach((column) => {
      const name = column.name;
      let type = column.getSQLType();
      const columnType = column.columnType as
        | "MySqlInt"
        | "MySqlBigInt53"
        | "MySqlBigInt64"
        | "MySqlSerial"
        | "MySqlEnumColumn"
        | "MySqlBoolean"
        | "MySqlJson"
        | "MySqlVarchar"
        | "MySqlChar"
        | "MySqlDatetime";
      const nullable = column.notNull ? "NOT NULL" : "NULL";
      const modifiers = [] as string[];
      switch (columnType) {
        case "MySqlSerial": {
          type = "bigint unsigned";
          // fallthrough
        }
        case "MySqlBigInt53":
        case "MySqlBigInt64":
        case "MySqlInt": {
          // @ts-expect-error column cannot be narrowed to MySqlInt
          if (column.autoIncrement) {
            modifiers.push("auto_increment");
          }
          break;
        }
        default:
          break;
      }
      if (
        column.hasDefault &&
        column.default !== undefined &&
        !noDefault.includes(columnType)
      ) {
        modifiers.push(
          typeof column.default === "string" ? `DEFAULT '${column.default}'`
          : typeof column.default === "number" ? `DEFAULT ${column.default}`
          : dialect.sqlToQuery(sql`DEFAULT ${column.default}`).sql,
        );
      }

      lines.push(
        `  \`${name}\` ${type} ${nullable}${modifiers.length > 0 ? " " : ""}${modifiers.join(" ")}`,
      );
    });

    config.primaryKeys.forEach((key) => {
      const columns = key.columns.map((pk) => `\`${pk.name}\``);
      lines.push(`  PRIMARY KEY (${columns.join(", ")})`);
    });

    config.indexes.forEach((index) => {
      const columns = index.config.columns.map((pk) => {
        const name = dialect.sqlToQuery(pk.getSQL()).sql.split(".").pop();
        return `${name}`;
      });
      // @ts-expect-error i am highjacking the using property to add my custom index type
      if (index.config.using === "fulltext") {
        lines.push(
          `  FULLTEXT KEY \`${index.config.name}\` (${columns.join(", ")}) WITH PARSER ngram`,
        );
        return;
      }
      lines.push(
        `  ${index.config.unique ? "UNIQUE " : ""}KEY \`${index.config.name}\` (${columns.join(", ")})`,
      );
    });

    config.uniqueConstraints.forEach((constraint) => {
      const columns = constraint.columns.map((col) => {
        const name = dialect.sqlToQuery(col.getSQL()).sql.split(".").pop();
        return `${name}`;
      });
      lines.push(`  UNIQUE KEY \`${constraint.name}\` (${columns.join(", ")})`);
    });

    config.foreignKeys.forEach((fk) => {
      const ref = fk.reference();

      const columns = ref.columns.map((col) => {
        const name = dialect.sqlToQuery(col.getSQL()).sql.split(".").pop();
        return `${name}`;
      });
      const refTable = dialect.sqlToQuery(ref.foreignTable.getSQL()).sql;

      const refColumns = ref.foreignColumns.map((col) => {
        const name = dialect.sqlToQuery(col.getSQL()).sql.split(".").pop();
        return `${name}`;
      });

      lines.push(
        `  CONSTRAINT \`${fk.getName()}\` FOREIGN KEY (${columns.join(", ")}) REFERENCES ${refTable} (${refColumns.join(", ")})${fk.onDelete ? ` ON DELETE ${fk.onDelete.toUpperCase()}` : ""}${fk.onUpdate ? ` ON UPDATE ${fk.onUpdate.toUpperCase()}` : ""}`,
      );
    });

    schemaString += `CREATE TABLE \`${config.baseName}\` (\n${lines.join(",\n")}\n) ${end}\n\n`;
  }

  return schemaString;
}

async function main() {
  const { schemaPath, outPath } = parseArgs(process.argv.slice(2));
  const schemaModule = await loadSchemaModule(schemaPath);
  const sql = await generateSQL(schemaModule);

  if (outPath) {
    await fs.writeFile(outPath, sql, "utf8");
  } else {
    console.log(sql);
  }
}

main();
