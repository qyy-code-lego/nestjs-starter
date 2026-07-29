# CLAUDE.md

本文件定义 Claude Code 在当前仓库中的协作约束。

## 项目定位

- 当前仓库是 qyy-code-lego NestJS Monorepo 通用模板。
- 公共能力通过 git 子模块 `packages/@qyy-code-lego/nestjs` 提供。
- 本仓库主要负责业务应用装配、配置和二次扩展。

## 工作原则

1. 实现前先阅读：
   - `docs/development/intro.md`
   - `docs/development/guide-line.md`
2. 优先复用子模块能力，不自行重复实现基础设施。
3. 方案优先最小改动与可维护性。
4. 非明确要求时，不新增无关测试与示例代码。
5. 文档和计划默认使用中文。

## 代码风格

- 遵循仓库 ESLint / Prettier 规范。
- 采用 NestJS 官方推荐模式（Module/Controller/Service 分层）。
- 保持模板中立性，避免固化具体业务语义。
