CREATE TABLE IF NOT EXISTS mail_club_waitlist (
 email TEXT PRIMARY KEY,
 created_at INTEGER NOT NULL,
 consent_version TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_mail_club_waitlist_created ON mail_club_waitlist(created_at DESC);
