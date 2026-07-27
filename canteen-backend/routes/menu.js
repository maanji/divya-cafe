const express = require("express");
const router = express.Router();
const pool = require("../db");
const { requireRole } = require("../middleware/auth");

// GET /api/menu - public, only available items
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT m.*, c.label AS category_label
       FROM menu_items m JOIN categories c ON c.id = m.category_id
       WHERE m.available = 1
       ORDER BY c.sort_order, m.name`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load menu" });
  }
});

// GET /api/menu/all - admin only, includes unavailable items
router.get("/all", requireRole("admin"), async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT m.*, c.label AS category_label
       FROM menu_items m JOIN categories c ON c.id = m.category_id
       ORDER BY c.sort_order, m.name`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load menu" });
  }
});

// POST /api/menu - admin only, create item
router.post("/", requireRole("admin"), async (req, res) => {
  const { id, name, description, price, category_id, popular, image_url } = req.body;
  if (!id || !name || !price || !category_id || !image_url) {
    return res.status(400).json({ error: "id, name, price, category_id, image_url are required" });
  }
  try {
    await pool.query(
      `INSERT INTO menu_items (id, name, description, price, category_id, popular, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, name, description || "", price, category_id, popular ? 1 : 0, image_url]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create item (id may already exist)" });
  }
});

// PATCH /api/menu/:id - admin only, edit any field including availability / best-seller
router.patch("/:id", requireRole("admin"), async (req, res) => {
  const { name, description, price, category_id, popular, image_url, available } = req.body;
  try {
    await pool.query(
      `UPDATE menu_items SET
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        price = COALESCE(?, price),
        category_id = COALESCE(?, category_id),
        popular = COALESCE(?, popular),
        image_url = COALESCE(?, image_url),
        available = COALESCE(?, available)
       WHERE id = ?`,
      [
        name ?? null,
        description ?? null,
        price ?? null,
        category_id ?? null,
        popular === undefined ? null : popular ? 1 : 0,
        image_url ?? null,
        available === undefined ? null : available ? 1 : 0,
        req.params.id,
      ]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update item" });
  }
});

// DELETE /api/menu/:id - admin only
router.delete("/:id", requireRole("admin"), async (req, res) => {
  try {
    await pool.query("DELETE FROM menu_items WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete item" });
  }
});

module.exports = router;
