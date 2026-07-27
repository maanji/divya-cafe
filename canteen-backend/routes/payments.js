const express = require("express");
const router = express.Router();
const paymentService = require("../services/paymentService");
const pool = require("../db");

// Shared by /initiate and /retry — a "retry" is just re-running initiate
// for an order that's still pending (e.g. the customer closed the gateway
// tab without paying).
async function handleInitiate(req, res) {
  const { orderNumber, returnUrl } = req.body;
  if (!orderNumber) return res.status(400).json({ error: "orderNumber is required" });

  try {
    const [rows] = await pool.query("SELECT * FROM orders WHERE order_number = ?", [orderNumber]);
    if (rows.length === 0) return res.status(404).json({ error: "Order not found" });
    const order = rows[0];

    if (order.payment_method !== "upi") {
      return res.status(400).json({ error: "This order is not an online-payment order" });
    }
    if (order.payment_status === "paid") {
      return res.status(400).json({ error: "This order is already paid" });
    }

    const base = returnUrl || process.env.FRONTEND_URL || "http://localhost:5173";
    const finalReturnUrl = `${base}${base.includes("?") ? "&" : "?"}payment_order=${order.order_number}`;

    const { redirectUrl } = await paymentService.initiatePayment({ order, returnUrl: finalReturnUrl });
    res.json({ redirectUrl });
  } catch (err) {
    console.error("Payment initiate error:", err);
    res.status(500).json({ error: "Could not start payment" });
  }
}

// POST /api/payments/initiate
// body: { orderNumber, returnUrl }
// returnUrl is the page the gateway should send the browser back to after
// payment — the frontend passes its own current origin so nothing here is
// hardcoded to one domain. Falls back to FRONTEND_URL from .env if omitted.
router.post("/initiate", handleInitiate);

// POST /api/payments/retry — re-runs initiate for a still-pending order.
// Kept as a separate named route so the frontend's "Retry Payment" button
// and any future retry-specific logic (rate limiting, etc.) have a clear home.
router.post("/retry", handleInitiate);

// GET /api/payments/status/:orderNumber
// Used by the frontend while it waits on the return page, and as a
// safety-net in case the webhook is delayed or blocked by the host.
router.get("/status/:orderNumber", async (req, res) => {
  try {
    const { orderNumber } = req.params;
    const [rows] = await pool.query("SELECT payment_status FROM orders WHERE order_number = ?", [orderNumber]);
    if (rows.length === 0) return res.status(404).json({ error: "Order not found" });

    if (rows[0].payment_status === "paid") {
      return res.json({ paid: true });
    }

    const result = await paymentService.checkStatus(orderNumber);
    if (result.paid) {
      await pool.query(
        "UPDATE orders SET payment_status = 'paid' WHERE order_number = ? AND payment_status != 'paid'",
        [orderNumber]
      );
    }
    res.json({ paid: result.paid, failed: result.failed });
  } catch (err) {
    console.error("Payment status check error:", err);
    res.status(500).json({ error: "Could not check payment status" });
  }
});

// POST /api/payments/webhook
// Configure this URL (e.g. https://api.yourdomain.com/api/payments/webhook)
// with the gateway. This is the source of truth for marking an order paid —
// the frontend return page is just UX on top of it.
router.post("/webhook", express.json(), async (req, res) => {
  try {
    const authHeader = req.headers.authorization || "";
    const { orderNumber, paid } = paymentService.verifyWebhook(authHeader, JSON.stringify(req.body));

    if (orderNumber && paid) {
      await pool.query(
        "UPDATE orders SET payment_status = 'paid' WHERE order_number = ? AND payment_status != 'paid'",
        [orderNumber]
      );
    }
    // Always 200 once we've understood the payload, so the gateway stops retrying.
    res.sendStatus(200);
  } catch (err) {
    console.error("Webhook validation failed:", err);
    res.sendStatus(400);
  }
});

module.exports = router;
