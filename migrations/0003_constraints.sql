CREATE UNIQUE INDEX first_coupon_order ON orders(user_id) WHERE coupon<>'' AND status NOT IN ('cancelled','expired');
CREATE INDEX orders_owner ON orders(user_id,created_at);
CREATE INDEX cart_owner ON cart_items(cart_id);
CREATE INDEX photos_owner ON photos(owner_id);
