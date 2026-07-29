---
trigger: always_on
---

# Implementation Rules

本文件用于约束 Agent 在本模板工程中的实现行为。

## 1. 先读文档再动代码

在实现或重构前，必须先阅读：

- [docs/development/intro.md](../../docs/development/intro.md)
- [docs/development/guide-line.md](../../docs/development/guide-line.md)

禁止绕开现有基础设施自行造轮子，优先复用 `@qyy-code-lego/nestjs` 的能力。

## 2. 工程约束

- 本工程为 NestJS Monorepo 模板，业务入口在 `apps/`，共享代码在 `libs/`。
- 基础能力通过 git 子模块目录 `packages/@qyy-code-lego/nestjs` 提供。
- 优先保持模板通用性，不引入具体业务耦合。

## 3. 开发行为约束

- 只实现当前需求范围，不扩展无关功能。
- 新增代码默认遵循 ESLint 与 Prettier。
- 方案优先简单、可维护。
- 非用户明确要求时，不强制补自动化测试。

## 4. 文档与输出

- 规则、计划与说明优先使用中文。
- 修改后同步更新相关文档（README 或 `docs/development`）。

## This Rule

Self-reference: `.agent/rules/implement-rule.md`
