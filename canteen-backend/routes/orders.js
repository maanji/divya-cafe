const express = require("express");
const router = express.Router();
const pool = require("../db");
const { requireRole } = require("../middleware/auth");

// Atomically gets the next sequence number for today and formats
// DDMMYYYY-001, resetting every day. Uses a row-level lock so two
// simultaneous orders never collide.
async function nextOrderNumber(conn) {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  const dateKey = `${yyyy}-${mm}-${dd}`;

  await conn.query(
    `INSERT INTO daily_order_counters (order_date, seq) VALUES (?, 1)
     ON DUPLICATE KEY UPDATE seq = seq + 1`,
    [dateKey]
  );
  const [rows] = await conn.query("SELECT seq FROM daily_order_counters WHERE order_date = ?", [dateKey]);
  const seq = String(rows[0].seq).padStart(3, "0");
  return `${dd}${mm}${yyyy}-${seq}`;
}

async function attachItems(pool, orders) {
  const ids = orders.map((o) => o.id);
  if (ids.length === 0) return orders;
  const [items] = await pool.query("SELECT * FROM order_items WHERE order_id IN (?)", [ids]);
  const byOrder = items.reduce((acc, i) => {
    (acc[i.order_id] ||= []).push(i);
    return acc;
  }, {});
  return orders.map((o) => ({ ...o, items: byOrder[o.id] || [] }));
}

// POST /api/orders - place a new order (public).
// UPI is treated as paid immediately (payment gateway would confirm this
// in a real integration). Cash starts pending until admin approves it.
router.post("/", async (req, res) => {
  const { name, phone, orderType, paymentMethod, items, specialInstructions } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ error: "Name and phone are required" });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Cart is empty" });
  }

  try {
    const [settingsRows] = await pool.query(
      "SELECT setting_key, setting_value FROM settings WHERE setting_key IN " +
        "('delivery_charge','delivery_open','store_open','cash_enabled','min_delivery_amount')"
    );
    const s = {};
    for (const row of settingsRows) s[row.setting_key] = row.setting_value;

    if (s.store_open === "0") {
      return res.status(400).json({ error: "Restaurant is currently closed" });
    }
    const type = orderType === "delivery" ? "delivery" : "pickup";
    if (type === "delivery" && s.delivery_open === "0") {
      return res.status(400).json({ error: "Delivery is currently disabled" });
    }
    const method = paymentMethod === "cash" ? "cash" : "upi";
    if (method === "cash" && s.cash_enabled === "0") {
      return res.status(400).json({ error: "Cash payment is currently disabled" });
    }

    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const minDelivery = Number(s.min_delivery_amount ?? 100);
    if (type === "delivery" && subtotal < minDelivery) {
      return res.status(400).json({ error: `Minimum delivery order amount is ₹${minDelivery}.` });
    }

    const deliveryCharge = type === "delivery" ? Number(s.delivery_charge ?? 2) : 0;
    const total = subtotal + deliveryCharge;
    // Both payment methods now start pending: cash needs admin approval,
    // UPI gets confirmed automatically by the PhonePe webhook once the
    // customer actually pays (see routes/payments.js).
    const paymentStatus = "pending";

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const orderNumber = await nextOrderNumber(conn);
      const [result] = await conn.query(
        `INSERT INTO orders
          (order_number, customer_name, phone, order_type, payment_method, payment_status,
           subtotal, delivery_charge, total, special_instructions)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderNumber, name, phone, type, method, paymentStatus, subtotal, deliveryCharge, total, specialInstructions || null]
      );
      const orderId = result.insertId;
      for (const item of items) {
        await conn.query(
          "INSERT INTO order_items (order_id, item_id, name, price, qty) VALUES (?, ?, ?, ?, ?)",
          [orderId, item.id, item.name, item.price, item.qty]
        );
      }
      await conn.commit();
      res.status(201).json({ orderNumber, subtotal, deliveryCharge, total, paymentStatus });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to place order" });
  }
});

// GET /api/orders/:orderNumber - track a single order (public)
router.get("/:orderNumber", async (req, res) => {
  try {
    const [orders] = await pool.query("SELECT * FROM orders WHERE order_number = ?", [
      req.params.orderNumber,
    ]);
    if (orders.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }
    const [prepRows] = await pool.query(
      "SELECT setting_value FROM settings WHERE setting_key = 'prep_time_minutes'"
    );
    const prepMinutes = Number(prepRows[0]?.setting_value ?? 20);
    const [withItems] = [await attachItems(pool, orders)];
    const order = withItems[0];
    const estimatedReadyAt = new Date(new Date(order.created_at).getTime() + prepMinutes * 60000);
    res.json({ ...order, estimated_ready_at: estimatedReadyAt.toISOString() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch order" });
  }
});

// GET /api/orders - kitchen queue: PAID orders that are still active, plus
// today's delivered orders (so the kitchen's "Delivered" column has content).
// Cash orders awaiting admin approval do not show up here at all.
router.get("/", requireRole("admin", "kitchen"), async (req, res) => {
  try {
    const [orders] = await pool.query(
      `SELECT * FROM orders
       WHERE payment_status = 'paid'
         AND status != 'cancelled'
         AND (status != 'delivered' OR DATE(created_at) = CURDATE())
       ORDER BY created_at ASC`
    );
    res.json(await attachItems(pool, orders));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

const VALID_STATUSES = ["new", "preparing", "ready", "delivered", "cancelled"];

// PATCH /api/orders/:id/status - kitchen/admin, advance the kitchen workflow
router.patch("/:id/status", requireRole("admin", "kitchen"), async (req, res) => {
  const { status } = req.body;
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }
  try {
    await pool.query("UPDATE orders SET status = ? WHERE id = ?", [status, req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update order" });
  }
});

// GET /api/orders/admin/all - admin only, everything (including cash pending approval).
// Supports search (order number / customer name / phone), a single-date
// filter, and pagination.
router.get("/admin/all", requireRole("admin"), async (req, res) => {
  const { q, date, page = 1, pageSize = 20 } = req.query;
  const limit = Math.min(Number(pageSize) || 20, 100);
  const offset = (Math.max(Number(page) || 1, 1) - 1) * limit;

  const where = [];
  const params = [];
  if (q) {
    where.push("(order_number LIKE ? OR customer_name LIKE ? OR phone LIKE ?)");
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (date) {
    where.push("DATE(created_at) = ?");
    params.push(date);
  }
  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";

  try {
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM orders ${whereClause}`, params);
    const [orders] = await pool.query(
      `SELECT * FROM orders ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    res.json({ orders: await attachItems(pool, orders), total, page: Number(page), pageSize: limit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

// GET /api/orders/admin/stats/today - admin dashboard cards
router.get("/admin/stats/today", requireRole("admin"), async (req, res) => {
  try {
    const [[sales]] = await pool.query(
      `SELECT COALESCE(SUM(total), 0) AS revenue, COUNT(*) AS order_count
       FROM orders WHERE payment_status = 'paid' AND status != 'cancelled' AND DATE(created_at) = CURDATE()`
    );
    const [statusCounts] = await pool.query(
      `SELECT status, COUNT(*) AS c FROM orders WHERE DATE(created_at) = CURDATE() GROUP BY status`
    );
    const [paymentCounts] = await pool.query(
      `SELECT payment_method, COUNT(*) AS c FROM orders
       WHERE payment_status = 'paid' AND DATE(created_at) = CURDATE() GROUP BY payment_method`
    );
    const [topItems] = await pool.query(
      `SELECT oi.name, SUM(oi.qty) AS qty_sold
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE o.payment_status = 'paid' AND o.status != 'cancelled' AND DATE(o.created_at) = CURDATE()
       GROUP BY oi.name ORDER BY qty_sold DESC LIMIT 5`
    );
    const [recent] = await pool.query(`SELECT * FROM orders ORDER BY created_at DESC LIMIT 10`);

    const statusMap = { new: 0, preparing: 0, ready: 0, delivered: 0, pending_payment: 0 };
    for (const row of statusCounts) statusMap[row.status] = row.c;
    const [[pendingPayment]] = await pool.query(
      `SELECT COUNT(*) AS c FROM orders WHERE payment_status = 'pending' AND DATE(created_at) = CURDATE()`
    );
    statusMap.pending_payment = pendingPayment.c;

    const paymentMap = { cash: 0, upi: 0 };
    for (const row of paymentCounts) paymentMap[row.payment_method] = row.c;

    res.json({
      todaySales: sales.revenue,
      todayOrders: sales.order_count,
      statusCounts: statusMap,
      paymentCounts: paymentMap,
      topItems,
      recentOrders: await attachItems(pool, recent),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load dashboard stats" });
  }
});

// PATCH /api/orders/:id/approve-payment - admin only, confirm cash received.
// Once approved, the order becomes visible in the kitchen queue.
router.patch("/:id/approve-payment", requireRole("admin"), async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT payment_method FROM orders WHERE id = ?", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Order not found" });
    if (rows[0].payment_method !== "cash") {
      return res.status(400).json({ error: "Only cash orders need manual approval" });
    }
    await pool.query("UPDATE orders SET payment_status = 'paid' WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to approve payment" });
  }
});

module.exports = router;
