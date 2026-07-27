const express = require("express");
const router = express.Router();
const pool = require("../db");
const { requireRole } = require("../middleware/auth");

const ALLOWED_KEYS = [
  "delivery_charge",
  "delivery_open",
  "store_open",
  "cash_enabled",
  "restaurant_name",
  "restaurant_logo",
  "support_number",
  "upi_id",
  "min_delivery_amount",
  "prep_time_minutes",
  "sound_enabled",
];

// GET /api/settings - public, used by the customer app
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT setting_key, setting_value FROM settings");
    const settings = {};
    for (const row of rows) settings[row.setting_key] = row.setting_value;
    res.json({
      delivery_charge: Number(settings.delivery_charge ?? 2),
      delivery_open: settings.delivery_open !== "0",
      store_open: settings.store_open !== "0",
      cash_enabled: settings.cash_enabled !== "0",
      min_delivery_amount: Number(settings.min_delivery_amount ?? 100),
      prep_time_minutes: Number(settings.prep_time_minutes ?? 20),
      restaurant_name: settings.restaurant_name || "My Canteen",
      restaurant_logo: settings.restaurant_logo || "",
      support_number: settings.support_number || "8873718153",
      upi_id: settings.upi_id || "",
      sound_enabled: settings.sound_enabled !== "0",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load settings" });
  }
});

// PATCH /api/settings - admin only, body: { delivery_charge?, delivery_open?, store_open? }
router.patch("/", requireRole("admin"), async (req, res) => {
  const updates = req.body;
  try {
    for (const key of Object.keys(updates)) {
      if (!ALLOWED_KEYS.includes(key)) continue;
      const value =
        typeof updates[key] === "boolean" ? (updates[key] ? "1" : "0") : String(updates[key]);
      await pool.query(
        `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, value]
      );
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update settings" });
  }
});

module.exports = router;
