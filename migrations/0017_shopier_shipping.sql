ALTER TABLE orders ADD COLUMN shipping_code TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN shipping_company TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN tracking_url TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN shipping_source TEXT NOT NULL DEFAULT '';
CREATE TABLE shopier_shipping_sync (
 order_id TEXT PRIMARY KEY REFERENCES orders(id),
 next_at INTEGER NOT NULL DEFAULT 0,
 last_checked_at INTEGER,
 last_error TEXT NOT NULL DEFAULT ''
);
DROP TRIGGER queue_order_shipped;
CREATE TRIGGER queue_order_shipped AFTER UPDATE OF status ON orders
WHEN NEW.status='shipped' AND OLD.status<>'shipped' AND NEW.payment_state IN ('paid','partially_refunded','legacy') AND length(trim(NEW.tracking_number))>0
 AND COALESCE(json_extract(NEW.customer,'$.test_order'),0)=0 AND NEW.id NOT LIKE 'TEST-%'
BEGIN
 INSERT OR IGNORE INTO order_emails(id,order_id,kind,snapshot,created_at)
 VALUES(NEW.id||':shipped',NEW.id,'shipped',json_object('id',NEW.id,'customer',json(NEW.customer),'total',NEW.total,'shipping',NEW.shipping,'tracking',NEW.tracking_number,'shippingCompany',NEW.shipping_company,'trackingUrl',NEW.tracking_url,'items',json((SELECT COALESCE(json_group_array(json_object('title',title,'quantity',quantity,'unit_price',unit_price)), '[]') FROM order_items WHERE order_id=NEW.id))),unixepoch());
END;
