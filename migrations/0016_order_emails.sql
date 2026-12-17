CREATE TABLE order_emails (
 id TEXT PRIMARY KEY,
 order_id TEXT NOT NULL REFERENCES orders(id),
 kind TEXT NOT NULL CHECK(kind IN ('received','shipped')),
 snapshot TEXT NOT NULL,
 state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','sent','failed','review','skipped')),
 attempts INTEGER NOT NULL DEFAULT 0,
 next_at INTEGER NOT NULL DEFAULT 0,
 lease_token TEXT NOT NULL DEFAULT '',
 lease_until INTEGER NOT NULL DEFAULT 0,
 first_attempt_at INTEGER,
 request_json TEXT,
 provider_id TEXT,
 last_error TEXT NOT NULL DEFAULT '',
 created_at INTEGER NOT NULL,
 sent_at INTEGER,
 UNIQUE(order_id,kind)
);
CREATE INDEX order_emails_queue ON order_emails(state,next_at,lease_until);
-- Only future transitions enqueue mail. Existing orders are never backfilled.
CREATE TRIGGER queue_order_received AFTER UPDATE OF status,payment_state ON orders
WHEN NEW.status='paid' AND NEW.payment_state='paid' AND (OLD.status<>'paid' OR OLD.payment_state<>'paid')
 AND COALESCE(json_extract(NEW.customer,'$.test_order'),0)=0 AND NEW.id NOT LIKE 'TEST-%'
BEGIN
 INSERT OR IGNORE INTO order_emails(id,order_id,kind,snapshot,created_at)
 VALUES(NEW.id||':received',NEW.id,'received',json_object('id',NEW.id,'customer',json(NEW.customer),'total',NEW.total,'shipping',NEW.shipping,'tracking',NEW.tracking_number,'items',json((SELECT COALESCE(json_group_array(json_object('title',title,'quantity',quantity,'unit_price',unit_price)), '[]') FROM order_items WHERE order_id=NEW.id))),unixepoch());
END;
CREATE TRIGGER queue_order_shipped AFTER UPDATE OF status ON orders
WHEN NEW.status='shipped' AND OLD.status<>'shipped' AND NEW.payment_state IN ('paid','partially_refunded','legacy') AND length(trim(NEW.tracking_number))>0
 AND COALESCE(json_extract(NEW.customer,'$.test_order'),0)=0 AND NEW.id NOT LIKE 'TEST-%'
BEGIN
 INSERT OR IGNORE INTO order_emails(id,order_id,kind,snapshot,created_at)
 VALUES(NEW.id||':shipped',NEW.id,'shipped',json_object('id',NEW.id,'customer',json(NEW.customer),'total',NEW.total,'shipping',NEW.shipping,'tracking',NEW.tracking_number,'items',json((SELECT COALESCE(json_group_array(json_object('title',title,'quantity',quantity,'unit_price',unit_price)), '[]') FROM order_items WHERE order_id=NEW.id))),unixepoch());
END;
