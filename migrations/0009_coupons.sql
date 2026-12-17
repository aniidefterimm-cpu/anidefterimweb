CREATE TABLE IF NOT EXISTS coupons (
 code TEXT PRIMARY KEY COLLATE NOCASE,
 name TEXT NOT NULL DEFAULT '',
 kind TEXT NOT NULL CHECK(kind IN ('percent','fixed','shipping')),
 amount INTEGER NOT NULL CHECK(amount>=0),
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
 min_subtotal INTEGER NOT NULL DEFAULT 0 CHECK(min_subtotal>=0),
 min_quantity INTEGER NOT NULL DEFAULT 0 CHECK(min_quantity>=0),
 max_discount INTEGER,
 scope TEXT NOT NULL DEFAULT 'all' CHECK(scope IN ('all','products','categories')),
 scope_values TEXT NOT NULL DEFAULT '[]',
 audience TEXT NOT NULL DEFAULT 'all' CHECK(audience IN ('all','first_order','returning','logged_in')),
 max_uses INTEGER,
 user_limit INTEGER,
 starts_at INTEGER,
 ends_at INTEGER,
 revision INTEGER NOT NULL DEFAULT 1,
 deleted_at INTEGER,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
INSERT OR IGNORE INTO coupons(code,name,kind,amount,audience,user_limit,created_at,updated_at)
VALUES('ANILAR15','İlk sipariş indirimi','percent',1500,'first_order',1,unixepoch(),unixepoch()),
('HOSGELDIN50','Bülten hoş geldin indirimi','fixed',5000,'first_order',1,unixepoch(),unixepoch());
DROP INDEX IF EXISTS first_coupon_order;
CREATE INDEX IF NOT EXISTS orders_coupon_usage ON orders(coupon,user_id,status);
CREATE TABLE IF NOT EXISTS coupon_claims (
 order_id TEXT PRIMARY KEY REFERENCES orders(id),
 code TEXT NOT NULL REFERENCES coupons(code),
 revision INTEGER NOT NULL
);
CREATE TRIGGER IF NOT EXISTS reserve_coupon BEFORE INSERT ON coupon_claims BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM orders WHERE id=NEW.order_id AND coupon=NEW.code)
  THEN RAISE(ABORT,'coupon_mismatch') END;
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM coupons c JOIN orders o ON o.id=NEW.order_id WHERE c.code=NEW.code AND c.revision=NEW.revision AND c.active=1 AND c.deleted_at IS NULL AND (c.starts_at IS NULL OR c.starts_at<=o.created_at) AND (c.ends_at IS NULL OR c.ends_at>o.created_at))
  THEN RAISE(ABORT,'coupon_changed') END;
 SELECT CASE WHEN (SELECT max_uses FROM coupons WHERE code=NEW.code) IS NOT NULL AND
  (SELECT COUNT(*) FROM orders WHERE coupon=NEW.code AND status NOT IN ('cancelled','expired'))>(SELECT max_uses FROM coupons WHERE code=NEW.code)
  THEN RAISE(ABORT,'coupon_limit') END;
 SELECT CASE WHEN (SELECT user_limit FROM coupons WHERE code=NEW.code) IS NOT NULL AND
  (SELECT COUNT(*) FROM orders WHERE coupon=NEW.code AND user_id=(SELECT user_id FROM orders WHERE id=NEW.order_id) AND status NOT IN ('cancelled','expired'))>(SELECT user_limit FROM coupons WHERE code=NEW.code)
  THEN RAISE(ABORT,'coupon_user_limit') END;
 SELECT CASE WHEN (SELECT user_id FROM orders WHERE id=NEW.order_id) IS NULL AND
  EXISTS(SELECT 1 FROM coupons WHERE code=NEW.code AND (audience<>'all' OR user_limit IS NOT NULL)) THEN RAISE(ABORT,'coupon_login') END;
 SELECT CASE WHEN (SELECT audience FROM coupons WHERE code=NEW.code)='first_order' AND EXISTS
  (SELECT 1 FROM orders WHERE id<>NEW.order_id AND user_id=(SELECT user_id FROM orders WHERE id=NEW.order_id) AND status NOT IN ('cancelled','expired'))
  THEN RAISE(ABORT,'coupon_first_order') END;
 SELECT CASE WHEN (SELECT audience FROM coupons WHERE code=NEW.code)='returning' AND NOT EXISTS
  (SELECT 1 FROM orders WHERE id<>NEW.order_id AND user_id=(SELECT user_id FROM orders WHERE id=NEW.order_id) AND status IN ('paid','printing','packing','shipped','delivered'))
  THEN RAISE(ABORT,'coupon_returning') END;
END;
