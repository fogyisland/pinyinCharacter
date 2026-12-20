-- Migration: __NAME__
-- Generated from scripts/templates/migration.sql.tpl by:
--   npm run scaffold:migration -- __NAME__
--
-- RULES (tests/unit/migrations-idempotent.test.ts enforces them):
--   1. CREATE TABLE IF NOT EXISTS for new tables.
--   2. ADD COLUMN / ADD KEY must be guarded by information_schema checks
--      using the PREPARE/EXECUTE/DEALLOCATE pattern below, so re-running
--      migrations after copying an Up/ bundle is always a no-op.
--   3. MODIFY COLUMN is naturally idempotent and needs no guard.
--   4. Never DROP a column or table without a documented data migration.
--   5. After adding columns/tables, update scripts/init-db.ts (base DDL)
--      only for a fresh install; migrations exist to upgrade older DBs.
--
-- After copying this file, run:
--   npm run db:migrate
--   npm run check:env

CREATE TABLE IF NOT EXISTS example_new_table (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(128) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_example_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'example_new_table'
    AND column_name = 'example_column'
);
SET @ddl := IF(@col_exists = 0,
  'ALTER TABLE example_new_table ADD COLUMN example_column VARCHAR(64) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
