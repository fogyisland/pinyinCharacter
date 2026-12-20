# 字 ↔ 拼音 工具

在线汉字与拼音互转工具。

## 功能（v1 / Plan A）

- 汉字 → 拼音：客户端实时转换，pinyin-pro
- 拼音 → 汉字：两种模式
  - 输入码点选（类似输入法）
  - 整句智能转换（Viterbi + 二元接续）
- 朗读：浏览器内置 TTS
- 儿童模式：默认开启，过滤拼音→字 方向的不适宜内容
- 简/繁切换（占位，Plan C 实现）

### 教学功能（2026-11 起）

站内围绕「老师带班、学生练字」补齐的一层，全部离线可用：

- **听写练习**（`/dictation`）— 按 HSK 等级或成语选词、自动注音、生成听写卷与答案页；
  也能当课堂工具逐条报听写（5 / 8 / 12 秒自动间隔）。
  班级作业里的听写会带上词表打开它（`/dictation?classId=&assignmentId=`）。
- **拼音 → 汉字**（`/pinyin`）— 带声调感知的整句解码，1548 个音节桶。
- **今日复习**（游戏页）— 0-1-2-4-7-15 天复习曲线，答对进阶、答错回今天。
- **组词 / 例句 / 形近字**（字典详情页）— 每字最多 10 个词、每词最多 2 句中英对照、
  最多 12 个形近字（对称：互指才保留）。
- **跟读**（字典详情页）— 浏览器 SpeechRecognition 听一次，本站逐字判定
  `exact / tone / similar / wrong / missing`；录音**不出浏览器**。
- **精评（可选，付费）**— 配置 Azure 后多出「精评」按钮：录音交 Azure 做**音节级**
  打分并列出最弱的音素。没有 key 时按钮根本不出现。

### 国学内容栏目（2026-11 起）

- **声律案头**（`/prosody`）— 平水韵上平/下平三十部全谱，761 副《声律启蒙》《笠翁对韵》
  对句逐字拼音与平仄标注、典籍筛选与盲对自测；近体诗（五绝/七绝/五律）平仄定式逐字校验；
  楹联中堂竖排预览与上下联对仗校验，附历代名联谱系。
- **传统文化**（`/culture`）— 五大主题（岁时节令、礼仪民俗、历史人物、诸子百家、传统技艺），
  35 篇经典导读 + 26 则国学常识 + 10 组常识速查，每个引文都可跳到站内诗词或古籍原篇。
- **书法入门**（`/calligraphy`）— 八堂习字课（笔画、结构、撇捺、部件、围合、毛笔、书体、临摹），
  范字可直接生成字帖；附碑帖读法。
- **成语典故**（`/idioms`）— 按成语或释义检索词目，附出处与用法解读。
- **国画**（`/guohua`）— 六个时代的国画特点（帛画、写神、重彩、造境、写意、民间传播）与四项
  当代国漫特性（传统美学回归、神话重构、写意留白、工业化），附三大画科与三种笔法。

顶部导航为 字典｜声律｜经典阅读｜传统文化｜非遗｜国潮｜国画｜历史｜学习｜教学｜游戏｜留言笔记；右上角可切换
**白天/黑夜主题**（首次跟随系统，之后记住选择）。首页底部提供覆盖全站栏目与账户入口的全站目录。

## 启动

```bash
# 推荐使用 npm (生产部署)
npm install
npm run dict:build         # 生成词典文件
npm run radicals:build     # 生成部首数据 (data/radicals.json, 一次性)
npm run dev                # http://localhost:4444

# 也可使用 pnpm (开发环境)
pnpm install
pnpm dict:build
pnpm radicals:build
pnpm dev
```

派生数据（按需重建，均从公网拉语料，带 CDN 镜像与重试）：

```bash
npm run dict:tone          # data/pinyin-tone.json      声调解码用
npm run dict:words         # data/char-words.json       组词
npm run lookalike:build    # data/look-alikes.json      形近字
npm run examples:build     # data/examples.json         例句（需要 python + bz2）
```

## 生产部署

```bash
npm install --omit=dev
npm run build
HOST=127.0.0.1 npm start   # 跑在 :4444,只 listen 本地,由反代对外
```

首次部署访问 `http://your-server/` 会被中间件重定向到 `/init`,按向导完成 DB 连接、管理员账号、seed 数据三步即可。

> **生产环境请配合反向代理 (Nginx / Caddy / Cloudflare) 使用。** 完整配置见 [`DEPLOY.md`](DEPLOY.md),关键点:
>
> - 后端 Node **只** listen 在 `127.0.0.1:4444`
> - 反代做 TLS 终止 + `client_max_body_size 500m` (必须,见 DEPLOY.md §3.3 原因)
> - WebSocket `Upgrade` 头必须透传 (字帖打印页用)
> - 静态资源 (笔顺/笔刷字体) 必须由反代直接 serve 并加 `expires 1y`

## 测试

测试基础设施已经恢复并在使用中：vitest，**338 个测试文件**，约 3680 个用例
（另有少量按环境跳过）。

```bash
npm test          # 跑一遍全部用例
npm run test:watch  # 监听模式
npx vitest run --testTimeout=60000   # 满并发时默认 5s 超时会假失败，加这个
npx vitest run tests/unit/lib/audit.test.ts  # 只跑一个文件
```

集成测试（`tests/integration/`）在 `DATABASE_URL` 存在时会跑，SEO 那几条需要 dev server
在 4444 上；否则自动跳过。

> ⚠️ 单元测试跑的是逻辑,不是浏览器。环境相关的行为(字体加载、WebSocket、PDF 渲染、
> 打印样式)仍需要人工在浏览器里走查 —— 仓库里有若干次"单测全绿但真机打挂"的记录。

## 技术栈

- Next.js 15 + TypeScript
- pinyin-pro（客户端字→拼音）
- 内存词典 + Viterbi（服务端拼音→字）
- Tailwind CSS

## 账号系统（v1 / Plan B）

- 注册 / 登录：用户名 + 密码 (≥ 8 位)
- 字↔拼音 转换自动入库历史
- 收藏：历史列表上点 ⭐
- 统计：profile 页看总字数 + 收藏字数
- 审计日志：注册、登录、登出、history 创建/删除入 audit_log 表
- safeMode / 简繁切换仍在客户端

## 密码找回 + 管理员后台（v1 / Plan B+）

- **密码找回**：在登录框或 `/forgot-password` 输入用户名 → 系统发送一封带 magic link 的邮件（15 分钟内有效）。开发模式下邮件内容打印到 server console；生产环境配置 SMTP 后真实发送。
- **管理员后台**（首个注册的用户自动是 admin）：`/admin/users`、`/admin/logs`
  - 写操作：删除用户（需输入用户名确认）、重置密码（生成临时密码）、提升/撤销管理员
  - 所有写操作都入审计日志
- **首个用户自动为 admin**：注册时检查 `users` 表行数，第一个注册的用户 `is_admin=1`，后续都是 0。
- **v1 限制**：密码重置成功后,旧会话的 JWT 仍有效至 7 天期满。如果需要立即失效所有旧会话,需在 `users` 表加 `token_version` 字段并在 `verifySession` 里比对 — 留待 Plan C。

### 邮件配置

`.env` 中：

- `MAIL_TRANSPORT=console`（默认）：邮件打印到 server console，无需 SMTP
- `MAIL_TRANSPORT=smtp`：启用真实 SMTP，需填 `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `MAIL_FROM`

## 管理员后台扩展（v1 / Plan H）

在 Plan B+ 的 `/admin/users`、`/admin/audit`、`/admin/stats` 基础上新增:

- **`/admin/logs`** — 统一日志查看器 (audit + downloads + AI calls，可按 source / 用户 / IP / 时间筛选)
- **`/admin/downloads`** — 用户生成字帖 / 打印 / 下载历史 (worksheet / poem / sutra / rare-char 分类)
- **`/admin/ai`** — AI 调用记录 + 可编辑配置 (model, rate_limit_per_user_per_day, timeout_ms, temperature)

新增管理员 API (需 `is_admin=1`):

- `POST /api/admin/users/[id]/disable` — 软禁用用户
- `POST /api/admin/users/[id]/enable` — 恢复
- `GET  /api/admin/users/[id]/activity` — 最近 100 条用户事件
- `GET  /api/admin/logs?source=&type=&userId=&ip=&from=&to=` — 统一日志查询
- `GET  /api/admin/downloads?userId=&sourceType=&from=&to=` — 下载历史
- `GET  /api/admin/downloads/stats?days=7` — 下载聚合
- `GET  /api/admin/ai/calls?feature=&status=&userId=` — AI 调用记录
- `GET  /api/admin/ai/stats?days=7` — AI 聚合
- `GET  /api/admin/ai/config` — 当前 AI 配置
- `PUT  /api/admin/ai/config` — 更新 AI 配置 (按字段校验)

用户面 print 端点 (登录用户调用，记入 downloads 表):

- `POST /api/worksheets/[id]/print`
- `POST /api/poetry/[id]/print`
- `POST /api/sutra/[slug]/print` — body: `{ sourceId: "{slug}#{chunkId}" }`
- `POST /api/rare-chars/[char]/print`

## 罕见字库 + 字帖生成器 + 识字游戏（v1 / Plan D）

- **罕见字库**:从《通用规范汉字表》三级导入 ~1600 字,每字含拼音、释义、故事(AI 生成)。`/rare-chars` 浏览 + 搜索,`/rare-chars/[char]` 详情。
- **字帖生成器**:`/worksheet` 支持自由输入或从字库选字,毛笔格/田字格两种样式,浏览器原生打印 → 另存为 PDF。登录用户可保存到 `/worksheet/history`。
- **识字游戏**:`/game` 提供两种玩法,拖拽匹配,计时计错配:
  - **声调·部首** (默认,Plan I) — 给 4 个汉字,把对应的声调数字 (1-5) 和部首拖到字上
  - **拼音·字** (Plan D) — 给 4 个汉字,把对应的拼音拖到字上

### 数据初始化（一次性）

```bash
pnpm tsx scripts/init-db.ts   # 建表 + 种子 activate singleton + app_config 默认值
pnpm tsx scripts/migrate.ts   # 应用 scripts/migrations/*.sql
```

字符和诗文的初始内容来自 `data/` 目录 (见 `data/content-manifest.json` + `data/poems-manifest.json` + `data/classics-manifest.json`)。这些 manifest 在导入时由 `init-db.ts` 和 `scripts/build-*.ts` 自动生成。

### 部首数据生成（一次性）

```bash
pnpm radicals:build        # 重新生成 data/radicals.json
```

部首数据来自 `data/radicals.json` (由 `pnpm radicals:build` 从 `cnchar` + `cnchar-radical` npm 包生成, ~6920 简体汉字)。声调数据来自 pinyin-pro (内置)。

## 字典 + 字源（v1 / Plan L）

- `/dictionary` — 完整字典浏览 (8105 字)
  - 按拼音 A-Z 锚点 / 按部首 214 侧栏 (顶部 toggle)
  - 搜索: 拼音 / 汉字 / 英文
- `/dictionary/[char]` — 详情页 (4 tabs: 字典/字源/故事/+字帖)
  - 7 字段: 拼音/部首/笔画/释义/英文/Unicode/异体字
  - 相关字: 同部首 / 同拼音
- `/etymology/[char]` — 沉浸式字源页
  - 5 个时代字形: 甲骨文/金文/小篆/隶书/楷书
  - 用专门古字字体渲染;字体未覆盖的字显示「暂无」
  - 字源故事: LLM 生成 (管理员触发 + cron @50-100/天)
  - 键盘 ←/→ 切换时代

### Admin 字典

- `/admin/chars` — 覆盖率 (按 level)
- `/admin/chars/generate` — 手动批量生成字源

### 字典数据初始化（一次性）

```bash
pnpm tsx --env-file=.env scripts/import-chars-data.ts    # 导入 8105 通用规范汉字到 chars 表
pnpm radicals:build                                      # 重新生成 data/radicals.json（若尚未生成）
```

⚠️ 源字表是 **8105** 个字，但 `chars` 表实际只有 **7909** 行：
另外 196 个是补充平面字符（码位 > U+FFFF），mysql2 的二进制协议会弄坏 4 字节 UTF-8，
所以导入器**有意**跳过它们。`/admin/seed` 期望的行数是 7909 —— 期望值必须等于库里
**应该**持有的行数，否则那个缺口永远关不掉。

需要 `DATABASE_URL` 在 `.env` 中。脚本可重复运行（`INSERT IGNORE`，已存在不覆盖）。

### 笔画顺序 (Stroke Order)

字典详情页 (`/dictionary/[char]`) 卡片下方展示 280×280 田字格 + 浓墨笔顺动画。

**特性**

- 加载后自动循环播放笔画动画 (可手动关闭)
- ⟲ 重播按钮
- 笔数显示 (`N / M 画`) 实时更新
- 覆盖 8105 通用规范汉字中约 6866 个 (87% BMP 覆盖率,hanzi-writer-data 不含的生僻字 graceful hide)
- 数据: `public/strokes/{char}.json` (build 阶段从 hanzi-writer-data 拉取)

**数据初始化**

```bash
pnpm strokes:build
```

首次运行约 10-15 分钟,会写 ~30-50MB JSON 到 `public/strokes/`。该目录已在 `.gitignore` 中,需在每台 dev 机 / CI 上分别运行。

## 识字游戏难度分级 + 独立登录注册 + 佛经阅读模式（v1 / Plan N）

### 难度分级（3 级）

两款识字游戏 + 拼音输入法都支持 3 级难度,设置存 localStorage 跨刷新保留：

- **简单 (easy)** — 4 个选项 / 3 个候选字
- **复杂 (medium)** — 4 个选项 / 5 个候选字
- **超难 (hard)** — 4 个选项 / 9 个候选字

入口 UI 共享 `DifficultyPicker` 组件 (`components/common/DifficultyPicker.tsx`),核心切片逻辑在 `lib/pinyin-input-difficulty.ts` (单测覆盖)。

### 独立登录 / 注册页

`/login` 和 `/register` 是独立路由,不再用 modal。

- **注册**: 必填用户名 / 邮箱 / 密码 (≥ 8 位),邮箱必须合法格式,服务端用 `lib/validators.ts` 的 `registerSchema` 校验,重复邮箱返回 `email_taken`。
- **登录**: 用户名 + 密码,支持 `?next=/foo/bar` 跳转回原页面。
- **忘记密码**: `/forgot-password` 输入用户名 → 邮件 magic link → `/reset-password?token=...` 重置。
- Header 已把原 modal 入口换成 `/login` + `/register` 两个按钮。所有「保存到字帖」按钮未登录时跳到 `/login?next=<current path>`。

### 佛经阅读模式 (3 种)

`/sutra/[id]` 详情页支持切换：

- **横向** (默认) — 现代横排
- **竖排从右到左** — 经典繁体竖排,符合古籍习惯
- **竖排从左到右** — 部分日韩/海外版本习惯

设置存 localStorage (`useSutraReading` hook),切换不刷新页面。

## 读故事 (/stories)（v1 / Plan G）

单字翻页阅读器, 从 `rare_chars` 表里随机抽一个有 AI 生成故事的字阅读. 支持:

- 键盘快捷键 (→ 下一个 / ← 上一个 / L 朗读 / Esc 停止)
- TTS 朗读 (Web Speech API)
- localStorage 进度 ("已读 X 字" 持久化)
- "加字帖" 快捷按钮

入口: `/rare-chars` 页面的 "今日一字" banner (没有顶部 nav 链接 — 故意隐藏, 保持首页干净).

## 环境变量

复制 `.env.example` 为 `.env` 并填入：

| 变量                                                                  | 必填 | 说明                                                                                             |
| --------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`                                                        | ✓    | MySQL 连接串，例 `mysql://root:<password>@localhost:3306/pinyin`                                         |
| `JWT_SECRET`                                                          | ✓    | 32+ 字节随机串，例 `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `DATABASE_URL_TEST`                                                   |      | 集成测试用，缺省时 skip                                                                          |
| `COOKIE_SECURE`                                                       |      | 生产环境设为 `true` 让 cookie 带 Secure 标志                                                     |
| `MAIL_TRANSPORT`                                                      |      | `console`（默认，邮件打印到 console） 或 `smtp`（需配 SMTP_* / MAIL_FROM）                       |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` |      | `MAIL_TRANSPORT=smtp` 时填入                                                                     |
| `MAIL_FROM`                                                           |      | `MAIL_TRANSPORT=smtp` 时填入（`noreply@example.com`）                                            |
| `MAIL_FROM_NAME`                                                      |      | 发件人显示名，缺省为空                                                                           |
| `PUBLIC_BASE_URL`                                                     |      | 密码重置邮件里的链接域名，缺省取请求 host                                                        |
| `AZURE_SPEECH_KEY` / `AZURE_SPEECH_REGION`                            |      | Azure 语音评测的后备凭据。**优先用后台 `/admin/speech` 配，那里能在线改**                        |
| `AZURE_SPEECH_DAILY_LIMIT`                                            |      | 每人每天精评次数后备值（默认 20，`0` = 不限）                                                     |

### 语音评测（可选，付费）

「精评」是唯一会花钱的功能，默认关闭。开启方式：后台 **站点 → 语音评测**（`/admin/speech`）

1. Azure 门户创建 **Speech service** 资源，选学生所在区域（如 `eastasia`）
2. 该资源的「密钥和终结点」页拿 **key** 与 **区域代码**，粘贴到后台
3. 点 **测试连接** —— 它打令牌端点，只验凭据、**不收音频、零计费**
4. 设置 **每人每天上限**（默认 20，`0` = 不限）

没有 key 时「精评」按钮**根本不出现**；「跟读」永远可用，录音不出浏览器。

数据落在 `speech_assessments`（`npm run db:migrate` 建）：**只存分数，不存录音**。
缺这张表时精评会回答 503 + 「请跑迁移」，不会静默放行（配额是防账单的唯一守卫）。

## 路线图

- Plan B：用户注册、历史、收藏、统计
- Plan B+：密码找回 + 管理员后台（用户、审计、统计）+ SMTP 邮件
- Plan C：简繁真实实现、响应式优化、E2E 测试
- Plan D: 罕见字库 + 字帖生成器 + 拼音·字 识字游戏
- Plan H: admin 平台扩展（统一日志 / 下载 / AI 配置）
- Plan I: 第二款识字游戏 — 声调 + 部首匹配 (复用 cnchar-radical 数据)
- Plan G: 读故事 (/stories) — 单字翻页阅读器, TTS + localStorage 进度
- Plan L: 完整字典（8105 通用规范汉字）+ 字源页（5 时代字形 + AI 故事）+ admin 字源批量生成
- Plan M: 笔画顺序 / 动画（hanzi-writer 田字格笔顺,hanzi-writer-data 数据集）
- Plan N: 难度分级（3 级,2 款游戏 + 拼音输入法）+ 独立登录/注册（必填邮箱）+ 佛经阅读模式（横/竖从右到左/竖从左到右）
- **教学层（2026-11，已交付）**: 听写练习 · 拼音→汉字声调解码 · 今日复习曲线 · 组词 · 形近字辨析 ·
  例句（Tatoeba CC-BY）· 班级与作业（含学生完成状态）· 跟读（浏览器识别）· Azure 音素级精评（可选付费）
- **可选扩展**：跨班看板（一页看所有班完成率）。
