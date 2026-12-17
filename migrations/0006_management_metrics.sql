CREATE TABLE IF NOT EXISTS telemetry_daily (
 day TEXT NOT NULL, route TEXT NOT NULL, requests INTEGER NOT NULL DEFAULT 0,
 errors INTEGER NOT NULL DEFAULT 0, client_errors INTEGER NOT NULL DEFAULT 0,
 duration_ms INTEGER NOT NULL DEFAULT 0, max_ms INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(day,route)
);
CREATE TABLE IF NOT EXISTS order_notes (
 id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), actor TEXT NOT NULL,
 body TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS order_notes_order ON order_notes(order_id,created_at);
CREATE INDEX IF NOT EXISTS orders_created_status ON orders(created_at,status);
CREATE INDEX IF NOT EXISTS orders_user_created ON orders(user_id,created_at);
CREATE INDEX IF NOT EXISTS audit_created ON audit_log(created_at);
