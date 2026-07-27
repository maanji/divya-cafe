const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const pool = require("../db");
const { requireRole } = require("../middleware/auth");

// GET /api/users - admin only
router.get("/", requireRole("admin"), async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, username, role, profile_pic, active FROM users ORDER BY role, username"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load users" });
  }
});

// POST /api/users - admin only, create a new admin or kitchen account
router.post("/", requireRole("admin"), async (req, res) => {
  const { username, password, role } = req.body;
  if (!username || !password || !["admin", "kitchen"].includes(role)) {
    return res.status(400).json({ error: "username, password, and a valid role are required" });
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    await pool.query("INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)", [
      username,
      hash,
      role,
    ]);
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create user (username may already exist)" });
  }
});

// PATCH /api/users/:id - admin only. Body may include any of:
// username, password (resets it), active, profile_pic
router.patch("/:id", requireRole("admin"), async (req, res) => {
  const { username, password, active, profile_pic } = req.body;
  try {
    if (username !== undefined) {
      await pool.query("UPDATE users SET username = ? WHERE id = ?", [username, req.params.id]);
    }
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      await pool.query("UPDATE users SET password_hash = ? WHERE id = ?", [hash, req.params.id]);
    }
    if (active !== undefined) {
      await pool.query("UPDATE users SET active = ? WHERE id = ?", [active ? 1 : 0, req.params.id]);
    }
    if (profile_pic !== undefined) {
      await pool.query("UPDATE users SET profile_pic = ? WHERE id = ?", [profile_pic, req.params.id]);
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update user (username may already be taken)" });
  }
});

// DELETE /api/users/:id - admin only
router.delete("/:id", requireRole("admin"), async (req, res) => {
  if (String(req.user.userId) === req.params.id) {
    return res.status(400).json({ error: "You can't delete your own account while logged in" });
  }
  try {
    await pool.query("DELETE FROM users WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete user" });
  }
});

module.exports = router;
