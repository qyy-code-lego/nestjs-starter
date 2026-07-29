# CLAUDE.md - AI 协作指引

本文件定义 Claude Code 或其他 AI agent 在本仓库中的协作框架。本仓库采用 **Monorepo 结构**，集成多端工程代码。

## 工程规则

### 1. 端工程识别与规则引用

当开始工作前，**必须先识别当前的工作端**。

| 工作端 | 位置 | 规则引用 | 说明 |
|--------|------|--------|------|
| **__SERVER_DIR__** | `./__SERVER_DIR__/` | [CLAUDE.md](./__SERVER_DIR__/CLAUDE.md) | 后端 API 服务（NestJS Monorepo） |

后续新增的前端 / 移动端 / 工具端，请在本表追加一行，并在该端目录补充对应的 `CLAUDE.md`。

### 2. 规则继承与优先级

- **单一权威源**：本文件（根 `CLAUDE.md`）是统一的 AI 协作规范权威源。
- **复制副本机制**：`AGENTS.md`、`.github/copilot-instructions.md`、`.agent/rules/implement-rule.md`、`.trae/rules/implement-rule.md` 均通过复制副本指向本文件，避免规则碎片化。
- **安装与维护**：通过 `scripts/init-monorepo.mjs` 自动维护复制副本和 skill 安装，**幂等**可重复执行。
- **端内补充规则**：各端可在自身 `CLAUDE.md` 中定义特定约束，作为根规则的补充。

工作流程：

1. 阅读本文件了解全局框架
2. 进入具体工作端目录
3. 如有需要，再阅读该端的 `CLAUDE.md` 获取补充规则
4. 以根目录规则为主，结合端内补充规则执行工作

### 3. 全局通用规则

所有工程端共同遵循：

1. **文档规范**
   - 所有文档使用中文编写
   - Markdown 格式，符合各端的格式规范

2. **实现前阅读**
   - 工作前务必阅读所在端的开发文档（通常位于 `<端>/docs/development/`）

3. **可维护性优先**
   - 方案优先最小改动
   - 代码遵循所在端的代码风格和规范

4. **避免重复实现**
   - 优先复用已有的公共能力
   - 跨端共用代码应放在统一的共享位置

5. **编码校验**
   - 每次完成编码后执行所在端的 `pnpm lint` 与 `pnpm build`，确保不报错

6. **Skill 使用统计（默认启用）**
   - 每次完成主要编码任务后，**默认执行 `skill-usage-tracking` skill**，记录本次会话使用的 skill 及触发次数
   - 会话数据只写入项目根目录 `skills-usage/sessions/`，用于持续演进 skill 体系
   - 需要查看汇总时运行 `node skills-usage/total.mjs`，不要创建或维护 `skills-usage/total.json`
   - 如果用户在会话开始时明确说明"忽略 skill 统计"，则跳过本次记录

## 后端工程 (__SERVER_DIR__)

当工作范围在 `__SERVER_DIR__/` 目录时，先遵循根目录规则，再参考 [__SERVER_DIR__/CLAUDE.md](./__SERVER_DIR__/CLAUDE.md) 获取 __SERVER_DIR__ 特定补充说明。

> __SERVER_DIR__ 端的开发规范已 **Skill 化**，权威源在子模块 `__SERVER_DIR__/packages/@qyy-code-lego/nestjs/skills/`，本仓库通过 `scripts/init-monorepo.mjs` 自动安装到根目录 `.claude/`。Agent 进入 __SERVER_DIR__ 任务时，应按关键词匹配 `.claude/skills/` 下的 skill 阅读。

子模块更新后重新安装 skill：

```bash
node __SERVER_DIR__/packages/@qyy-code-lego/nestjs/skills/bin/install-skills.mjs --target=claude-code --force
```

或直接重跑 `pnpm init:monorepo`。

## 扩展端工程集成（模板）

新增端工程时，请在该端目录创建 `CLAUDE.md`：

```markdown
# CLAUDE.md - [工程端名称]

本工程遵循上级 [CLAUDE.md](../CLAUDE.md) 的通用规则，以下为本端补充约束。

## 项目定位

- 简要描述该工程端的角色和定位

## 工作原则

1. 实现前阅读相关文档
2. ...

## 代码风格

- ...
```

然后在本文件《工程规则》表格中追加该端的行记录，并在 `scripts/init-monorepo.mjs` 中确认 pnpm install 会扫描到该端。

## 文件组织约定

```
<monorepo-root>/
├── README.md
├── CLAUDE.md                            # 本文件（统一 AI 指引权威源）
├── package.json                         # 由 build-monorepo.mjs 生成与维护
├── pnpm-workspace.yaml
├── scripts/
│   └── init-monorepo.mjs                # 初始化脚本（维护复制副本 + 安装 skill + usage tracking）
├── skills-usage/
│   ├── total.mjs                        # 实时汇总 sessions 的只读脚本
│   └── sessions/                        # 每次会话一个 JSON 文件
├── .claude/skills/                      # 已安装的 skill（init-monorepo 安装，已 gitignore）
├── AGENTS.md                            # → 复制副本 CLAUDE.md（已 gitignore）
├── .github/copilot-instructions.md      # → 复制副本 CLAUDE.md（已 gitignore）
├── .agent/rules/implement-rule.md       # → 复制副本 CLAUDE.md（已 gitignore）
├── .trae/rules/implement-rule.md        # → 复制副本 CLAUDE.md（已 gitignore）
└── __SERVER_DIR__/
    ├── CLAUDE.md
    ├── packages/@qyy-code-lego/nestjs/      # 子模块（skill 权威源）
    └── ...
```

## 总结

- **识别工作端** → **先遵循根目录规则** → **必要时查阅端内 CLAUDE.md 补充说明**
- AI 指引复制副本与 skill 文件均由 `scripts/init-monorepo.mjs` 幂等维护，**不纳入 git**
