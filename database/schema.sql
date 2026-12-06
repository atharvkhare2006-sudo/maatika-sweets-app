-- Maati Ka Sweets and Snacks - MySQL / MariaDB Schema
-- Compatible with XAMPP MariaDB 10.4+ and MySQL 8.0+

CREATE DATABASE IF NOT EXISTS maatika_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE maatika_db;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('CUSTOMER', 'ADMIN') NOT NULL DEFAULT 'CUSTOMER',
  default_address VARCHAR(255) DEFAULT 'Vijay Nagar, Indore, MP',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(140) NOT NULL,
  category ENUM('SWEETS', 'SNACKS', 'GIFT_BOXES') NOT NULL,
  festival_tag VARCHAR(100) NOT NULL,
  description VARCHAR(400) NOT NULL,
  weight_label VARCHAR(50) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  delivery_mode ENUM('LOCAL_FRESH', 'COURIER_READY') NOT NULL,
  prep_time_label VARCHAR(40) NOT NULL,
  batch_code VARCHAR(40) NOT NULL,
  fssai_badge VARCHAR(60) NOT NULL DEFAULT 'Fresh Kitchen Batch',
  image_url LONGTEXT NOT NULL,
  is_popular TINYINT(1) NOT NULL DEFAULT 0,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  stock_packs INT NOT NULL DEFAULT 40,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS offers (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  title VARCHAR(140) NOT NULL,
  subtitle VARCHAR(255) NOT NULL,
  badge_text VARCHAR(60) NOT NULL,
  discount_percent INT NOT NULL DEFAULT 0,
  min_order_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  offer_type ENUM('THIRD_ORDER_LOYALTY', 'PROMO_CODE', 'BULK_OFFICE') NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS saved_items (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_saved_user_product (user_id, product_id),
  CONSTRAINT fk_saved_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_saved_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS cart_items (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_cart_user_product (user_id, product_id),
  CONSTRAINT fk_cart_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS orders (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  user_id BIGINT NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  delivery_address VARCHAR(255) NOT NULL,
  order_type ENUM('RETAIL', 'BULK_OFFICE') NOT NULL DEFAULT 'RETAIL',
  subtotal DECIMAL(10, 2) NOT NULL,
  discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  discount_label VARCHAR(120) NULL,
  delivery_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  gst_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(10, 2) NOT NULL,
  payment_method ENUM('UPI_QR', 'COD') NOT NULL DEFAULT 'UPI_QR',
  payment_status ENUM('PENDING_UPI', 'PAID_VERIFIED', 'COD_PENDING') NOT NULL DEFAULT 'PENDING_UPI',
  upi_uri VARCHAR(512) NOT NULL,
  upi_reference VARCHAR(120) NULL,
  order_status ENUM('PLACED', 'PREPARING', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED') NOT NULL DEFAULT 'PLACED',
  delivery_boy_name VARCHAR(100) NULL,
  delivery_boy_phone VARCHAR(20) NULL,
  eta_minutes INT NULL,
  feedback_rating INT NULL,
  feedback_comment VARCHAR(400) NULL,
  notes VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  product_name VARCHAR(140) NOT NULL,
  weight_label VARCHAR(50) NOT NULL,
  batch_code VARCHAR(40) NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  quantity INT NOT NULL,
  line_total DECIMAL(10, 2) NOT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE INDEX idx_products_category ON products(category, is_available);
CREATE INDEX idx_orders_user_created ON orders(user_id, created_at);
