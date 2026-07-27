require("dotenv").config();
const express = require("express");
const cors = require("cors");
const compression = require("compression");
const path = require("path");

const authRoutes = require("./routes/auth");
const menuRoutes = require("./routes/menu");
const categoryRoutes = require("./routes/categories");
const orderRoutes = require("./routes/orders");
const settingsRoutes = require("./routes/settings");
const reportRoutes = require("./routes/reports");
const uploadRoutes = require("./routes/upload");
const userRoutes = require("./routes/users");
const paymentRoutes = require("./routes/payments");
const backupRoutes = require("./routes/backup");

const app = express();
const isProduction = process.env.NODE_ENV === "production";

// Hostinger (and most hosts) put the app behind a reverse proxy that
// terminates HTTPS — this makes Express trust X-Forwarded-* headers so
// secure cookies / req.protocol / rate-limit-by-IP all behave correctly.
app.set("trust proxy", 1);

app.use(compression()); // gzip responses — cheap win for JSON + the SPA build

const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

if (isProduction && allowedOrigins.length === 0) {
  console.warn(
    "CORS_ORIGIN is not set in production — the API is currently open to any origin. Set it to your frontend URL(s)."
  );
}

app.use(cors({ origin: allowedOrigins.length > 0 ? allowedOrigins : "*" }));
app.use(express.json());

// Cache uploaded images for a week — they're immutable (filenames include a
// timestamp), so this is a safe, meaningful perf win on repeat visits.
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"), {
    maxAge: "7d",
    immutable: true,
  })
);

app.get("/api/health", (req, res) => res.json({ ok: true, env: process.env.NODE_ENV || "development" }));

app.use("/api/auth", authRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/users", userRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/backup", backupRoutes);

app.use((req, res) => res.status(404).json({ error: "Not found" }));

// Central error handler. In production this never leaks stack traces or
// internal error messages to the client — only a generic message plus a
// request id you can grep for in the server logs.
app.use((err, req, res, next) => {
  const requestId = Math.random().toString(36).slice(2, 10);
  console.error(`[${requestId}]`, err);
  if (isProduction) {
    res.status(err.status || 500).json({ error: "Something went wrong. Please try again.", requestId });
  } else {
    res.status(err.status || 400).json({ error: err.message || "Request failed", stack: err.stack });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Canteen API running on port ${PORT} (${process.env.NODE_ENV || "development"})`);
});
