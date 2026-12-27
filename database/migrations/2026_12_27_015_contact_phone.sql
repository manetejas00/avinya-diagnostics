-- Owner-approved Avinya Diagnostics contact update.
-- Safe for repeated execution: preserves any nonblank, nonlegacy value that was
-- intentionally configured in Admin → Settings.
INSERT INTO laboratory_settings (setting_key, setting_value)
VALUES ('contact_phone', '7447441116')
ON DUPLICATE KEY UPDATE setting_value = CASE
  WHEN setting_value IS NULL OR TRIM(setting_value) = '' OR setting_value = '+91 88888 87536'
    THEN '7447441116'
  ELSE setting_value
END;

-- Keep the managed contact FAQ in sync without rewriting unrelated FAQ content.
UPDATE faqs
SET answer = REPLACE(answer, '+91 88888 87536', '7447441116')
WHERE question = 'How can I contact Avinya Diagnostics?'
  AND answer LIKE '%+91 88888 87536%';

INSERT IGNORE INTO schema_migrations (filename)
VALUES ('2026_12_27_015_contact_phone.sql');
