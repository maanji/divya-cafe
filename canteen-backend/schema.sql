-- Fresh-install schema (V3). If you already have a V2 database with
-- data in it, do NOT run this — run migration_v2_to_v3.sql instead.
-- Run this against your MySQL database (phpMyAdmin -> SQL tab).

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'kitchen') NOT NULL DEFAULT 'kitchen',
  profile_pic VARCHAR(500) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(40) PRIMARY KEY,
  label VARCHAR(60) NOT NULL,
  emoji VARCHAR(10) NOT NULL DEFAULT '🍽️',
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS menu_items (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(255) NOT NULL,
  price INT NOT NULL,
  category_id VARCHAR(40) NOT NULL,
  popular TINYINT(1) NOT NULL DEFAULT 0,
  image_url VARCHAR(500) NOT NULL,
  available TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE IF NOT EXISTS settings (
  setting_key VARCHAR(60) PRIMARY KEY,
  setting_value VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(30) NOT NULL UNIQUE,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  order_type ENUM('pickup', 'delivery') NOT NULL DEFAULT 'pickup',
  payment_method ENUM('upi', 'cash') NOT NULL DEFAULT 'upi',
  payment_status ENUM('pending', 'paid') NOT NULL DEFAULT 'pending',
  subtotal INT NOT NULL,
  delivery_charge INT NOT NULL DEFAULT 0,
  total INT NOT NULL,
  status ENUM('new', 'preparing', 'ready', 'delivered', 'cancelled') NOT NULL DEFAULT 'new',
  special_instructions TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_orders_created_at (created_at),
  INDEX idx_orders_status (status),
  INDEX idx_orders_payment_status (payment_status)
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  item_id VARCHAR(40) NOT NULL,
  name VARCHAR(120) NOT NULL,
  price INT NOT NULL,
  qty INT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS daily_order_counters (
  order_date DATE PRIMARY KEY,
  seq INT NOT NULL DEFAULT 0
);

-- Default store settings (safe to run repeatedly)
INSERT IGNORE INTO settings (setting_key, setting_value) VALUES
  ('delivery_charge', '2'),
  ('delivery_open', '1'),
  ('store_open', '1'),
  ('cash_enabled', '1'),
  ('restaurant_name', 'My Canteen'),
  ('restaurant_logo', ''),
  ('support_number', '8873718153'),
  ('upi_id', ''),
  ('min_delivery_amount', '100'),
  ('prep_time_minutes', '20'),
  ('sound_enabled', '1');
