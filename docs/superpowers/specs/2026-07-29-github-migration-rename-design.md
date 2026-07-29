# GitHub 迁移与公司字眼替换设计

> 日期：2026-07-29
> 仓库：qyy-nestjs-boilerplate → nestjs-starter（github.com/qyy-code-lego/nestjs-starter）

## 1. 背景与目标

将公司内网 NestJS Monorepo 模板迁移到 GitHub 公开仓库，同时清除 `gaoke` 等公司内部字眼，统一为新的公开品牌 `qyy-code-lego`。

- 原远端：`https://gaoke-coding.ksbao.com/group-qyy/project-boilerplate/qyy-nestjs-boilerplate.git`（公司内网）
- 原子模块远端：`git@gitlab.gaoke.devcoco.host:group-qyy/project-boilerplate/qyy-nestjs-packages.git`（公司内网 GitLab）
- 子模块已由用户迁至 `https://github.com/qyy-code-lego/nestjs-stack`，且子模块内部 package.json name 已改为 `@qyy-code-lego/nestjs`。

## 2. 命名映射

| 维度 | 原值 | 新值 |
|---|---|---|
| npm scope | `@gaoke-qyy` | `@qyy-code-lego` |
| 子模块包名 | `@gaoke-qyy/nestjs` | `@qyy-code-lego/nestjs` |
| 子模块路径 | `packages/@gaoke-qyy/nestjs` | `packages/@qyy-code-lego/nestjs` |
| 子模块 URL | `git@gitlab.gaoke.devcoco.host:.../qyy-nestjs-packages.git` | `https://github.com/qyy-code-lego/nestjs-stack.git` |
| 仓库名 | `qyy-nestjs-boilerplate` | `nestjs-starter` |
| git remote origin | 内网 gaoke-coding URL | `https://github.com/qyy-code-lego/nestjs-starter.git` |
| package.json name | `qyy-nestjs-template` | `qyy-code-lego-nestjs-template` |
| 应用名/目录 | `qyy-app` | `qyy-code-lego-app` |
| 类名 | `QyyAppModule/Controller/Service` | `QyyCodeLegoAppModule/Controller/Service` |
| env 前缀 | `qyy-app` | `qyy-code-lego-app` |
| 内网 IP | `172.10.10.10` | `127.0.0.1` |
| 中文「公司」 | 「公司」 | 「qyy-code-lego」 |

**不替换**：`qyy` 作为品牌词保留在 `qyy-code-lego` 复合中。`xx`、`高科` 仓库内无匹配，无需处理。

## 3. 受影响文件清单

### 3.1 配置文件
- `.gitmodules` — submodule path + url
- `package.json` — name、scripts（`build:qyy-app`→`build:qyy-code-lego-app` 等）、依赖 `@gaoke-qyy/nestjs`、jest moduleNameMapper
- `tsconfig.json` — paths `@gaoke-qyy/nestjs/{common,core,entities}`
- `pnpm-workspace.yaml` — workspace glob `packages/@gaoke-qyy/nestjs`
- `webpack.config.js` — 子模块源码白名单与 alias
- `nest-cli.json` — 修正既有 bug：`sourceRoot` 由不存在的 `apps/qyy-nestjs-template/src` 改为 `apps/qyy-code-lego-app/src`；project name 同步

### 3.2 应用源码（目录与文件重命名）
- `apps/qyy-app/` → `apps/qyy-code-lego-app/`
- 文件名：`qyy-app.module.ts`、`qyy-app.controller.ts`、`qyy-app.service.ts`、`qyy-app.controller.spec.ts` → `qyy-code-lego-app.*`
- 类名：`QyyAppModule/Controller/Service`、`Logger('qyy-app')`、`envName: 'qyy-app'`
- `src/main.ts`、`src/config/datasourceConfig.ts`、`src/config/mqConfig.ts` — `@gaoke-qyy/nestjs` import
- `test/app.e2e-spec.ts` — 类名引用

### 3.3 env
- `env/qyy-app.env.example` → `env/qyy-code-lego-app.env.example`
- 内部 `APP_NAME`、`REDIS_KEY_PREFIX`、`KAFKA_CLIENT_ID/GROUP_ID`、`RABBIT_QUEUE` 的 `qyy-app` 值 → `qyy-code-lego-app`
- `DATABASE_HOST=172.10.10.10` → `127.0.0.1`

### 3.4 脚本
- `scripts/init-project.js` — `SUBMODULE_URL`、`SUBMODULE_PATH`
- `scripts/build-monorepo.mjs`、`scripts/build-run.mjs` — 路径引用
- `scripts/templates/init-monorepo.mjs`、`scripts/templates/CLAUDE.md` — 模板内路径

### 3.5 文档
- `README.md` — 标题、目录树、命令、`公司`→`qyy-code-lego`
- `CLAUDE.md` — `公司`、`@gaoke-qyy` 路径
- `.github/copilot-instructions.md`、`.agent/rules/implement-rule.md`、`.trae/rules/trae-rule.md`
- `docs/development/intro.md`、`docs/development/guide-line.md`

### 3.6 锁文件
- `pnpm-lock.yaml` 由 `pnpm install` 自动重生成（workspace link 名称更新）。

## 4. Git 迁移操作

1. 完成所有文件改动并本地提交（中文 commit message）。
2. 更新 git remote origin 到 `https://github.com/qyy-code-lego/nestjs-starter.git`。
3. 子模块重连：`git submodule sync` + `git submodule update --init --remote`，从新 GitHub 地址拉取已改名的 `@qyy-code-lego/nestjs`。
4. GitHub 仓库（`qyy-code-lego/nestjs-starter`）已由用户建好（空仓库），直接 `git push -u origin main` 推送。
5. 子模块新 commit 需在主仓库登记（submodule pointer 更新）。

## 5. 验证

- `pnpm install` 成功，workspace link 指向 `@qyy-code-lego/nestjs`。
- `pnpm build:qyy-code-lego-app` 成功（tsconfig paths、webpack alias 生效）。
- `git submodule status` 指向新 GitHub 地址且已检出。
- 全仓库 grep `gaoke` 无残留（除 git 历史外）。

## 6. 风险

- 子模块若内部 name 未真正改为 `@qyy-code-lego/nestjs`，构建会断裂 —— 用户已确认改好。
- `nest-cli.json` 既有 sourceRoot 笔误在迁移中一并修正，避免长期隐患。
- git 历史中仍含公司域名；若需彻底清除须 filter-branch/历史重写，本次不做（用户未要求）。
