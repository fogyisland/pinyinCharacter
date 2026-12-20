# 拷贝式升级模板

新迁移和新种子都从本目录的模板拷贝出来，避免手写时漏掉幂等保护或注册步骤。

## 新增数据库迁移

```bash
npm run scaffold:migration -- add-example-column
```

生成 `scripts/migrations/YYYY-MM-DD-add-example-column.sql`。改完 SQL 后：

```bash
npm run db:migrate        # 幂等；可反复执行
npm run check:env         # 逐表逐列核对架构
```

发布时把新的 `.sql` 文件随 `Up/` 包拷到服务器，解包后执行 `npm run db:migrate`。
复制代码本身不会自动升级数据库——这一步必须显式执行。

## 新增种子数据集

```bash
npm run scaffold:seed -- example
```

生成 `data/seeds/example.json`。填好数据后，需要人工在**三处**登记（目前没有自动注册）：

1. `lib/seed-registry.ts` — 把数据集 id 加入 `SEED_DATASETS`，并写对应的 `count...()` 计数函数。
2. `lib/seed-runner.ts` — 在 `HANDLERS` 中加 count/fill 实现。
3. `scripts/init-db.ts` — 若全新安装需要自动填充，在 `initDb()` 的种子阶段补一个 phase。

完成后：

```bash
npm run seed:run -- --only=example
npm run check:env
```

发布时把 `data/seeds/*.json` 随 `Up/` 包拷到服务器，解包后执行 `npm run seed:run`。

## 约束

- 迁移必须幂等：`CREATE TABLE IF NOT EXISTS` 或 `information_schema` 守卫的 `ADD COLUMN`。
- 种子必须可补齐：判断是否完整用「已有行数 ≥ 仓库数据条数」，而不是「表里有没有行」。
- 不要在模板里写真实业务数据；业务数据放在 `data/seeds/`。
