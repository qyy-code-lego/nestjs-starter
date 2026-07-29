# GitHub 迁移与公司字眼替换 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 qyy-nestjs-boilerplate 迁移到 GitHub（qyy-code-lego/nestjs-starter），并把 `@gaoke-qyy`/`qyy-app` 等公司字眼统一替换为 `@qyy-code-lego`/`qyy-code-lego-app`。

**Architecture:** 纯机械式改名 + git 远端迁移。无逻辑变更。按"配置 → 应用源码 → env → 脚本 → 文档 → git 迁移与验证"顺序推进，所有 `@gaoke-qyy` → `@qyy-code-lego`、`qyy-app` → `qyy-code-lego-app`、`QyyApp` → `QyyCodeLegoApp`、内网 URL/IP 替换为 GitHub/127.0.0.1。构建验证统一在最后一刻进行（中间态不可构建，属正常）。

**Tech Stack:** NestJS 11 Monorepo + pnpm workspace + git submodule + webpack + jest。

## Global Constraints

- npm scope：`@gaoke-qyy` → `@qyy-code-lego`（全仓库一致，含子模块路径段 `packages/@gaoke-qyy/nestjs` → `packages/@qyy-code-lego/nestjs`）。
- 应用名：`qyy-app` → `qyy-code-lego-app`（目录、文件名、env 前缀、Logger 上下文、envName、package.json scripts）。
- 类名：`QyyAppModule/Controller/Service` → `QyyCodeLegoAppModule/Controller/Service`；变量 `qyyAppController` → `qyyCodeLegoAppController`。
- 包名：`qyy-nestjs-template` → `qyy-code-lego-nestjs-template`。
- 子模块 URL：`git@gitlab.gaoke.devcoco.host:group-qyy/project-boilerplate/qyy-nestjs-packages.git` → `https://github.com/qyy-code-lego/nestjs-stack.git`。
- git remote origin：`https://gaoke-coding.ksbao.com/.../qyy-nestjs-boilerplate.git` → `https://github.com/qyy-code-lego/nestjs-starter.git`。
- 内网 IP：`172.10.10.10` → `127.0.0.1`。
- 中文「公司」→「qyy-code-lego」。
- `qyy` 作为品牌词保留在 `qyy-code-lego` 复合中，不单独替换 `qyy`。
- 子模块仓库内部 package.json name 已为 `@qyy-code-lego/nestjs`（用户已确认），本仓库引用可安全改名。
- 保留中文变量名（如 webpack.config.js 的 `子模块源码白名单`），非公司字眼，不改。
- 每个任务结束提交一次，中文 commit message。
- 不动 git 历史（不 filter-branch）。

---

### Task 1: 配置文件作用域与子模块路径替换

**Files:**
- Modify: `.gitmodules`
- Modify: `pnpm-workspace.yaml`
- Modify: `tsconfig.json`
- Modify: `webpack.config.js`
- Modify: `package.json`
- Modify: `nest-cli.json`

**Interfaces:**
- Produces: 所有构建/解析配置指向 `@qyy-code-lego/nestjs` 与 `packages/@qyy-code-lego/nestjs`；nest-cli project 名 `qyy-code-lego-app`；package.json scripts 用 `build:qyy-code-lego-app`。供 Task 2/6 依赖。

- [ ] **Step 1: 改 `.gitmodules`**

将整个文件替换为：

```
[submodule "packages/@qyy-code-lego/nestjs"]
	path = packages/@qyy-code-lego/nestjs
	url = https://github.com/qyy-code-lego/nestjs-stack.git
```

- [ ] **Step 2: 改 `pnpm-workspace.yaml`**

把 L4-L5 的 `@gaoke-qyy` 替换：

```yaml
packages:
  - 'apps/*'
  - 'libs/*'
  - 'packages/@qyy-code-lego/nestjs'
  - 'packages/@qyy-code-lego/nestjs/libs/**'

allowBuilds:
  '@nestjs/core': true
  msgpackr-extract: true
  unrs-resolver: true
```

- [ ] **Step 3: 改 `tsconfig.json`**

`paths` 块与 `exclude` 中所有 `@gaoke-qyy` → `@qyy-code-lego`：

```json
    "paths": {
      "@qyy-code-lego/nestjs/common": [
        "./packages/@qyy-code-lego/nestjs/libs/common/src"
      ],
      "@qyy-code-lego/nestjs/common/*": [
        "./packages/@qyy-code-lego/nestjs/libs/common/src/*"
      ],
      "@qyy-code-lego/nestjs/core": [
        "./packages/@qyy-code-lego/nestjs/libs/core/src"
      ],
      "@qyy-code-lego/nestjs/core/*": [
        "./packages/@qyy-code-lego/nestjs/libs/core/src/*"
      ],
      "@qyy-code-lego/nestjs/entities": [
        "./packages/@qyy-code-lego/nestjs/libs/entities/src"
      ],
      "@qyy-code-lego/nestjs/entities/*": [
        "./packages/@qyy-code-lego/nestjs/libs/entities/src/*"
      ]
    },
    "types": ["node", "jest", "express", "multer"]
  },
  "exclude": [
    "packages/@qyy-code-lego/nestjs/apps/**"
  ]
```

- [ ] **Step 4: 改 `webpack.config.js`**

L5-L18 的 `@gaoke-qyy` → `@qyy-code-lego`（中文变量名保留）：

```js
const 子模块源码白名单 = [/^@qyy-code-lego\/nestjs(?:\/.*)?$/];
const 子模块源码别名 = {
  '@qyy-code-lego/nestjs/common': path.resolve(
    __dirname,
    'packages/@qyy-code-lego/nestjs/libs/common/src',
  ),
  '@qyy-code-lego/nestjs/core': path.resolve(
    __dirname,
    'packages/@qyy-code-lego/nestjs/libs/core/src',
  ),
  '@qyy-code-lego/nestjs/entities': path.resolve(
    __dirname,
    'packages/@qyy-code-lego/nestjs/libs/entities/src',
  ),
};
```

- [ ] **Step 5: 改 `package.json`**

- L2 `"name": "qyy-nestjs-template"` → `"name": "qyy-code-lego-nestjs-template"`
- L11 `"build": "pnpm run build:qyy-app"` → `"build": "pnpm run build:qyy-code-lego-app"`
- L12 `"build:qyy-app": "nest build qyy-app --webpack"` → `"build:qyy-code-lego-app": "nest build qyy-code-lego-app --webpack"`
- L13 `"dev:qyy-app": "nest start qyy-app --debug --watch"` → `"dev:qyy-code-lego-app": "nest start qyy-code-lego-app --debug --watch"`
- L20 `"test:e2e": "jest --config ./apps/qyy-app/test/jest-e2e.json"` → `"test:e2e": "jest --config ./apps/qyy-code-lego-app/test/jest-e2e.json"`
- L23 `"@gaoke-qyy/nestjs": "workspace:*"` → `"@qyy-code-lego/nestjs": "workspace:*"`
- L87-L89 moduleNameMapper 三行 `@gaoke-qyy` → `@qyy-code-lego`：

```json
    "moduleNameMapper": {
      "^@qyy-code-lego/nestjs/common(|/.*)$": "<rootDir>/packages/@qyy-code-lego/nestjs/libs/common/src/$1",
      "^@qyy-code-lego/nestjs/core(|/.*)$": "<rootDir>/packages/@qyy-code-lego/nestjs/libs/core/src/$1",
      "^@qyy-code-lego/nestjs/entities(|/.*)$": "<rootDir>/packages/@qyy-code-lego/nestjs/libs/entities/src/$1"
    }
```

- [ ] **Step 6: 改 `nest-cli.json`（同步改名 + 修正既有 sourceRoot 笔误）**

- L4 `"sourceRoot": "apps/qyy-nestjs-template/src"` → `"sourceRoot": "apps/qyy-code-lego-app/src"`（原值指向不存在的目录，一并修正）
- L8 `"tsConfigPath": "apps/qyy-nestjs-template/tsconfig.app.json"` → `"tsConfigPath": "apps/qyy-code-lego-app/tsconfig.app.json"`
- L20 project key `"qyy-app"` → `"qyy-code-lego-app"`
- L22 `"root": "apps/qyy-app"` → `"root": "apps/qyy-code-lego-app"`
- L24 `"sourceRoot": "apps/qyy-app/src"` → `"sourceRoot": "apps/qyy-code-lego-app/src"`
- L26 `"tsConfigPath": "apps/qyy-app/tsconfig.app.json"` → `"tsConfigPath": "apps/qyy-code-lego-app/tsconfig.app.json"`
- L32 `"root": "apps/qyy-app"` → `"root": "apps/qyy-code-lego-app"`

- [ ] **Step 7: 验证配置无残留**

Run: `git grep -n "gaoke" -- .gitmodules pnpm-workspace.yaml tsconfig.json webpack.config.js package.json nest-cli.json`
Expected: 无输出（无匹配）。

- [ ] **Step 8: Commit**

```bash
git add .gitmodules pnpm-workspace.yaml tsconfig.json webpack.config.js package.json nest-cli.json
git commit -m "refactor: 配置文件 @gaoke-qyy 作用域与子模块路径替换为 @qyy-code-lego"
```

---

### Task 2: 应用源码目录与文件重命名、import/类名替换

**Files:**
- Rename: `apps/qyy-app/` → `apps/qyy-code-lego-app/`
- Rename: `apps/qyy-code-lego-app/src/qyy-app.module.ts` → `qyy-code-lego-app.module.ts`
- Rename: `apps/qyy-code-lego-app/src/qyy-app.controller.ts` → `qyy-code-lego-app.controller.ts`
- Rename: `apps/qyy-code-lego-app/src/qyy-app.service.ts` → `qyy-code-lego-app.service.ts`
- Rename: `apps/qyy-code-lego-app/src/qyy-app.controller.spec.ts` → `qyy-code-lego-app.controller.spec.ts`
- Modify: 重命名后上述文件内容 + `src/main.ts`、`src/config/datasourceConfig.ts`、`src/config/mqConfig.ts`、`test/app.e2e-spec.ts`、`tsconfig.app.json`

**Interfaces:**
- Consumes: Task 1 的 nest-cli project 名 `qyy-code-lego-app`、`@qyy-code-lego/nestjs` 作用域。
- Produces: 应用目录 `apps/qyy-code-lego-app/`，类 `QyyCodeLegoAppModule/Controller/Service`，供 Task 6 构建验证。

- [ ] **Step 1: git mv 目录**

```bash
git mv apps/qyy-app apps/qyy-code-lego-app
```

- [ ] **Step 2: git mv 四个源文件**

```bash
git mv apps/qyy-code-lego-app/src/qyy-app.module.ts apps/qyy-code-lego-app/src/qyy-code-lego-app.module.ts
git mv apps/qyy-code-lego-app/src/qyy-app.controller.ts apps/qyy-code-lego-app/src/qyy-code-lego-app.controller.ts
git mv apps/qyy-code-lego-app/src/qyy-app.service.ts apps/qyy-code-lego-app/src/qyy-code-lego-app.service.ts
git mv apps/qyy-code-lego-app/src/qyy-app.controller.spec.ts apps/qyy-code-lego-app/src/qyy-code-lego-app.controller.spec.ts
```

- [ ] **Step 3: 改 `src/main.ts`**

- L2 `import { QyyAppModule } from './qyy-app.module';` → `import { QyyCodeLegoAppModule } from './qyy-code-lego-app.module';`
- L5 `import { MqModule, setupAppLogger } from '@gaoke-qyy/nestjs/core';` → `from '@qyy-code-lego/nestjs/core'`
- L6 `import { connectGlobalGuards } from '@gaoke-qyy/nestjs/common';` → `from '@qyy-code-lego/nestjs/common'`
- L7 `import type { AppConfig } from '@gaoke-qyy/nestjs/common/config/config.interface';` → `from '@qyy-code-lego/nestjs/common/config/config.interface'`
- L10 `const logger = new Logger('qyy-app');` → `new Logger('qyy-code-lego-app')`
- L11 `const app = await NestFactory.create(QyyAppModule);` → `NestFactory.create(QyyCodeLegoAppModule)`

- [ ] **Step 4: 改 `src/qyy-code-lego-app.module.ts`**

- L2 `import { QyyAppController } from './qyy-app.controller';` → `import { QyyCodeLegoAppController } from './qyy-code-lego-app.controller';`
- L3 `import { QyyAppService } from './qyy-app.service';` → `import { QyyCodeLegoAppService } from './qyy-code-lego-app.service';`
- L11 `} from '@gaoke-qyy/nestjs/common';` → `} from '@qyy-code-lego/nestjs/common';`
- L19 `} from '@gaoke-qyy/nestjs/core';` → `} from '@qyy-code-lego/nestjs/core';`
- L25 `envName: 'qyy-app',` → `envName: 'qyy-code-lego-app',`
- L45 `controllers: [QyyAppController],` → `[QyyCodeLegoAppController]`
- L46 `providers: [QyyAppService],` → `[QyyCodeLegoAppService]`
- L48 `export class QyyAppModule {}` → `export class QyyCodeLegoAppModule {}`

- [ ] **Step 5: 改 `src/qyy-code-lego-app.controller.ts`**

- L2 `import { QyyAppService } from './qyy-app.service';` → `import { QyyCodeLegoAppService } from './qyy-code-lego-app.service';`
- L5 `export class QyyAppController {` → `export class QyyCodeLegoAppController {`
- L6 `constructor(private readonly qyyAppService: QyyAppService) {}` → `constructor(private readonly qyyCodeLegoAppService: QyyCodeLegoAppService) {}`
- L10 `return this.qyyAppService.getHello();` → `return this.qyyCodeLegoAppService.getHello();`

- [ ] **Step 6: 改 `src/qyy-code-lego-app.service.ts`**

- L4 `export class QyyAppService {` → `export class QyyCodeLegoAppService {`

- [ ] **Step 7: 改 `src/qyy-code-lego-app.controller.spec.ts`**

- L2 `import { QyyAppController } from './qyy-app.controller';` → `import { QyyCodeLegoAppController } from './qyy-code-lego-app.controller';`
- L3 `import { QyyAppService } from './qyy-app.service';` → `import { QyyCodeLegoAppService } from './qyy-code-lego-app.service';`
- L5 `describe('QyyAppController', () => {` → `describe('QyyCodeLegoAppController', () => {`
- L6 `let qyyAppController: QyyAppController;` → `let qyyCodeLegoAppController: QyyCodeLegoAppController;`
- L10 `controllers: [QyyAppController],` → `[QyyCodeLegoAppController]`
- L11 `providers: [QyyAppService],` → `[QyyCodeLegoAppService]`
- L14 `qyyAppController = app.get<QyyAppController>(QyyAppController);` → `qyyCodeLegoAppController = app.get<QyyCodeLegoAppController>(QyyCodeLegoAppController);`
- L19 `expect(qyyAppController.getHello()).toBe('Hello World!');` → `expect(qyyCodeLegoAppController.getHello()).toBe('Hello World!')`

- [ ] **Step 8: 改 `src/config/datasourceConfig.ts`**

- L1 `import { datasourceConfigObject } from '@gaoke-qyy/nestjs/common/config/datasource.config.template';` → `from '@qyy-code-lego/nestjs/common/config/datasource.config.template'`

- [ ] **Step 9: 改 `src/config/mqConfig.ts`**

- L1 `import { getKafkaConfig } from '@gaoke-qyy/nestjs/core';` → `from '@qyy-code-lego/nestjs/core'`

- [ ] **Step 10: 改 `test/app.e2e-spec.ts`**

- L5 `import { QyyAppModule } from './../src/qyy-app.module';` → `import { QyyCodeLegoAppModule } from './../src/qyy-code-lego-app.module';`
- L7 `describe('QyyAppController (e2e)', () => {` → `describe('QyyCodeLegoAppController (e2e)', () => {`
- L12 `imports: [QyyAppModule],` → `imports: [QyyCodeLegoAppModule],`

- [ ] **Step 11: 改 `tsconfig.app.json`**

- L5 `"outDir": "../../dist/apps/qyy-app"` → `"outDir": "../../dist/apps/qyy-code-lego-app"`

- [ ] **Step 12: 验证应用目录无残留**

Run: `git grep -n "gaoke\|QyyApp\|qyy-app" -- apps/`
Expected: 无输出。

- [ ] **Step 13: Commit**

```bash
git add apps/qyy-code-lego-app
git commit -m "refactor: 应用 qyy-app 重命名为 qyy-code-lego-app 并替换类名/imports"
```

---

### Task 3: env 模板重命名与脱敏

**Files:**
- Rename: `env/qyy-app.env.example` → `env/qyy-code-lego-app.env.example`
- Modify: 重命名后文件内容

- [ ] **Step 1: git mv env 文件**

```bash
git mv env/qyy-app.env.example env/qyy-code-lego-app.env.example
```

- [ ] **Step 2: 替换 env 内容中的 qyy-app 与内网 IP**

在 `env/qyy-code-lego-app.env.example` 中：
- L3 `APP_NAME=qyy-app` → `APP_NAME=qyy-code-lego-app`
- L9 `# APP_LOGGER_CONTEXT=qyy-app` → `# APP_LOGGER_CONTEXT=qyy-code-lego-app`
- L52 `DATABASE_HOST=172.10.10.10` → `DATABASE_HOST=127.0.0.1`
- L63 `REDIS_KEY_PREFIX=qyy-app:` → `REDIS_KEY_PREFIX=qyy-code-lego-app:`
- L67 `KAFKA_CLIENT_ID=qyy-app-kafka` → `KAFKA_CLIENT_ID=qyy-code-lego-app-kafka`
- L69 `KAFKA_GROUP_ID=qyy-app-group` → `KAFKA_GROUP_ID=qyy-code-lego-app-group`
- L82 `RABBIT_QUEUE=qyy-app-queue` → `RABBIT_QUEUE=qyy-code-lego-app-queue`

- [ ] **Step 3: 验证**

Run: `git grep -n "gaoke\|qyy-app\|172.10.10.10" -- env/`
Expected: 无输出。

- [ ] **Step 4: Commit**

```bash
git add env/qyy-code-lego-app.env.example
git commit -m "refactor: env 模板重命名为 qyy-code-lego-app 并脱敏内网 IP"
```

---

### Task 4: 脚本中子模块路径与提示替换

**Files:**
- Modify: `scripts/init-project.js`
- Modify: `scripts/build-monorepo.mjs`
- Modify: `scripts/build-run.mjs`
- Modify: `scripts/templates/init-monorepo.mjs`
- Modify: `scripts/templates/CLAUDE.md`

**Interfaces:**
- Produces: init-project.js 的 `SUBMODULE_URL`/`SUBMODULE_PATH` 指向新 GitHub 地址；build-* 脚本路径用 `@qyy-code-lego`；模板内路径一致。供后续 `pnpm init:project` 子目录模式正确工作。

- [ ] **Step 1: 改 `scripts/init-project.js`**

- L10-L12：
```js
const SUBMODULE_URL =
  'https://github.com/qyy-code-lego/nestjs-stack.git';
const SUBMODULE_PATH = path.join('packages', '@qyy-code-lego', 'nestjs');
```
- L382 错误提示 `请检查 SSH 权限、网络连通性或子模块路径是否已被占用。` → `请检查网络连通性与仓库访问权限，或子模块路径是否已被占用。`（去掉 SSH 字样，因新 URL 为 HTTPS）

- [ ] **Step 2: 改 `scripts/build-monorepo.mjs`**

- L141 `const skillsBase = `node ${serverName}/packages/@gaoke-qyy/nestjs/skills/bin/install-skills.mjs`;` → `@qyy-code-lego`
- L212 `'@gaoke-qyy',` → `'@qyy-code-lego',`

- [ ] **Step 3: 改 `scripts/build-run.mjs`**

- L75 `delete merged['@gaoke-qyy/nestjs'];` → `delete merged['@qyy-code-lego/nestjs'];`
- L135 `'No built applications found in dist/apps. Run a build first, for example: pnpm build:qyy-app'` → `pnpm build:qyy-code-lego-app`
- L152 `'@gaoke-qyy',` → `'@qyy-code-lego',`

- [ ] **Step 4: 改 `scripts/templates/init-monorepo.mjs`**

- L168 `'@gaoke-qyy',` → `'@qyy-code-lego',`
- L199 `'@gaoke-qyy',` → `'@qyy-code-lego',`

- [ ] **Step 5: 改 `scripts/templates/CLAUDE.md`**

将其中的 `@gaoke-qyy` 全部替换为 `@qyy-code-lego`（共 2 处：L63 `__SERVER_DIR__/packages/@gaoke-qyy/nestjs/skills/` 与 L68 install-skills.mjs 命令路径）。结果片段：

```
> __SERVER_DIR__ 端的开发规范已 **Skill 化**，权威源在子模块 `__SERVER_DIR__/packages/@qyy-code-lego/nestjs/skills/`，...
node __SERVER_DIR__/packages/@qyy-code-lego/nestjs/skills/bin/install-skills.mjs --target=claude-code --force
```
文件组织约定中 `packages/@gaoke-qyy/nestjs/` 注释同步改为 `packages/@qyy-code-lego/nestjs/`。

- [ ] **Step 6: 验证脚本无残留**

Run: `git grep -n "gaoke\|build:qyy-app" -- scripts/`
Expected: 无输出。

- [ ] **Step 7: Commit**

```bash
git add scripts/init-project.js scripts/build-monorepo.mjs scripts/build-run.mjs scripts/templates/init-monorepo.mjs scripts/templates/CLAUDE.md
git commit -m "refactor: 脚本中子模块路径/URL 替换为 @qyy-code-lego 与 GitHub 地址"
```

---

### Task 5: 文档替换

**Files:**
- Modify: `README.md`
- Modify: `CLAUDE.md`
- Modify: `.github/copilot-instructions.md`
- Modify: `.agent/rules/implement-rule.md`
- Modify: `.trae/rules/trae-rule.md`
- Modify: `docs/development/intro.md`
- Modify: `docs/development/guide-line.md`

- [ ] **Step 1: 改 `README.md`**

- L1 `# QYY NestJS Template` → `# qyy-code-lego NestJS Template`
- L3 `公司 NestJS Monorepo 通用模板工程。` → `qyy-code-lego NestJS Monorepo 通用模板工程。`
- L5 `packages/@gaoke-qyy/nestjs` → `packages/@qyy-code-lego/nestjs`
- L19 `# 业务应用入口（当前默认 qyy-app）` → `# 业务应用入口（当前默认 qyy-code-lego-app）`
- L21 `├── packages/@gaoke-qyy/nestjs # 公司通用能力子模块` → `├── packages/@qyy-code-lego/nestjs # qyy-code-lego 通用能力子模块`
- L44 `cp env/qyy-app.env.example env/qyy-app.env` → `cp env/qyy-code-lego-app.env.example env/qyy-code-lego-app.env`
- L50 `pnpm dev:qyy-app` → `pnpm dev:qyy-code-lego-app`
- L56 `pnpm dev:qyy-app` → `pnpm dev:qyy-code-lego-app`
- L57 `pnpm build:qyy-app` → `pnpm build:qyy-code-lego-app`
- L67 `沉淀回 @gaoke-qyy/nestjs` → `沉淀回 @qyy-code-lego/nestjs`

- [ ] **Step 2: 改 `CLAUDE.md`**

- L7 `- 当前仓库是公司 NestJS Monorepo 通用模板。` → `- 当前仓库是 qyy-code-lego NestJS Monorepo 通用模板。`
- L8 `- 公共能力通过 git 子模块 packages/@gaoke-qyy/nestjs 提供。` → `packages/@qyy-code-lego/nestjs`

- [ ] **Step 3: 改 `.github/copilot-instructions.md`**

- L14 `- 当前仓库是公司 NestJS 通用模板（Monorepo）。` → `- 当前仓库是 qyy-code-lego NestJS 通用模板（Monorepo）。`
- L15 `packages/@gaoke-qyy/nestjs` → `packages/@qyy-code-lego/nestjs`
- L20 `优先复用 @gaoke-qyy/nestjs/common、@gaoke-qyy/nestjs/core、@gaoke-qyy/nestjs/entities` → 全部 `@qyy-code-lego`

- [ ] **Step 4: 改 `.agent/rules/implement-rule.md`**

- L16 `优先复用 @gaoke-qyy/nestjs 的能力。` → `@qyy-code-lego/nestjs`
- L21 `packages/@gaoke-qyy/nestjs` → `packages/@qyy-code-lego/nestjs`

- [ ] **Step 5: 改 `.trae/rules/trae-rule.md`**

- L14 `- 本仓库是公司 NestJS 模板，不是业务项目。` → `- 本仓库是 qyy-code-lego NestJS 模板，不是业务项目。`
- L15 `packages/@gaoke-qyy/nestjs` → `packages/@qyy-code-lego/nestjs`

- [ ] **Step 6: 改 `docs/development/intro.md`**

- L9 链接 `[packages/@gaoke-qyy/nestjs/docs/development/intro.md](../../packages/@gaoke-qyy/nestjs/docs/development/intro.md)` → 全部 `packages/@qyy-code-lego/nestjs`

- [ ] **Step 7: 改 `docs/development/guide-line.md`**

- L9 链接 `[packages/@gaoke-qyy/nestjs/docs/development/guide-line.md](../../packages/@gaoke-qyy/nestjs/docs/development/guide-line.md)` → 全部 `packages/@qyy-code-lego/nestjs`

- [ ] **Step 8: 验证文档无残留**

Run: `git grep -n "gaoke\|公司" -- README.md CLAUDE.md .github/copilot-instructions.md .agent/rules/implement-rule.md .trae/rules/trae-rule.md docs/development/`
Expected: 无输出。

- [ ] **Step 9: Commit**

```bash
git add README.md CLAUDE.md .github/copilot-instructions.md .agent/rules/implement-rule.md .trae/rules/trae-rule.md docs/development/intro.md docs/development/guide-line.md
git commit -m "docs: 替换公司字眼为 qyy-code-lego 并更新子模块路径引用"
```

---

### Task 6: 全局残留扫描、git 迁移与构建验证、推送

**Files:** 无文件改动（除 pnpm-lock.yaml 自动重生成）

- [ ] **Step 1: 全仓库残留扫描（排除 spec/plan 文档与锁文件）**

Run: `git grep -n "gaoke" -- . ':(exclude)docs/superpowers' ':(exclude)pnpm-lock.yaml'`
Expected: 无输出。若有残留，回到对应任务修正。

- [ ] **Step 2: 更新 git remote origin**

```bash
git remote set-url origin https://github.com/qyy-code-lego/nestjs-starter.git
git remote -v
```
Expected: origin 显示新 GitHub URL（fetch/push）。

- [ ] **Step 3: 子模块重连（拉取已改名的 @qyy-code-lego/nestjs）**

```bash
git submodule sync
git submodule update --init --remote --recursive
```
Expected: 子模块从 `github.com/qyy-code-lego/nestjs-stack` 检出到 `packages/@qyy-code-lego/nestjs/`，目录非空。

验证：`git submodule status` 显示新 URL 对应 commit，且 `ls packages/@qyy-code-lego/nestjs/package.json` 存在，其 `name` 为 `@qyy-code-lego/nestjs`。

- [ ] **Step 4: 重新安装依赖（重生成 pnpm-lock.yaml）**

```bash
pnpm install
```
Expected: 成功，workspace link 指向 `@qyy-code-lego/nestjs`，无 `@gaoke-qyy` 残留。
验证：`git grep -n "gaoke" -- pnpm-lock.yaml` 无输出。

- [ ] **Step 5: 构建验证**

```bash
pnpm build:qyy-code-lego-app
```
Expected: 构建成功，`dist/apps/qyy-code-lego-app/main.js` 生成。

- [ ] **Step 6: 单元测试验证（可选但推荐）**

```bash
pnpm test
```
Expected: `QyyCodeLegoAppController` 测试通过。

- [ ] **Step 7: 登记子模块新 commit**

子模块在 Step 3 拉到新 commit 后，主仓库需登记指针：
```bash
git add packages/@qyy-code-lego/nestjs
git status   # 确认有 submodule 指针变更
```
若 `pnpm install` 或 build 触发了 pnpm-lock.yaml 变更，一并 add：
```bash
git add pnpm-lock.yaml
```

- [ ] **Step 8: 提交迁移收尾**

```bash
git commit -m "chore: 迁移至 GitHub 并登记子模块新指针与锁文件"
```

- [ ] **Step 9: 推送到 GitHub**

GitHub 仓库 `qyy-code-lego/nestjs-starter` 已由用户建好（空仓库）：
```bash
git push -u origin main
```
Expected: 推送成功。

- [ ] **Step 10: 最终全局验证**

```bash
git grep -n "gaoke" -- . ':(exclude)docs/superpowers'
git remote -v
git submodule status
```
Expected: 无 gaoke 残留；remote 为 GitHub；子模块指向 nestjs-stack。

---

## Self-Review 结论

- **Spec coverage**：spec 第 3 节所有受影响文件均落入 Task 1-5；spec 第 4 节 git 迁移步骤落入 Task 6；spec 第 5 节验证落入 Task 6 Step 1/5/10。无遗漏。
- **Placeholder scan**：无 TBD/TODO；每步给出确切字符串。
- **Type consistency**：`QyyCodeLegoAppModule/Controller/Service` 类名、`qyyCodeLegoAppController` 变量名在各文件间一致；nest-cli project 名 `qyy-code-lego-app` 与 package.json `build:qyy-code-lego-app` script、`nest build qyy-code-lego-app` 一致；tsconfig.app.json outDir `dist/apps/qyy-code-lego-app` 与 build-run.mjs `dist/apps/<projectName>/main.js` 推导一致。
- **附加发现已纳入**：`tsconfig.app.json` 的 outDir（spec 未列）已纳入 Task 2 Step 11；`nest-cli.json` sourceRoot 笔误修正已纳入 Task 1 Step 6。
