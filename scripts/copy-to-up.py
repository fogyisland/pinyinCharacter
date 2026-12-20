import os
import shutil
import sys
import gzip
import subprocess

SRC = '.'
# The destination can be redirected with the PIYIN_UP_DEST environment
# variable. The default is unchanged. The reason it exists: the script
# deletes its destination directory before copying, so a rebuild that goes
# wrong destroys the previous bundle. Building into a staging directory
# first and swapping it in after the audit passes keeps the last good
# bundle intact until the new one is known to be sound.
DST = os.environ.get('PIYIN_UP_DEST') or './Up'


# ---------------------------------------------------------------------------
# QUALITY GATE — run BEFORE anything is copied.
#
# The deploy bundle is what the server runs, and the server never re-verifies
# (lint / type checks are skipped in its `next build`). The quality gate
# therefore lives here, at packaging time: lint + type check + unit tests
# must all pass, or no bundle is produced. Skipping is possible only via
# SKIP_QUALITY_GATE=1, which exists solely for emergencies (e.g. repacking
# a historical commit to reproduce a customer bug); the printed banner makes
# such bundles unmistakable.
# ---------------------------------------------------------------------------
def run_quality_gate():
    if os.environ.get('SKIP_QUALITY_GATE') == '1':
        print('*** QUALITY GATE SKIPPED (SKIP_QUALITY_GATE=1) — this bundle is NOT verified ***',
              file=sys.stderr)
        return True
    # npm on Windows is npm.cmd; shell=True resolves it without a shim.
    steps = [
        ('ESLint', 'npm run lint'),
        ('Type check', 'npx tsc -p tsconfig.build.json --noEmit'),
        # Unit tests only. The full `npm test` also runs integration tests
        # that need a live local MySQL with the right credentials; a dev
        # machine whose DB password has drifted must not be unable to
        # package at all. Unit tests cover all pure logic; integration
        # suites run explicitly (npm test) when DB-affecting code changes.
        ('Unit tests', 'npx vitest run tests/unit'),
    ]
    for label, cmd in steps:
        print(f'[quality-gate] {label}: {cmd}')
        result = subprocess.run(cmd, shell=True)
        if result.returncode != 0:
            print(f'\n[quality-gate] FAILED at "{label}" (exit {result.returncode}).',
                  file=sys.stderr)
            print('[quality-gate] No bundle written. Fix the issue, then re-run copy-to-up.py.',
                  file=sys.stderr)
            return False
        print(f'[quality-gate] {label} passed.')
    return True


if not run_quality_gate():
    sys.exit(1)

# rmtree(Up/) at start — re-runs are hermetic. (If Up/ doesn't exist yet,
# shutil.rmtree(..., ignore_errors=True) is a no-op.)
if os.path.exists(DST):
    shutil.rmtree(DST, ignore_errors=True)
os.makedirs(DST, exist_ok=True)

# Excludes — never copy these to the deploy bundle.
#
# These are matched as PATHS relative to the repository root, NOT as bare
# directory names. Matching by name was a real bug: the rule `coverage`
# excluded EVERY directory called `coverage` at ANY depth, and
# `app/api/admin/chars/coverage/route.ts` is a production API route — the
# admin's per-character coverage statistics — that silently never shipped.
# A name-based rule cannot tell "the root-level test output folder" from
# "a source directory that happens to be called coverage".
#
# So: every entry below is matched against the path relative to the root,
# and a directory is excluded when its own relative path matches (or is
# inside one of them). A nested `app/foo/coverage/` is therefore NOT
# excluded, while the root-level `coverage/` still is.
EXCLUDE_DIRS = {
    'node_modules',
    '.next',
    '.git',
    '.claude',
    '.superpowers',
    'docs',              # Dev plans/specs — not needed in prod
    'backups',
    'data/runtime',
    'Up',                # Don't recurse into the output dir
    # public/strokes/ is TRACKED in git (as of 2026-07-09) — included in Up/
    # bundle so prod deploys skip the 10-min `npm run strokes:build` step.
    'playwright-report',
    'test-results',
    'coverage',          # Test-coverage OUTPUT — but only at the root
    'tests',             # Unit/integration tests — never ship
    '__tests__',         # Co-located test dirs — never ship
    '__mocks__',         # Jest-style mocks — never ship
    '.turbo',
    '.vscode',
    '.idea',
    '.tmp',              # Throwaway scratch (font screenshots, dev logs)
    '.worktrees',        # Other branches' worktrees — never ship. They hold a
                         # full source/data/asset snapshot and once added 167 MB
                         # of dead weight (plus stale .tmp backups) to Up/.
    'assets/ai-images',  # Raw AI artwork used only to generate public/images/*.webp.
                         # No runtime code reads it; shipping it added 787 MB.
}

# Directory names that are excluded at ANY depth, because they are
# tool-output folders wherever they appear and never source.
EXCLUDE_DIR_NAMES_ANYWHERE = {
    'node_modules',
    '.next',
    '.git',
}

# Path-relative excludes (matched against relative path from SRC).
# Use this for nested paths that need a deeper match.
# Use forward slashes — normalized to OS separator inside should_exclude_path.
EXCLUDE_PATHS = {
    'scripts/fonts/staging',  # Font download staging dir (not needed in prod)
    'assets/fonts',           # Full brush TTFs — subsetting source only (the browser gets the WOFF2 subsets)
}

# Exclude files by basename (matched anywhere)
EXCLUDE_FILES = {
    '.env',              # Local secrets — never upload
    '.env.local',        # Local secrets
    '.env.*.local',      # Local secrets (matched by glob below)
    '*.tsbuildinfo',
    'Thumbs.db',
    '.DS_Store',
    'vitest.config.ts',  # Test runner config — never ship to prod
    'Up.rar',            # Self-archive — never recurse back into Up/
    # Tests — both co-located (next to source) and standalone files. Never ship to prod.
    '*.test.ts',
    '*.test.tsx',
    '*.spec.ts',
    '*.spec.tsx',
    '__snapshots__',     # Vitest/Jest snapshot dirs (when matched as basename — rare)
}

# Explicit files to always include at root (overrides EXCLUDE_FILES if matched)
ALWAYS_INCLUDE_ROOT = {'.env.example'}  # Server template — safe to upload

def should_exclude_dir(name, rel_path=None):
    """Decide whether a directory is excluded from the bundle.

    `rel_path` is the directory's path relative to the repository root.
    The rules are PATH-based: a root-level `coverage/` is excluded, but
    `app/api/admin/chars/coverage/` is NOT — it holds a production API
    route, and excluding it by name is how that route silently stopped
    shipping.
    """
    if name in EXCLUDE_DIR_NAMES_ANYWHERE:
        return True
    if not rel_path:
        return False
    rel_norm = rel_path.replace(os.sep, '/')
    for ex in EXCLUDE_DIRS:
        ex_norm = ex.replace(os.sep, '/')
        if rel_norm == ex_norm or rel_norm.startswith(ex_norm + '/'):
            return True
    return False

def should_exclude_path(rel):
    """Match a relative path against EXCLUDE_PATHS (exact or subpath).
    Normalizes both sides to forward slashes for cross-platform safety."""
    rel_norm = rel.replace(os.sep, '/')
    for ex in EXCLUDE_PATHS:
        ex_norm = ex.replace(os.sep, '/')
        if rel_norm == ex_norm or rel_norm.startswith(ex_norm + '/'):
            return True
    return False

# Specific files to always exclude by full relative path
EXCLUDE_FILE_PATHS = {
    # data/strokes-manifest.json is TRACKED in git (as of 2026-07-09) —
    # included in Up/ bundle so prod deploys skip `npm run strokes:build`.
    'data/poems/yuefu.json',                      # Collection files (regenerable)
    'data/poems/shijiu.json',
    'data/poems/cifu.json',
    'data/poems/caocao.json',
    'data/poems/nalan.json',
}

def should_exclude_file(name, rel_path=None):
    if name in ALWAYS_INCLUDE_ROOT:
        return False
    if name in EXCLUDE_FILES:
        return True
    if rel_path and rel_path.replace(os.sep, '/') in EXCLUDE_FILE_PATHS:
        return True
    # glob-like patterns
    if name.startswith('.env.') and name.endswith('.local'):
        return True
    if name.endswith('.tsbuildinfo'):
        return True
    if name.endswith('.log'):
        return True
    if name in ('Thumbs.db', '.DS_Store'):
        return True
    # Co-located test files (matched by suffix anywhere)
    if name.endswith('.test.ts') or name.endswith('.test.tsx'):
        return True
    if name.endswith('.spec.ts') or name.endswith('.spec.tsx'):
        return True
    return False

# Source repo ships plain .json. The Up/ deploy bundle ships .json.gz for these
# huge text datasets so the bundle shrinks ~180 MB without runtime cost
# (lib/json-fs.ts reads .json first, falls back to .json.gz via gunzipSync).
# Only .json under data/classics/ and data/content/ qualify — manifests,
# strokes, poems collections etc. stay plain.
GZIP_DIRS = {'data/classics', 'data/content'}

def should_gzip(rel_file):
    rel_norm = rel_file.replace(os.sep, '/')
    if not rel_norm.endswith('.json'):
        return False
    for d in GZIP_DIRS:
        if rel_norm == d or rel_norm.startswith(d + '/'):
            return True
    return False

count = 0
bytes_total = 0
gzipped_count = 0
gzipped_bytes_in = 0
gzipped_bytes_out = 0
for root, dirs, files in os.walk(SRC):
    # Filter dirs in-place so os.walk skips them
    rel_root = os.path.relpath(root, SRC)
    dirs[:] = [
        d for d in dirs
        if not should_exclude_dir(d, d if rel_root == '.' else os.path.join(rel_root, d))
        and not should_exclude_path(d if rel_root == '.' else os.path.join(rel_root, d))
    ]
    rel = rel_root
    target_dir = os.path.join(DST, rel) if rel != '.' else DST
    for f in files:
        rel_file = os.path.join(rel, f) if rel != '.' else f
        if should_exclude_file(f, rel_file):
            continue
        src_path = os.path.join(root, f)
        os.makedirs(target_dir, exist_ok=True)
        if should_gzip(rel_file):
            dst_path = os.path.join(target_dir, f + '.gz')
            with open(src_path, 'rb') as f_in, gzip.open(dst_path, 'wb', compresslevel=6) as f_out:
                shutil.copyfileobj(f_in, f_out)
            gzipped_count += 1
            try:
                gzipped_bytes_in += os.path.getsize(src_path)
                gzipped_bytes_out += os.path.getsize(dst_path)
                bytes_total += os.path.getsize(dst_path)
            except OSError:
                pass
        else:
            dst_path = os.path.join(target_dir, f)
            shutil.copy2(src_path, dst_path)
            try:
                bytes_total += os.path.getsize(src_path)
            except OSError:
                pass
        count += 1
        if count % 500 == 0:
            print(f'  ... {count} files copied', file=sys.stderr)

print(f'Copied {count} files ({bytes_total/1024/1024:.1f} MB)')
if gzipped_count:
    saved = (gzipped_bytes_in - gzipped_bytes_out) / 1024 / 1024
    print(f'Gzipped {gzipped_count} files: {gzipped_bytes_in/1024/1024:.1f} MB → {gzipped_bytes_out/1024/1024:.1f} MB (saved {saved:.1f} MB)')


# ---------------------------------------------------------------------------
# NO .env IN THE BUNDLE.
#
# The deploy bundle must not carry an environment file. Two reasons, and
# both of them are about publishing:
#
#   1. A `.env` is machine-local state. The one on the build machine points
#      at that machine's database and holds that machine's secrets —
#      shipping it publishes credentials and points the customer at the
#      wrong server.
#   2. The target server creates its own. `DEPLOY.md` step 4 is
#      `cp .env.example .env`, and the /init wizard writes DATABASE_URL and
#      JWT_SECRET into the server's `.env` during setup. A file baked into
#      the bundle would be overwritten (or, worse, silently win).
#
# `NODE_ENV=production` does not need a file either: `next start` sets it
# itself (`node_modules/next/dist/bin/next` and `server/lib/router-server.js`
# both default it to `production`).
#
# `.env.example` IS shipped — it is a template of placeholders, and the
# operator copies it to `.env` on the server.
# ---------------------------------------------------------------------------


# ---------------------------------------------------------------------------
# Generate Up/README.md — 4-step customer quick-start.
# ---------------------------------------------------------------------------
def write_up_readme():
    readme_path = os.path.join(DST, 'README.md')
    content = '''# 字韵 — 部署包

> 客户自部署版本(Up/)。**部署包里没有 `.env`** —— 运行时配置全部走 `/init` 向导 / `/admin/settings`,不需要手改任何配置文件。
>
> 本包在生成时已通过本地质量门禁(ESLint + TypeScript 类型检查 + 单元测试)。服务器端只做构建和启动,**不需要再跑任何验证**。
>
> ⚠️ **升级部署时 rsync 必须带 `--exclude='.env'`**:`--delete` 会删掉服务器上「包里没有」的文件,而包里没有 `.env` —— 裸的 `--delete` 会把服务器的 `.env`(数据库密码 + JWT_SECRET)一并删除,重启后整站被 SetupGuard 判为「未初始化」而跳回 /init 向导。正确的上传命令:
>
> ```bash
> rsync -avz --delete --progress --exclude='.env' Up/ user@server:/opt/pinyin-character/
> ```
>
> 只要服务器 `.env` 还在(或 /init 完成过一次),**更新代码不会让系统重新进入 /init** —— 是否初始化的唯一依据是数据库里的 `setup.completed` 标志,与代码文件无关。

## 快速开始(4 步)

```bash
# 0. 修复权限(zip 跨平台传输可能丢 Unix mode,显式修一次)
chmod -R u+rwX,g+rX,o+rX .

# 1. 安装依赖
npm ci --omit=dev --legacy-peer-deps
#    --omit=dev 跳过 dev 依赖(服务器上不需要测试/构建工具链);
#    --legacy-peer-deps 不能省(本项目 peer 依赖树有冲突)。

# 2. 构建
npm run build:clean
#    build:clean 会先删掉 .next/cache 再 build —— 增量缓存带着上一版
#    的产物,新装/升级时会让 build 带进陈旧的文件。

# 3. 启动(默认端口 4444)
npm start -- -p 4444
```

启动后访问 `http://your-domain:4444/`,根路由检测到 `setup_completed` cookie 缺失会**自动 307 跳到 `/init` 向导**。

**`/init` 三屏走完即可上线**:
1. `/init/db` — 填 MySQL 连接(host / port / user / password / db),自动写入 `DATABASE_URL`(并生成 `JWT_SECRET`)到服务器上的 `.env`
2. `/init/admin` — 创建第一个管理员账号(username + password + email)
3. `/init/execute` — 一键执行 12 阶段初始化(建表 + 配置 + 导入数据 + 创建账号 + 激活 + **迁移** + **种子**)

> 第 3 步最后两个阶段不能跳:
> - **迁移** —— 把 schema 补到当前代码的样子(`chars.hsk_level` / `playlists` / `audio_tracks` / `page_views` / `mcp_tokens` 等列和表)。少了这一步,读不存在的表会让整页崩掉。
> - **种子** —— 把数据填到位,其中 `hsk-grading` 批量写 `chars.hsk_level`(2632 个字)。不做的话游戏区每个关卡都返回 `503 hsk_level_not_imported`。

完成后:
- `setup_completed=1` cookie 写入浏览器
- 根路由改跳 `/login`(已就绪)
- `/init` 路径被 middleware 锁定,显示「已完成」卡片

> **部署包里没有 `.env`**,这是有意的:打包机的 `.env` 指向打包机自己的库、装着打包机自己的密钥,发出去等于发布凭据。服务器上的 `.env` 由 `/init` 第一屏生成(或自己 `cp .env.example .env` 后再改)。

## 关键文件

| 文件 | 作用 |
|------|------|
| `.env.example` | 模板 + 全部变量说明(仅供运维参考,**不是**部署必填) |
| `DEPLOY.md` | 完整部署指南(Nginx 反代 + systemd + MySQL 初始化 + 字体生成 + 数据导入) |
| `README.md` | 项目使用说明(部署完成后给最终用户看) |
| `scripts/copy-to-up.py` | 重新打包工具(从主仓库根目录跑) |
| `app/init/` | `/init` 三屏向导源码 |

## 部署架构要求

- **Node.js 20+**(项目用 Next.js 15 + React 19)
- **MySQL 8.0+**(utf8mb4_unicode_ci 字符集,见 `DEPLOY.md`)
- **可选**:Nginx 反代(详见 `DEPLOY.md`)+ systemd 守护进程
- **首次启动**:`/init` 自动:
  - 创建 25 张表 + 写入 `app_config` 默认值
  - 导入古诗 / 佛经 / 字典
  - 创建第一个 admin 账号(填表时设置)
  - 在服务器上写入 `.env`(`DATABASE_URL` + `JWT_SECRET`)
  - 写入 `setup.completed=true` 到 `app_config`
  - 设置 `setup_completed=1` cookie(浏览器锁定 `/init`)

## 出问题?

1. 看 `DEPLOY.md` 故障排查章节
2. 看启动日志(Nginx / systemd journal)
3. 确认 MySQL 连接信息正确(账号、host、库名)

## 升级

`DEPLOY.md` 升级流程速查。**必须**在 `npm run build:clean` 之前 `rm -rf .next` ——

## 重新打包

如果从 main 拉了新代码想重新出包:
```bash
cd <main-repo>
python3 scripts/copy-to-up.py    # 或 py / python,看环境
```
会清空 `Up/` 并重新生成(含 README)。**包里不会有 `.env`**。
'''
    with open(readme_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(content)


# ---------------------------------------------------------------------------
# normalize_permissions(Up/) — chmod 644/755 递归。
#
# shutil.copy2 + os.makedirs 的默认 mode 受 umask 影响:
#   - macOS(umask 022)出来 644/755 ✓
#   - 某些 Linux 配置出来 750/640,supervisor 切非 root 用户启不起来
#   - Windows zip 后传到 Linux 解压,mode 可能完全不对
# 显式 chmod 一次,产线解压后不需要再批量修权限。
# ---------------------------------------------------------------------------
def normalize_permissions(directory):
    for entry in os.scandir(directory):
        full = entry.path
        if entry.is_dir():
            try:
                os.chmod(full, 0o755)
            except OSError:
                pass  # Windows + non-Unix mode
            normalize_permissions(full)
        elif entry.is_file():
            try:
                os.chmod(full, 0o644)
            except OSError:
                pass


write_up_readme()
normalize_permissions(DST)
print('Generated Up/README.md + normalized permissions (no .env in the bundle)')
print('NOTE: when uploading, rsync MUST carry --exclude=\'.env\' — see Up/README.md')

