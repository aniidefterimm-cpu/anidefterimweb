CREATE TABLE checkout_legal (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id),
 cart_id TEXT NOT NULL REFERENCES carts(id),
 version TEXT NOT NULL,
 content_hash TEXT NOT NULL,
 snapshot TEXT NOT NULL,
 documents TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 accepted_at INTEGER,
 order_id TEXT UNIQUE REFERENCES orders(id)
);
CREATE INDEX checkout_legal_owner ON checkout_legal(user_id,created_at);
CREATE TRIGGER checkout_legal_immutable BEFORE UPDATE ON checkout_legal
WHEN NEW.id IS NOT OLD.id OR NEW.user_id IS NOT OLD.user_id OR NEW.cart_id IS NOT OLD.cart_id
 OR NEW.version IS NOT OLD.version OR NEW.content_hash IS NOT OLD.content_hash
 OR NEW.snapshot IS NOT OLD.snapshot OR NEW.documents IS NOT OLD.documents
 OR NEW.created_at IS NOT OLD.created_at OR NEW.expires_at IS NOT OLD.expires_at
 OR (OLD.accepted_at IS NOT NULL AND NEW.accepted_at IS NOT OLD.accepted_at)
 OR (OLD.order_id IS NOT NULL AND NEW.order_id IS NOT OLD.order_id)
BEGIN SELECT RAISE(ABORT,'legal_record_immutable'); END;
