-- V3 -> RC1 migration. Purely additive: one new setting, three indexes.
-- Nothing existing is altered or deleted. Safe to run on a live database.

INSERT IGNORE INTO settings (setting_key, setting_value) VALUES ('sound_enabled', '1');

-- Indexes for the queries that got heavier in V3 (admin search, reports,
-- kitchen queue). MySQL/MariaDB don't support "ADD INDEX IF NOT EXISTS"
-- everywhere, so this uses a guarded procedure — safe to run even if some
-- of these already exist from a previous attempt.
DELIMITER $$
CREATE PROCEDURE add_index_if_missing()
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'orders' AND index_name = 'idx_orders_created_at'
  ) THEN
    ALTER TABLE orders ADD INDEX idx_orders_created_at (created_at);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'orders' AND index_name = 'idx_orders_status'
  ) THEN
    ALTER TABLE orders ADD INDEX idx_orders_status (status);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'orders' AND index_name = 'idx_orders_payment_status'
  ) THEN
    ALTER TABLE orders ADD INDEX idx_orders_payment_status (payment_status);
  END IF;
END$$
DELIMITER ;

CALL add_index_if_missing();
DROP PROCEDURE add_index_if_missing;
