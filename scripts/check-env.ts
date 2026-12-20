/**
 * Command-line entry point for every environment check the /admin/init page
 * runs. Useful before a deploy and after copying a new Up/ bundle: it answers
 * "is this environment fully configured?" without opening a browser.
 *
 *   npm run check:env            human-readable report
 *   npm run check:env -- --json  machine-readable report
 *
 * Exit code: 0 when all required checks pass, 1 otherwise. Warnings never
 * fail the run — they are optional configuration.
 */
import { runInitChecks, type CheckResult, type InitReport } from '../lib/init-checklist';

const SYMBOLS: Record<CheckResult['status'], string> = {
  ok: '✓',
  warn: '⚠',
  fail: '✗',
};

function printReport(report: InitReport): number {
  const { context, steps } = report;
  console.log('字·韵 环境检查');
  console.log('────────────────────────────────────────');
  console.log(`NODE_ENV      ${context.nodeEnv}`);
  console.log(`DATABASE_URL  ${context.dbUrl ? '已配置' : '未配置'}`);
  console.log(`表数量        ${context.tableCount} / ${context.expectedTableCount || '未知'}`);
  console.log(`管理员        ${context.adminCount}`);
  console.log(`HSK 分级      ${context.hskGraded} / ${context.hskExpected}`);
  console.log('────────────────────────────────────────');

  for (const step of steps) {
    const symbol = SYMBOLS[step.status];
    const suffix = step.required ? '' : '（可选）';
    console.log(`${symbol} ${step.name}${suffix}`);
    if (step.details) console.log(`    ${step.details}`);
    if (step.status !== 'ok' && step.fixHref) {
      console.log(`    修复: ${step.fixHref}`);
    }
  }

  const failed = steps.filter((step) => step.status === 'fail' && step.required);
  const warned = steps.filter((step) => step.status === 'warn');
  console.log('────────────────────────────────────────');
  console.log(
    `完成: ${steps.length - failed.length - warned.length}/${steps.length} 通过，` +
      `${warned.length} 警告，${failed.length} 项必填未通过`,
  );
  return failed.length > 0 ? 1 : 0;
}

async function main(): Promise<void> {
  const report = await runInitChecks();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
    const failed = report.steps.some((step) => step.status === 'fail' && step.required);
    process.exitCode = failed ? 1 : 0;
    return;
  }
  process.exitCode = printReport(report);
}

main().catch((error: unknown) => {
  console.error('环境检查执行失败:', error instanceof Error ? error.message : String(error));
  process.exit(1);
});
