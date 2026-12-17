CREATE TABLE categories(id TEXT PRIMARY KEY,name TEXT NOT NULL UNIQUE,original_name TEXT NOT NULL UNIQUE,position INTEGER NOT NULL,revision INTEGER NOT NULL DEFAULT 1,deleted_at INTEGER,redirect_to TEXT REFERENCES categories(id));
INSERT INTO categories(id,name,original_name,position) SELECT 'c_'||lower(hex(randomblob(8))),category,category,row_number() OVER(ORDER BY min(rowid))-1 FROM products GROUP BY category;
ALTER TABLE products ADD COLUMN category_id TEXT REFERENCES categories(id);
ALTER TABLE products ADD COLUMN product_type TEXT;
UPDATE products SET category_id=(SELECT id FROM categories WHERE name=products.category),product_type=CASE category WHEN 'Anı Defteri' THEN 'book' WHEN 'Fotoğraf Baskısı' THEN 'photo' WHEN 'Mektup Atölyesi' THEN 'letter' ELSE 'general' END;
ALTER TABLE coupons ADD COLUMN requires_newsletter INTEGER NOT NULL DEFAULT 0 CHECK(requires_newsletter IN (0,1));
UPDATE coupons SET requires_newsletter=1,revision=revision+1 WHERE code='HOSGELDIN50';
CREATE TRIGGER reserve_newsletter_coupon BEFORE INSERT ON coupon_claims WHEN (SELECT requires_newsletter FROM coupons WHERE code=NEW.code)=1 BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM orders o JOIN users u ON u.id=o.user_id JOIN newsletter n ON n.email=u.email COLLATE NOCASE WHERE o.id=NEW.order_id) THEN RAISE(ABORT,'coupon_newsletter') END;
END;

CREATE TABLE category_change_guards(id TEXT NOT NULL,revision INTEGER NOT NULL);
CREATE TRIGGER check_category_revision BEFORE INSERT ON category_change_guards BEGIN SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM categories WHERE id=NEW.id AND revision=NEW.revision) THEN RAISE(ABORT,'category_changed') END; END;
CREATE TRIGGER clear_category_guard AFTER INSERT ON category_change_guards BEGIN DELETE FROM category_change_guards WHERE rowid=NEW.rowid; END;

CREATE TABLE client_error_daily(day TEXT NOT NULL,route TEXT NOT NULL,kind TEXT NOT NULL,count INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(day,route,kind));

CREATE TABLE category_aliases(alias TEXT PRIMARY KEY COLLATE NOCASE,category_id TEXT NOT NULL REFERENCES categories(id));
INSERT INTO category_aliases SELECT name,id FROM categories;
CREATE TRIGGER category_alias_created AFTER INSERT ON categories BEGIN INSERT INTO category_aliases(alias,category_id) VALUES(NEW.name,NEW.id); END;
CREATE TRIGGER category_alias_renamed AFTER UPDATE OF name ON categories WHEN OLD.name<>NEW.name BEGIN INSERT OR IGNORE INTO category_aliases(alias,category_id) VALUES(OLD.name,NEW.id); INSERT OR IGNORE INTO category_aliases(alias,category_id) VALUES(NEW.name,NEW.id); END;
