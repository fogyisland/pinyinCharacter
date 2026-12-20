/**
 * Copy-ready scaffolding for schema migrations and seed datasets.
 *
 *   npm run scaffold:migration -- add-example-column
 *   npm run scaffold:seed -- example
 *
 * The generated files follow the repository's idempotence conventions, so a
 * later `Up/` copy plus `npm run db:migrate` / `npm run seed:run` upgrades the
 * server without hand-editing SQL guards.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Kind = 'migration' | 'seed';

const NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function parseArgs(argv: string[]): { kind: Kind; name: string; force: boolean } {
  const kind = argv[0];
  if (kind !== 'migration' && kind !== 'seed') {
    throw new Error('用法: scaffold-data.ts <migration|seed> <name> [--force]');
  }
  const name = argv[1];
  if (!name || !NAME_PATTERN.test(name)) {
    throw new Error('名称须为小写字母/数字组成的 kebab-case，例如 add-example-column');
  }
  return { kind, name, force: argv.includes('--force') };
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function main(): void {
  const { kind, name, force } = parseArgs(process.argv.slice(2));
  const templateDir = join(process.cwd(), 'scripts', 'templates');
  const target =
    kind === 'migration'
      ? join(process.cwd(), 'scripts', 'migrations', `${today()}-${name}.sql`)
      : join(process.cwd(), 'data', 'seeds', `${name}.json`);

  if (existsSync(target) && !force) {
    throw new Error(`目标已存在（用 --force 覆盖）: ${target}`);
  }
  mkdirSync(join(target, '..'), { recursive: true });

  if (kind === 'migration') {
    const template = readFileSync(join(templateDir, 'migration.sql.tpl'), 'utf8');
    writeFileSync(target, template.replaceAll('__NAME__', name), 'utf8');
    console.log(`已创建迁移: ${target}`);
    console.log('下一步: 改 SQL → npm run db:migrate → npm run check:env');
    return;
  }

  copyFileSync(join(templateDir, 'seed.json.tpl'), target);
  console.log(`已创建种子: ${target}`);
  console.log('下一步: 填数据 → 按 scripts/templates/README.md 在 seed-registry / seed-runner / init-db 三处登记');
  console.log('然后: npm run seed:run -- --only=' + name + ' → npm run check:env');
}

try {
  main();
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
