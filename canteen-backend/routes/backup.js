const express = require("express");
const router = express.Router();
const pool = require("../db");
const { requireRole } = require("../middleware/auth");

// Order matters: children before parents would break foreign keys on
// restore, so we dump in an order that's safe to replay top-to-bottom
// against a database that already has schema.sql applied.
const TABLES = [
  "categories",
  "menu_items",
  "settings",
  "users",
  "orders",
  "order_items",
  "daily_order_counters",
];

function escapeValue(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return String(value);
  if (Buffer.isBuffer(value)) return `'${value.toString("hex")}'`;
  if (value instanceof Date) return `'${value.toISOString().slice(0, 19).replace("T", " ")}'`;
  return `'${String(value).replace(/\\/g, "\\\\").replace(/'/g, "''")}'`;
}

async function dumpTable(tableName) {
  const [rows] = await pool.query(`SELECT * FROM \`${tableName}\``);
  if (rows.length === 0) return `-- ${tableName}: no rows\n`;

  const columns = Object.keys(rows[0]);
  const columnList = columns.map((c) => `\`${c}\``).join(", ");
  const valueLines = rows.map((row) => `(${columns.map((c) => escapeValue(row[c])).join(", ")})`);

  return (
    `-- ${tableName}: ${rows.length} row(s)\n` +
    `INSERT INTO \`${tableName}\` (${columnList}) VALUES\n` +
    valueLines.join(",\n") +
    ";\n"
  );
}

// GET /api/backup/download - admin only. Streams a .sql file containing
// every table's current data as INSERT statements. To restore: apply
// schema.sql (or migration_v2_to_v3.sql + migration_v3_to_rc1.sql) to a
// fresh database first, then run this file against it.
router.get("/download", requireRole("admin"), async (req, res) => {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const parts = [
      `-- Canteen database backup — ${new Date().toISOString()}\n`,
      `-- Restore into a database that already has the schema applied\n`,
      `-- (run schema.sql / the migration files first).\n\n`,
      "SET FOREIGN_KEY_CHECKS=0;\n\n",
    ];

    for (const table of TABLES) {
      parts.push(await dumpTable(table));
      parts.push("\n");
    }
    parts.push("SET FOREIGN_KEY_CHECKS=1;\n");

    res.setHeader("Content-Type", "application/sql");
    res.setHeader("Content-Disposition", `attachment; filename="canteen-backup-${timestamp}.sql"`);
    res.send(parts.join(""));
  } catch (err) {
    console.error("Backup generation failed:", err);
    res.status(500).json({ error: "Failed to generate backup" });
  }
});

module.exports = router;
