ALTER TABLE orders ADD COLUMN payment_state TEXT NOT NULL DEFAULT 'legacy';
ALTER TABLE orders ADD COLUMN stock_reserved INTEGER NOT NULL DEFAULT 1;
ALTER TABLE photos ADD COLUMN sha256 TEXT;
ALTER TABLE photos ADD COLUMN original_id TEXT REFERENCES photos(id);
ALTER TABLE photos ADD COLUMN crop_json TEXT;
CREATE TABLE shopier_payments (
 order_id TEXT PRIMARY KEY REFERENCES orders(id), reference TEXT NOT NULL UNIQUE,
 state TEXT NOT NULL, request_hash TEXT NOT NULL, provider_title TEXT NOT NULL,
 product_id TEXT UNIQUE, provider_order_id TEXT UNIQUE, checkout_url TEXT,
 review_required INTEGER NOT NULL DEFAULT 0, lease_token TEXT, lease_until INTEGER NOT NULL DEFAULT 0,
 last_error TEXT NOT NULL DEFAULT '', next_check_at INTEGER NOT NULL DEFAULT 0,
 cleanup_state TEXT NOT NULL DEFAULT 'pending', created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL, settled_at INTEGER
);
CREATE INDEX shopier_pending ON shopier_payments(state,next_check_at);
CREATE TABLE checkout_cart_snapshots (
 order_id TEXT NOT NULL REFERENCES orders(id), cart_item_id TEXT NOT NULL,
 quantity INTEGER NOT NULL, customization TEXT NOT NULL,
 PRIMARY KEY(order_id,cart_item_id)
);
CREATE TABLE shopier_webhooks (
 id TEXT PRIMARY KEY, event TEXT NOT NULL UNIQUE, provider_id TEXT UNIQUE,
 token_enc TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL
);
CREATE TABLE payment_events (
 id TEXT PRIMARY KEY, kind TEXT NOT NULL, provider_order_id TEXT NOT NULL,
 order_id TEXT REFERENCES orders(id), state TEXT NOT NULL DEFAULT 'pending',
 attempts INTEGER NOT NULL DEFAULT 0, next_at INTEGER NOT NULL DEFAULT 0,
 lease_token TEXT, lease_until INTEGER NOT NULL DEFAULT 0,
 last_error TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, processed_at INTEGER
);
CREATE INDEX payment_event_queue ON payment_events(state,next_at,lease_until);
CREATE TABLE payment_refunds (
 id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id),
 amount INTEGER NOT NULL CHECK(amount>0), state TEXT NOT NULL,
 provider_id TEXT UNIQUE, actor TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, last_error TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX one_active_refund ON payment_refunds(order_id) WHERE state IN ('pending','processing','unknown');
CREATE TRIGGER refund_budget BEFORE INSERT ON payment_refunds WHEN NEW.state='pending' AND NEW.provider_id IS NULL BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM shopier_payments WHERE order_id=NEW.order_id AND provider_order_id IS NOT NULL AND state IN ('paid','partially_refunded','review_required')) THEN RAISE(ABORT,'refund_unpaid') END;
 SELECT CASE WHEN NEW.amount+COALESCE((SELECT SUM(amount) FROM payment_refunds WHERE order_id=NEW.order_id AND state IN ('pending','processing','unknown','succeeded')),0)>(SELECT total FROM orders WHERE id=NEW.order_id) THEN RAISE(ABORT,'refund_amount') END;
END;
DROP TRIGGER restore_stock;
CREATE TRIGGER restore_stock AFTER UPDATE OF status ON orders
WHEN NEW.status IN ('cancelled','expired') AND OLD.status NOT IN ('cancelled','expired')
 AND OLD.stock_reserved=1 AND NEW.payment_state<>'refunded'
BEGIN
 UPDATE products SET stock=stock+COALESCE((SELECT SUM(quantity) FROM order_items WHERE order_id=NEW.id AND product_id=products.id),0)
 WHERE id IN (SELECT product_id FROM order_items WHERE order_id=NEW.id);
 UPDATE orders SET stock_reserved=0 WHERE id=NEW.id;
END;
