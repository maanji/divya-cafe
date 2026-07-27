const express = require("express");
const router = express.Router();
const multer = require("multer");
const sharp = require("sharp");
const path = require("path");
const fs = require("fs");
const { requireRole } = require("../middleware/auth");

const uploadDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// Keep the file in memory instead of writing the original to disk — we
// only ever want the optimized WebP version to stick around.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB raw upload cap, before optimization
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed"));
    }
    cb(null, true);
  },
});

// POST /api/upload - admin only. Resizes (max 1000px wide, preserves aspect
// ratio, never upscales) and re-encodes to WebP for a much smaller file
// size than the original JPEG/PNG, then returns a URL to use as
// image_url on a menu item, category, logo, or profile picture.
router.post("/", requireRole("admin"), upload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No image uploaded" });

  try {
    const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}.webp`;
    const outputPath = path.join(uploadDir, filename);

    await sharp(req.file.buffer)
      .rotate() // respects EXIF orientation before resizing
      .resize({ width: 1000, withoutEnlargement: true })
      .webp({ quality: 78 })
      .toFile(outputPath);

    const url = `${req.protocol}://${req.get("host")}/uploads/${filename}`;
    res.json({ url });
  } catch (err) {
    console.error("Image optimization failed:", err);
    res.status(500).json({ error: "Could not process image" });
  }
});

module.exports = router;
