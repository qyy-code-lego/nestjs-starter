# qyy-code-lego NestJS Template

qyy-code-lego NestJS Monorepo 通用模板工程。

当前仓库通过 git 子模块复用 `packages/@qyy-code-lego/nestjs` 中的通用能力（`core/common/entities`），并在 `apps/` 下承载实际应用装配。

## 文档入口

- [项目介绍](docs/development/intro.md)
- [开发规范](docs/development/guide-line.md)
- [Copilot 规则](.github/copilot-instructions.md)
- [Antigravity 规则](.agent/rules/implement-rule.md)
- [Trae 规则](.trae/rules/trae-rule.md)

## 工程结构

```text
.
├── apps/                      # 业务应用入口（当前默认 qyy-code-lego-app）
├── libs/                      # 当前仓库内共享代码
├── packages/@qyy-code-lego/nestjs # qyy-code-lego 通用能力子模块
├── env/                       # 各应用环境变量模板
├── docs/development/          # 架构与开发规范
└── public                     # 公共资源,不随代码编译和运行入进程
```

## 快速开始

1) 拉取子模块

```bash
git submodule update --init --recursive
```

2) 安装依赖

```bash
pnpm install
```

3) 初始化环境变量

```bash
cp env/qyy-code-lego-app.env.example env/qyy-code-lego-app.env
```

4) 启动开发环境

```bash
pnpm dev:qyy-code-lego-app
```

## 常用命令

```bash
pnpm dev:qyy-code-lego-app
pnpm build:qyy-code-lego-app
pnpm lint
pnpm format
pnpm test
pnpm test:e2e
```

## 模板使用建议

- 新业务应用：在 `apps/` 下新增 app，并复用子模块能力。
- 通用业务能力：放在当前仓库 `libs/` 或沉淀回 `@qyy-code-lego/nestjs`。
- 避免在模板层写死业务流程，优先配置化与模块化。
