-- ============================================================
-- DE-REGO RESTAURANT — PostgreSQL Database Setup
-- High-performance schema for 10,000+ orders/rush hour
-- Run: psql -U postgres -f init_db.sql
-- ============================================================

-- Create database and user
CREATE DATABASE derego_db;
CREATE USER derego_user WITH ENCRYPTED PASSWORD 'your_strong_password';
GRANT ALL PRIVILEGES ON DATABASE derego_db TO derego_user;

\c derego_db;

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements"; -- Query performance monitoring

-- ============================================================
-- USERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS users_user (
    id BIGSERIAL PRIMARY KEY,
    password VARCHAR(128) NOT NULL,
    last_login TIMESTAMPTZ,
    is_superuser BOOLEAN NOT NULL DEFAULT FALSE,
    username VARCHAR(150) UNIQUE NOT NULL,
    first_name VARCHAR(150) NOT NULL DEFAULT '',
    last_name VARCHAR(150) NOT NULL DEFAULT '',
    email VARCHAR(254) UNIQUE NOT NULL,
    is_staff BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    phone VARCHAR(20) DEFAULT '',
    newsletter_subscribed BOOLEAN NOT NULL DEFAULT FALSE,
    date_joined TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_users_email ON users_user(email);
CREATE INDEX idx_users_created ON users_user(created_at DESC);

-- ============================================================
-- MENU TABLES
-- ============================================================
CREATE TABLE IF NOT EXISTS menu_category (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT DEFAULT '',
    emoji VARCHAR(10) DEFAULT '',
    "order" INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS menu_menuitem (
    id BIGSERIAL PRIMARY KEY,
    category_id BIGINT NOT NULL REFERENCES menu_category(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(200) UNIQUE NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price NUMERIC(10, 2) NOT NULL,
    emoji VARCHAR(10) DEFAULT '',
    is_vegetarian BOOLEAN NOT NULL DEFAULT FALSE,
    is_spicy BOOLEAN NOT NULL DEFAULT FALSE,
    is_gluten_free BOOLEAN NOT NULL DEFAULT FALSE,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    prep_time_minutes INTEGER NOT NULL DEFAULT 20,
    calories INTEGER,
    rating NUMERIC(3, 2) NOT NULL DEFAULT 0.00,
    review_count INTEGER NOT NULL DEFAULT 0,
    order_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance indexes for high-traffic menu queries
CREATE INDEX idx_menu_category_available ON menu_menuitem(category_id, is_available);
CREATE INDEX idx_menu_featured ON menu_menuitem(is_featured, is_available);
CREATE INDEX idx_menu_order_count ON menu_menuitem(order_count DESC);
CREATE INDEX idx_menu_price ON menu_menuitem(price);

-- ============================================================
-- ORDERS TABLES
-- ============================================================
CREATE TABLE IF NOT EXISTS orders_order (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users_user(id) ON DELETE SET NULL,
    order_number VARCHAR(20) UNIQUE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    delivery_type VARCHAR(20) NOT NULL DEFAULT 'delivery',
    delivery_address TEXT DEFAULT '',
    special_instructions TEXT DEFAULT '',
    subtotal NUMERIC(12, 2) NOT NULL,
    delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 1500.00,
    discount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total NUMERIC(12, 2) NOT NULL,
    customer_name VARCHAR(200) NOT NULL,
    customer_email VARCHAR(254) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    confirmed_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    estimated_delivery TIMESTAMPTZ
);

-- Critical indexes for rush hour performance
CREATE INDEX idx_orders_status_created ON orders_order(status, created_at DESC);
CREATE INDEX idx_orders_customer_email ON orders_order(customer_email, created_at DESC);
CREATE INDEX idx_orders_created ON orders_order(created_at DESC);
CREATE INDEX idx_orders_number ON orders_order(order_number);

CREATE TABLE IF NOT EXISTS orders_orderitem (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders_order(id) ON DELETE CASCADE,
    menu_item_id BIGINT NOT NULL REFERENCES menu_menuitem(id) ON DELETE PROTECT,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price NUMERIC(10, 2) NOT NULL,
    subtotal NUMERIC(12, 2) NOT NULL
);
CREATE INDEX idx_orderitem_order ON orders_orderitem(order_id);
CREATE INDEX idx_orderitem_menu ON orders_orderitem(menu_item_id);

-- ============================================================
-- PAYMENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS payments_payment (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT UNIQUE NOT NULL REFERENCES orders_order(id) ON DELETE CASCADE,
    reference VARCHAR(100) UNIQUE NOT NULL,
    paystack_id VARCHAR(100) DEFAULT '',
    amount NUMERIC(12, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'NGN',
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    payment_method VARCHAR(50) DEFAULT '',
    channel VARCHAR(50) DEFAULT '',
    ip_address INET,
    metadata JSONB NOT NULL DEFAULT '{}',
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_payments_reference ON payments_payment(reference);
CREATE INDEX idx_payments_status ON payments_payment(status, created_at DESC);
CREATE INDEX idx_payments_order ON payments_payment(order_id);

-- ============================================================
-- SEED: CATEGORIES
-- ============================================================
INSERT INTO menu_category (name, slug, emoji, "order") VALUES
    ('Starters', 'starters', '🥗', 1),
    ('Main Course', 'mains', '🍲', 2),
    ('Grills & BBQ', 'grills', '🥩', 3),
    ('Seafood', 'seafood', '🦞', 4),
    ('Desserts', 'desserts', '🍮', 5),
    ('Drinks', 'drinks', '🥂', 6)
ON CONFLICT DO NOTHING;

-- ============================================================
-- SEED: MENU ITEMS
-- ============================================================
INSERT INTO menu_menuitem (category_id, name, slug, description, price, emoji, is_vegetarian, is_spicy, is_featured, rating, review_count, order_count) VALUES
    (2, 'Jollof Rice Special', 'jollof-rice-special', 'Our signature smoky jollof rice with tender chicken and crispy fried plantain.', 4500.00, '🍚', FALSE, TRUE, TRUE, 4.90, 234, 1200),
    (4, 'Grilled Tilapia', 'grilled-tilapia', 'Whole tilapia grilled to perfection with aromatic herbs, served with chips and salad.', 7500.00, '🐟', FALSE, FALSE, TRUE, 4.80, 187, 890),
    (1, 'Peppered Snail', 'peppered-snail', 'Tender garden snails in a rich, spicy peppered sauce. A true delicacy!', 5500.00, '🐌', FALSE, TRUE, FALSE, 4.70, 142, 650),
    (3, 'Suya Platter', 'suya-platter', 'Authentic Northern-style suya with sliced onions, tomatoes, and special yaji spice.', 6000.00, '🥩', FALSE, TRUE, TRUE, 4.90, 312, 1500),
    (2, 'Egusi Soup', 'egusi-soup', 'Rich melon seed soup with assorted meats, stockfish, and leafy greens. Served with pounded yam.', 5000.00, '🍲', FALSE, FALSE, FALSE, 4.80, 198, 980),
    (4, 'Prawn Skewers', 'prawn-skewers', 'Jumbo prawns marinated in garlic butter and grilled on skewers. Served with lemon aioli.', 8000.00, '🍤', FALSE, FALSE, FALSE, 4.70, 156, 720),
    (1, 'Garden Salad Bowl', 'garden-salad-bowl', 'Fresh seasonal greens, cherry tomatoes, cucumber, avocado and house vinaigrette.', 3500.00, '🥗', TRUE, FALSE, FALSE, 4.50, 89, 410),
    (5, 'Puff Puff', 'puff-puff', 'Light and fluffy deep-fried dough balls dusted in powdered sugar. Crowd favourite!', 2000.00, '🍩', TRUE, FALSE, TRUE, 4.90, 421, 2100),
    (6, 'Chapman Cocktail', 'chapman-cocktail', 'Nigeria favourite non-alcoholic cocktail with Fanta, Sprite, Angostura bitters and cucumber.', 2500.00, '🥂', TRUE, FALSE, FALSE, 4.80, 267, 1300),
    (2, 'Catfish Pepper Soup', 'catfish-pepper-soup', 'Spicy catfish pepper soup with fresh utazi leaves and aromatic spices. Soul-warming!', 6500.00, '🍜', FALSE, TRUE, TRUE, 4.90, 178, 870);

-- ============================================================
-- PERFORMANCE: Connection pooling settings (PgBouncer)
-- ============================================================
-- These are PgBouncer config recommendations, not SQL commands.
-- Add to your pgbouncer.ini:
-- pool_mode = transaction
-- max_client_conn = 1000
-- default_pool_size = 25
-- reserve_pool_size = 10
-- reserve_pool_timeout = 5
-- max_db_connections = 100

-- ============================================================
-- USEFUL QUERIES FOR MONITORING
-- ============================================================
-- Rush hour order throughput:
-- SELECT date_trunc('minute', created_at) as minute, COUNT(*) as orders_per_minute
-- FROM orders_order WHERE created_at > NOW() - INTERVAL '1 hour'
-- GROUP BY 1 ORDER BY 1 DESC;

-- Revenue today:
-- SELECT SUM(total) FROM orders_order WHERE DATE(created_at) = CURRENT_DATE AND status != 'cancelled';

-- Top dishes today:
-- SELECT m.name, SUM(oi.quantity) as total_ordered
-- FROM orders_orderitem oi JOIN menu_menuitem m ON m.id = oi.menu_item_id
-- JOIN orders_order o ON o.id = oi.order_id
-- WHERE DATE(o.created_at) = CURRENT_DATE GROUP BY m.name ORDER BY total_ordered DESC LIMIT 10;

SELECT 'DE-Rego database setup complete! 🍽️' AS status;
