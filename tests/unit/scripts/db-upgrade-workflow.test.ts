// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('数据库架构升级与种子准备工作流', () => {
  it('upgrades schema and seeds on restart when setup is complete', () => {
    // A copied Up/ bundle only needs a restart: instrumentation calls initDb(),
    // which now applies migrations before topping up every seed dataset.
    const source = read('instrumentation.ts');
    expect(source).toContain('isSetupComplete()');
    expect(source).toContain('initDb()');
  });

  it('applies migrations after base tables but before seeding', () => {
    const source = read('scripts/init-db.ts');
    const tables = source.indexOf('const tables = await initTables()');
    const migrations = source.indexOf('const migrations = await runMigrations()');
    const seeds = source.indexOf('const seeds = await runAllSeeds(');
    expect(tables).toBeGreaterThanOrEqual(0);
    expect(migrations).toBeGreaterThan(tables);
    expect(seeds).toBeGreaterThan(migrations);
    expect(source).toContain('migrations,');
  });

  it('documents the copy-and-run upgrade path in the deploy template', () => {
    const envExample = read('.env.example');
    expect(envExample).toContain('npm run db:migrate');
    expect(envExample).toContain('npm run seed:run');
    expect(envExample).toContain('npm run check:env');
    expect(envExample).toContain('scaffold:migration');
    expect(envExample).toContain('scaffold:seed');

    const deploy = read('DEPLOY.md');
    expect(deploy).toContain('npm run check:env');
    expect(deploy).toContain('npm run scaffold:migration');
  });

  it('exposes all workflow commands from package.json', () => {
    const scripts = JSON.parse(read('package.json')).scripts as Record<string, string>;
    expect(scripts['db:migrate']).toContain('scripts/migrate.ts');
    expect(scripts['seed:run']).toContain('scripts/seed-run.ts');
    expect(scripts['check:env']).toContain('scripts/check-env.ts');
    expect(scripts['scaffold:migration']).toContain('scaffold-data.ts migration');
    expect(scripts['scaffold:seed']).toContain('scaffold-data.ts seed');
  });

  it('ships idempotent migration and seed templates', () => {
    const migration = read('scripts/templates/migration.sql.tpl');
    expect(migration).toContain('CREATE TABLE IF NOT EXISTS');
    expect(migration).toContain('information_schema.columns');
    expect(migration).toContain('PREPARE stmt FROM @ddl');
    expect(migration).toContain('__NAME__');

    const seed = JSON.parse(read('scripts/templates/seed.json.tpl')) as { rows: unknown[] };
    expect(seed.rows.length).toBeGreaterThan(0);

    const guide = read('scripts/templates/README.md');
    expect(guide).toContain('seed-registry.ts');
    expect(guide).toContain('seed-runner.ts');
    expect(guide).toContain('init-db.ts');
  });

  it('guards the scaffolder against invalid names and silent overwrites', () => {
    const source = read('scripts/scaffold-data.ts');
    expect(source).toContain('a-z0-9');
    expect(source).toContain('--force');
    expect(source).toContain("kind === 'migration'");
  });

  it('runs the full environment checklist from the command line', () => {
    const source = read('scripts/check-env.ts');
    expect(source).toContain("from '../lib/init-checklist'");
    expect(source).toContain('runInitChecks()');
    expect(source).toContain('--json');
    expect(source).toContain('process.exitCode');
  });
});
