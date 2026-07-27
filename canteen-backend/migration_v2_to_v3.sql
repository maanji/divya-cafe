-- V2 -> V3 migration. Safe to run on a database that already has the
-- V2 tables (users, categories, menu_items, settings, orders, order_items).
-- Does NOT delete or truncate anything.

-- 1. Users: profile picture + active/deactivated flag
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS profile_pic VARCHAR(500) NULL,
  ADD COLUMN IF NOT EXISTS active TINYINT(1) NOT NULL DEFAULT 1;

-- 2. Orders: special instructions, and a 'new' status so the kitchen
--    can distinguish "just arrived" from "already being cooked".
--    Existing rows with status='preparing' are left as-is (they are
--    already being worked on); only the enum gains 'new' as an option
--    for orders placed after this migration.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS special_instructions TEXT NULL,
  MODIFY COLUMN status ENUM('new','preparing','ready','delivered','cancelled')
    NOT NULL DEFAULT 'new';

-- 3. Daily order-number counter (DDMMYYYY-001, resets each day)
CREATE TABLE IF NOT EXISTS daily_order_counters (
  order_date DATE PRIMARY KEY,
  seq INT NOT NULL DEFAULT 0
);

-- 4. New store settings (safe to re-run; INSERT IGNORE keeps any value
--    an admin may have already set)
INSERT IGNORE INTO settings (setting_key, setting_value) VALUES
  ('restaurant_name', 'My Canteen'),
  ('restaurant_logo', ''),
  ('support_number', '8873718153'),
  ('upi_id', ''),
  ('min_delivery_amount', '100'),
  ('prep_time_minutes', '20'),
  ('cash_enabled', '1');

-- ---------------------------------------------------------------------
-- Notes:
-- - `ADD COLUMN IF NOT EXISTS` / `MODIFY COLUMN` requires MySQL 8.0+ or
--   MariaDB 10.5+. If your Hostinger DB is older and this errors, drop
--   the "IF NOT EXISTS" and run each ALTER once (ignore "duplicate
--   column" errors on a second run).
-- - This migration does not touch menu_items, categories, or existing
--   order rows beyond the status enum widening above.
-- ---------------------------------------------------------------------
