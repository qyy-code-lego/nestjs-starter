# Implementation Rules

本文件用于指导 Trae 在本仓库进行代码实现时的行为。

## 1. 先读开发文档

实现前必须先阅读：

- [docs/development/intro.md](../../docs/development/intro.md)
- [docs/development/guide-line.md](../../docs/development/guide-line.md)

## 2. 模板工程约束

- 本仓库是 qyy-code-lego NestJS 模板，不是业务项目。
- 公共能力来自 `packages/@qyy-code-lego/nestjs` 子模块。
- 保持方案通用，不引入业务耦合命名和流程。

## 3. 实现规范

- 优先复用已有模块，不重复实现通用能力。
- 仅处理用户要求范围内的改动。
- 代码遵循 ESLint，优先简洁实现。
- 未明确要求时，不新增自动化测试。

## 4. 输出规范

- Plan 和说明优先使用中文。
- 涉及 NestJS/依赖细节时，优先查 `context7`。

## This Rule

Self-reference: `.trae/rules/trae-rule.md`
