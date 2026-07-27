const express = require("express");
const router = express.Router();
const pool = require("../db");
const { requireRole } = require("../middleware/auth");

// GET /api/categories - public
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM categories ORDER BY sort_order, label");
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load categories" });
  }
});

// POST /api/categories - admin only
router.post("/", requireRole("admin"), async (req, res) => {
  const { id, label, emoji, sort_order } = req.body;
  if (!id || !label) {
    return res.status(400).json({ error: "id and label are required" });
  }
  try {
    await pool.query(
      "INSERT INTO categories (id, label, emoji, sort_order) VALUES (?, ?, ?, ?)",
      [id, label, emoji || "🍽️", sort_order || 0]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create category (id may already exist)" });
  }
});

// PATCH /api/categories/:id - admin only
router.patch("/:id", requireRole("admin"), async (req, res) => {
  const { label, emoji, sort_order } = req.body;
  try {
    await pool.query(
      "UPDATE categories SET label = COALESCE(?, label), emoji = COALESCE(?, emoji), sort_order = COALESCE(?, sort_order) WHERE id = ?",
      [label ?? null, emoji ?? null, sort_order ?? null, req.params.id]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update category" });
  }
});

// DELETE /api/categories/:id - admin only. Blocked if items still use it.
router.delete("/:id", requireRole("admin"), async (req, res) => {
  try {
    const [items] = await pool.query("SELECT COUNT(*) AS c FROM menu_items WHERE category_id = ?", [
      req.params.id,
    ]);
    if (items[0].c > 0) {
      return res.status(400).json({ error: "Move or delete items in this category first" });
    }
    await pool.query("DELETE FROM categories WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete category" });
  }
});

module.exports = router;
