const express = require("express");
const router = express.Router();
const pool = require("../db");
const { requireRole } = require("../middleware/auth");

const RANGES = { daily: 1, weekly: 7, monthly: 30 };

// Builds a WHERE clause + params for either an explicit from/to date
// range (YYYY-MM-DD) or a rolling period (daily/weekly/monthly).
function dateFilter(query) {
  const { from, to, period } = query;
  if (from && to) {
    return { clause: "AND DATE(o.created_at) BETWEEN ? AND ?", params: [from, to] };
  }
  const days = RANGES[period] || RANGES.daily;
  return { clause: "AND o.created_at >= NOW() - INTERVAL ? DAY", params: [days] };
}

async function buildReport(query) {
  const { clause, params } = dateFilter(query);

  const [[totals]] = await pool.query(
    `SELECT COUNT(*) AS order_count, COALESCE(SUM(total), 0) AS revenue
     FROM orders o WHERE payment_status = 'paid' AND status != 'cancelled' ${clause}`,
    params
  );

  const [byDay] = await pool.query(
    `SELECT DATE(created_at) AS day, COUNT(*) AS order_count, COALESCE(SUM(total), 0) AS revenue
     FROM orders o WHERE payment_status = 'paid' AND status != 'cancelled' ${clause}
     GROUP BY DATE(created_at) ORDER BY day ASC`,
    params
  );

  const [topItems] = await pool.query(
    `SELECT oi.item_id, oi.name, SUM(oi.qty) AS qty_sold, SUM(oi.qty * oi.price) AS revenue
     FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE o.payment_status = 'paid' AND o.status != 'cancelled' ${clause}
     GROUP BY oi.item_id, oi.name ORDER BY qty_sold DESC LIMIT 20`,
    params
  );

  const [byPaymentMethod] = await pool.query(
    `SELECT payment_method, COUNT(*) AS order_count, COALESCE(SUM(total), 0) AS revenue
     FROM orders o WHERE payment_status = 'paid' AND status != 'cancelled' ${clause}
     GROUP BY payment_method`,
    params
  );

  return { totals, byDay, topItems, byPaymentMethod };
}

// GET /api/reports?period=daily|weekly|monthly  OR  ?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get("/", requireRole("admin"), async (req, res) => {
  try {
    const report = await buildReport(req.query);
    res.json({ period: req.query.period || "daily", ...report });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load report" });
  }
});

function toCsv(rows, columns) {
  const header = columns.join(",");
  const lines = rows.map((row) =>
    columns.map((col) => `"${String(row[col] ?? "").replace(/"/g, '""')}"`).join(",")
  );
  return [header, ...lines].join("\n");
}

// GET /api/reports/export?period=...  OR  ?from=...&to=...
// Returns a CSV of the by-day sales for the selected range.
router.get("/export", requireRole("admin"), async (req, res) => {
  try {
    const report = await buildReport(req.query);
    const csv = toCsv(report.byDay, ["day", "order_count", "revenue"]);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="sales-report.csv"`);
    res.send(csv);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to export report" });
  }
});

module.exports = router;
