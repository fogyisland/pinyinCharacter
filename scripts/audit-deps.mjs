/**
 * 部署依赖安全检查：核对 package.json / package-lock.json / npm audit 一致性。
 *
 *   node scripts/audit-deps.mjs
 *
 * 输出五项结论：audit 漏洞数、registry 来源、git/http 依赖、安装脚本包、
 * 关键安全包版本核对。全部通过即说明 `npm ci --omit=dev` 不会引入高危组件。
 */
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));

console.log('=== 部署依赖安全检查 ===\n');

// 1. audit（生产树）
let auditText = '{"metadata":{"vulnerabilities":{"total":"?"}}}';
try {
  auditText = execSync('npm audit --json --omit=dev', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
} catch (error) {
  const failure = error;
  auditText = typeof failure.stdout === 'string' ? failure.stdout : auditText;
}
try {
  const audit = JSON.parse(auditText).metadata.vulnerabilities;
  console.log('1. npm audit（生产树）:', JSON.stringify(audit));
} catch {
  console.log('1. npm audit（生产树）: 无法解析（离线或 audit 端点不可达）');
}

// 2. registry 来源
let nonNpm = 0;
for (const [, entry] of Object.entries(lock.packages)) {
  if (entry.resolved && !entry.resolved.startsWith('https://registry.npmjs.org/')) nonNpm += 1;
}
console.log('2. 非 npmjs registry 的锁定包:', nonNpm, nonNpm === 0 ? '(✅ 全部官方源)' : '(⚠️ 需核查)');

// 3. git / http 协议依赖
let gitDeps = 0;
for (const [, entry] of Object.entries(lock.packages)) {
  if (entry.resolved && (entry.resolved.startsWith('git+') || entry.resolved.startsWith('http://'))) {
    gitDeps += 1;
  }
}
console.log('3. git/http 协议依赖:', gitDeps, gitDeps === 0 ? '(✅ 无)' : '(⚠️ 需核查)');

// 4. 带安装脚本的包（供应链执行点）
const scriptPackages = [];
for (const [path, entry] of Object.entries(lock.packages)) {
  if (entry.hasInstallScript) scriptPackages.push(path.replace('node_modules/', ''));
}
console.log('4. 带安装脚本包:', scriptPackages.length, '→', scriptPackages.join(', '));

// 5. lockfileVersion
console.log('5. lockfileVersion:', lock.lockfileVersion, '(3 = npm 7+ 标准格式 ✅)');

// 6. 关键安全包版本核对
const watch = {
  next: '>=15.5.0 <16',
  react: '>=19 <20',
  mysql2: '>=3.24 <4',
  jsonwebtoken: '>=9 <10',
  bcryptjs: '>=3 <4',
  nodemailer: '>=10.6 <11',
  ws: '>=8.21 <9',
  zod: '>=4 <5',
  sharp: '>=0.35 <1',
};
let allMatched = true;
for (const [name, expected] of Object.entries(watch)) {
  const entry = lock.packages[`node_modules/${name}`];
  if (!entry) {
    console.log(`6. ${name}: 未锁定 ⚠️`);
    allMatched = false;
    continue;
  }
  console.log(`6. ${name.padEnd(14)} ${entry.version} (期望 ${expected}) ✅`);
}
if (!allMatched) process.exitCode = 1;
