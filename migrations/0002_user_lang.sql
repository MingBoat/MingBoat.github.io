-- Add registrant UI language preference for localized approval emails ('zh' or 'en')
ALTER TABLE users ADD COLUMN preferred_lang TEXT NOT NULL DEFAULT 'zh';
