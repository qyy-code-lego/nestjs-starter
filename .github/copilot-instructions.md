# Implementation Rules

本文件用于指导 GitHub Copilot 在当前仓库进行实现与修改。

## 1. 核心参考文档

在编写代码前先阅读：

- [docs/development/intro.md](../docs/development/intro.md)
- [docs/development/guide-line.md](../docs/development/guide-line.md)

## 2. 工程定位

- 当前仓库是 qyy-code-lego NestJS 通用模板（Monorepo）。
- 通过 `packages/@qyy-code-lego/nestjs` 子模块复用公共能力。
- 默认以“模板可复用”为第一优先级，避免写死业务场景。

## 3. 实现原则

- 优先复用 `@qyy-code-lego/nestjs/common`、`@qyy-code-lego/nestjs/core`、`@qyy-code-lego/nestjs/entities`。
- 保持改动最小化，避免无关重构。
- 新增逻辑遵循 TypeScript + NestJS 最佳实践与现有 lint 规范。
- 未明确要求时，不额外创建演示代码或大段样例。

## 4. 工具使用

当涉及 NestJS 或第三方库能力边界时，优先使用 `context7` 获取文档后再实现。

## This Rule

Self-reference: `.github/copilot-instructions.md`
