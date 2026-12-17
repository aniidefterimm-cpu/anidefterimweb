ALTER TABLE orders ADD COLUMN closed_at INTEGER;
ALTER TABLE orders ADD COLUMN archived_at INTEGER;
CREATE INDEX orders_archive_status ON orders(archived_at,status,closed_at);
-- Expiry is known for older attempts; historical cancellation time was not recorded.
UPDATE orders SET closed_at=CASE WHEN status='expired' THEN expires_at ELSE unixepoch() END WHERE status IN ('expired','cancelled');
CREATE TRIGGER record_order_closure AFTER UPDATE OF status ON orders
WHEN NEW.status IN ('expired','cancelled') AND OLD.status NOT IN ('expired','cancelled')
BEGIN UPDATE orders SET closed_at=unixepoch() WHERE id=NEW.id; END;
-- A delayed verified payment must never remain hidden in the archive.
CREATE TRIGGER reveal_order_payment AFTER UPDATE OF payment_state ON orders
WHEN NEW.archived_at IS NOT NULL AND NEW.payment_state IN ('paid','partially_refunded','refund_pending','refunded','review_required')
BEGIN UPDATE orders SET archived_at=NULL WHERE id=NEW.id; END;
