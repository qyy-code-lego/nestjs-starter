#!/usr/bin/env node

/**
 * Monorepo 初始化脚本（幂等可重复执行）
 *
 * 职责：
 *   1. 拉取 / 更新 git 子模块
 *   2. 在根目录与各端工程目录执行 pnpm install
 *   3. 安装 AI Skills 到根目录（来源：server 子模块）
 *   4. 维护 AI 指引文档软连接（AGENTS.md / copilot / agent / trae）
 *
 * 由 scripts/build-monorepo.mjs 从模板项目拷贝而来，模板地址：
 *   qyy-nestjs-boilerplate/scripts/templates/init-monorepo.mjs
 */

import { spawnSync } from 'node:child_process';
import { promises as fs, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const SERVER_DIR_NAME = '__SERVER_DIR__';

function runCommand(command, args, cwd, label) {
  console.log(`\n>>> ${label}`);
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

async function dirExists(dirPath) {
  try {
    const stat = await fs.stat(dirPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * 扫描 monorepo 根目录，找出所有需要 pnpm install 的工作区：
 *   - 根目录本身
 *   - 任何包含 package.json 的一级子目录（排除 node_modules / packages / .* 等）
 */
async function discoverWorkspaces() {
  const targets = [{ name: 'root', cwd: repoRoot }];
  const entries = await fs.readdir(repoRoot, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('.')) continue;
    if (entry.name === 'node_modules') continue;
    if (entry.name === 'packages') continue;
    if (entry.name === 'scripts') continue;

    const pkgPath = path.join(repoRoot, entry.name, 'package.json');
    if (await fileExists(pkgPath)) {
      targets.push({ name: entry.name, cwd: path.join(repoRoot, entry.name) });
    }
  }

  return targets;
}

async function installAllWorkspaces(targets) {
  for (const target of targets) {
    runCommand('pnpm', ['install'], target.cwd, `执行 ${target.name} pnpm install`);
  }
}

function installAISkills() {
  console.log('\n>>> 安装 AI Skills (全部 agent 类型)');

  const skillsScript = path.join(
    repoRoot,
    SERVER_DIR_NAME,
    'packages',
    '@gaoke-qyy',
    'nestjs',
    'skills',
    'bin',
    'install-skills.mjs',
  );

  if (!existsSync(skillsScript)) {
    console.warn(`- ⚠️ Skills 脚本未找到: ${skillsScript}（可能子模块未初始化）`);
    return;
  }

  runCommand(
    'node',
    [skillsScript, '--target=all', '--force'],
    repoRoot,
    '安装 Skill 库到各 agent 目录',
  );
}

async function setupAIGuidanceCopies() {
  console.log('\n>>> 维护 AI 指引文档（复制 CLAUDE.md，已 gitignore，幂等覆盖）');

  const source = path.join(repoRoot, 'CLAUDE.md');
  if (!existsSync(source)) {
    console.warn(`- ⚠️ 未找到 ${source}，跳过 AI 指引文档维护`);
    return;
  }

  const copies = [
    { dest: path.join(repoRoot, 'AGENTS.md'), label: 'AGENTS.md' },
    {
      dest: path.join(repoRoot, '.github', 'copilot-instructions.md'),
      label: '.github/copilot-instructions.md',
    },
    {
      dest: path.join(repoRoot, '.agent', 'rules', 'implement-rule.md'),
      label: '.agent/rules/implement-rule.md',
    },
    {
      dest: path.join(repoRoot, '.trae', 'rules', 'implement-rule.md'),
      label: '.trae/rules/implement-rule.md',
    },
  ];

  for (const { dest, label } of copies) {
    try {
      await fs.mkdir(path.dirname(dest), { recursive: true });
      // 清理可能残留的旧软连接或文件，再覆盖写入实体副本
      const lstat = await fs.lstat(dest).catch(() => null);
      if (lstat) {
        await fs.unlink(dest);
      }
      await fs.copyFile(source, dest);
      console.log(`- ✓ ${label}`);
    } catch (error) {
      console.error(`- ✗ ${label} 写入失败: ${error.message}`);
    }
  }
}

async function main() {
  runCommand(
    'git',
    ['submodule', 'update', '--init', '--recursive'],
    repoRoot,
    '拉取 / 更新 Git 子模块',
  );

  const serverDir = path.join(repoRoot, SERVER_DIR_NAME);
  if (!(await dirExists(serverDir))) {
    console.warn(`\n⚠️ 未找到 ${SERVER_DIR_NAME}/ 目录，跳过 server 相关步骤`);
  }

  const targets = await discoverWorkspaces();
  console.log('\n>>> 已识别的工作区:');
  for (const t of targets) {
    console.log(`  - ${t.name} (${path.relative(repoRoot, t.cwd) || '.'})`);
  }

  await installAllWorkspaces(targets);
  installAISkills();
  await setupAIGuidanceCopies();

  console.log('\n✅ Monorepo 初始化完成。');
}

main().catch((error) => {
  console.error(error?.stack ?? error);
  process.exit(1);
});
