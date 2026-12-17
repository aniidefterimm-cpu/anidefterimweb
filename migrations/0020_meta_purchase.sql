CREATE TABLE meta_order_context (
 order_id TEXT PRIMARY KEY REFERENCES orders(id),
 user_id TEXT NOT NULL,
 user_data TEXT NOT NULL,
 consent_version TEXT NOT NULL,
 consent_at INTEGER NOT NULL,
 revoked INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE meta_purchase_events (
 event_id TEXT PRIMARY KEY,
 order_id TEXT NOT NULL UNIQUE REFERENCES orders(id),
 payload TEXT NOT NULL,
 state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','sent','failed','skipped')),
 attempts INTEGER NOT NULL DEFAULT 0,
 next_at INTEGER NOT NULL DEFAULT 0,
 lease_token TEXT NOT NULL DEFAULT '',
 lease_until INTEGER NOT NULL DEFAULT 0,
 last_error TEXT NOT NULL DEFAULT '',
 created_at INTEGER NOT NULL,
 sent_at INTEGER
);
CREATE INDEX meta_purchase_queue ON meta_purchase_events(state,next_at,lease_until);
-- Future, provider-verified payments only. No backfill of old purchases.
CREATE TRIGGER queue_meta_purchase AFTER UPDATE OF status,payment_state ON orders
WHEN NEW.status='paid' AND NEW.payment_state='paid'
 AND (OLD.status<>'paid' OR OLD.payment_state<>'paid')
 AND COALESCE(json_extract(NEW.customer,'$.test_order'),0)=0 AND NEW.id NOT LIKE 'TEST-%'
 AND EXISTS(SELECT 1 FROM meta_order_context c WHERE c.order_id=NEW.id AND c.revoked=0)
 AND EXISTS(SELECT 1 FROM shopier_payments p WHERE p.order_id=NEW.id AND p.state='paid' AND p.provider_order_id=NEW.provider_order_id AND p.settled_at IS NOT NULL)
BEGIN
 INSERT OR IGNORE INTO meta_purchase_events(event_id,order_id,payload,created_at)
 SELECT 'purchase:'||NEW.id,NEW.id,json_object(
  'event_name','Purchase','event_id','purchase:'||NEW.id,
  'event_time',p.settled_at,'action_source','website',
  'event_source_url','https://aniidefterim.com/sepet',
  'user_data',json(c.user_data),
  'custom_data',json_object('currency','TRY','value',NEW.total/100.0,'order_id',NEW.id,'content_type','product',
   'contents',json((SELECT COALESCE(json_group_array(json_object('id',product_id,'quantity',quantity,'item_price',unit_price/100.0)),'[]') FROM order_items WHERE order_id=NEW.id)))) ,unixepoch()
 FROM meta_order_context c JOIN shopier_payments p ON p.order_id=c.order_id WHERE c.order_id=NEW.id AND c.revoked=0;
END;
