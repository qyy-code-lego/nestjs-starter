#!/usr/bin/env node

/**
 * Monorepo 初始化脚本（幂等可重复执行）
 *
 * 职责：
 *   1. 拉取 / 更新 git 子模块
 *   2. 创建 skill 使用统计目录与实时汇总脚本
 *   3. 在根目录与各端工程目录执行 pnpm install
 *   4. 安装 AI Skills 到根目录（来源：server 子模块）
 *   5. 维护 AI 指引文档软连接（AGENTS.md / copilot / agent / trae）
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
const DEBUG_PORT_OFFSET = 10;

// pnpm v9+ 需要显式声明允许执行构建脚本的包，否则报 ERR_PNPM_IGNORED_BUILDS
const APPROVED_BUILD_DEPS = ['@nestjs/core', 'msgpackr-extract', 'unrs-resolver'];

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

/**
 * 在工作区目录的 pnpm 配置中预设 allowBuilds，防止 ERR_PNPM_IGNORED_BUILDS 中断安装。
 * - 若有 pnpm-workspace.yaml：在 allowBuilds 节点下写入各包
 * - 否则：写入 package.json 的 pnpm.onlyBuiltDependencies
 */
async function ensureAllowBuilds(workspaceCwd, label) {
  const yamlPath = path.join(workspaceCwd, 'pnpm-workspace.yaml');

  if (await fileExists(yamlPath)) {
    let content = await fs.readFile(yamlPath, 'utf8');
    const missing = APPROVED_BUILD_DEPS.filter((dep) => {
      const key = dep.startsWith('@') ? `'${dep}'` : dep;
      return !content.includes(`${key}:`) && !content.includes(`"${dep}":`);
    });

    if (missing.length === 0) {
      console.log(`- ↷ ${label} pnpm-workspace.yaml allowBuilds 已配置`);
      return;
    }

    const lines = content.trimEnd().split('\n');
    const sectionIdx = lines.findIndex((l) => l.trim() === 'allowBuilds:');

    if (sectionIdx === -1) {
      lines.push('', 'allowBuilds:');
      for (const dep of missing) {
        const key = dep.startsWith('@') ? `'${dep}'` : dep;
        lines.push(`  ${key}: true`);
      }
    } else {
      let insertAt = sectionIdx + 1;
      for (const dep of missing) {
        const key = dep.startsWith('@') ? `'${dep}'` : dep;
        lines.splice(insertAt, 0, `  ${key}: true`);
        insertAt++;
      }
    }

    await fs.writeFile(yamlPath, lines.join('\n') + '\n', 'utf8');
    console.log(`- ✓ ${label} pnpm-workspace.yaml 已添加 allowBuilds`);
    return;
  }

  const pkgPath = path.join(workspaceCwd, 'package.json');
  if (!(await fileExists(pkgPath))) return;

  const raw = await fs.readFile(pkgPath, 'utf8');
  const pkg = JSON.parse(raw);
  const existing = pkg.pnpm?.onlyBuiltDependencies ?? [];
  const missing = APPROVED_BUILD_DEPS.filter((dep) => !existing.includes(dep));

  if (missing.length === 0) {
    console.log(`- ↷ ${label} package.json pnpm.onlyBuiltDependencies 已配置`);
    return;
  }

  pkg.pnpm = { ...(pkg.pnpm ?? {}), onlyBuiltDependencies: [...existing, ...missing].sort() };
  await fs.writeFile(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
  console.log(`- ✓ ${label} package.json 已添加 pnpm.onlyBuiltDependencies`);
}

async function ensureAllWorkspacesAllowBuilds(targets) {
  console.log('\n>>> 预设各工作区 pnpm 构建脚本白名单（allowBuilds）');
  for (const target of targets) {
    await ensureAllowBuilds(target.cwd, target.name);
  }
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
    '@qyy-code-lego',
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

async function setupSkillUsageTracking() {
  console.log('\n>>> 准备 Skill 使用统计目录与实时汇总脚本');

  const usageDir = path.join(repoRoot, 'skills-usage');
  const sessionsDir = path.join(usageDir, 'sessions');
  const keepFile = path.join(sessionsDir, '.gitkeep');
  const targetScript = path.join(usageDir, 'total.mjs');
  const sourceScript = path.join(
    repoRoot,
    SERVER_DIR_NAME,
    'packages',
    '@qyy-code-lego',
    'nestjs',
    'skills',
    'atomic',
    'skill-usage-tracking',
    'scripts',
    'total.mjs',
  );

  await fs.mkdir(sessionsDir, { recursive: true });
  if (!existsSync(keepFile)) {
    await fs.writeFile(keepFile, '', 'utf8');
  }
  console.log('- ✓ skills-usage/sessions/.gitkeep');

  if (existsSync(sourceScript)) {
    await fs.copyFile(sourceScript, targetScript);
    console.log('- ✓ skills-usage/total.mjs');
  } else {
    console.warn(
      `- ⚠️ 未找到 ${path.relative(repoRoot, sourceScript)}，跳过 skills-usage/total.mjs 复制`,
    );
  }

  const deprecatedTotalJson = path.join(usageDir, 'total.json');
  if (existsSync(deprecatedTotalJson)) {
    console.warn('- ⚠️ skills-usage/total.json 已废弃，init 不再创建或维护该文件');
  }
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

/**
 * 同步 server/env/*.env.example → *.env：
 *   - 若 *.env 已存在，跳过
 *   - 否则按原样复制一份，供本地启动使用
 */
async function syncServerEnvFiles() {
  console.log('\n>>> 同步 server/env 文件（example → env，已有则跳过）');
  const envDir = path.join(repoRoot, SERVER_DIR_NAME, 'env');
  if (!(await dirExists(envDir))) {
    console.warn(`- ⚠️ ${path.relative(repoRoot, envDir)} 不存在，跳过`);
    return;
  }

  const entries = await fs.readdir(envDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!entry.name.endsWith('.env.example')) continue;

    const targetName = entry.name.replace(/\.env\.example$/, '.env');
    const targetPath = path.join(envDir, targetName);
    if (await fileExists(targetPath)) {
      console.log(`- ↷ ${targetName} 已存在，跳过`);
      continue;
    }
    await fs.copyFile(path.join(envDir, entry.name), targetPath);
    console.log(`- ✓ ${targetName} ← ${entry.name}`);
  }
}

/**
 * 按 server/env/*.env.example 推导 app 列表：
 *   - appName = basename 去掉 .env.example 后缀
 *   - port    = example 内 PORT 值
 *   - debugPort = port + DEBUG_PORT_OFFSET
 */
async function discoverServerApps() {
  const envDir = path.join(repoRoot, SERVER_DIR_NAME, 'env');
  if (!(await dirExists(envDir))) return [];

  const entries = await fs.readdir(envDir, { withFileTypes: true });
  const apps = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!entry.name.endsWith('.env.example')) continue;

    const appName = entry.name.replace(/\.env\.example$/, '');
    const content = await fs.readFile(path.join(envDir, entry.name), 'utf8');
    const portMatch = content.match(/^\s*PORT\s*=\s*(\d+)\s*$/m);
    if (!portMatch) {
      console.warn(`- ⚠️ ${entry.name} 未找到 PORT，跳过该 app`);
      continue;
    }
    const port = parseInt(portMatch[1], 10);
    apps.push({ appName, port, debugPort: port + DEBUG_PORT_OFFSET });
  }
  apps.sort((a, b) => a.appName.localeCompare(b.appName));
  return apps;
}

function capitalize(s) {
  return s.length === 0 ? s : s[0].toUpperCase() + s.slice(1);
}

/**
 * 覆盖式生成根目录 .vscode/launch.json，
 * 每个 server app 一个 attach 配置（port = PORT + 10）。
 */
async function writeLaunchJson(apps) {
  console.log('\n>>> 生成 .vscode/launch.json');
  const launchPath = path.join(repoRoot, '.vscode', 'launch.json');
  await fs.mkdir(path.dirname(launchPath), { recursive: true });

  const configurations = apps.map((app) => ({
    type: 'node',
    request: 'attach',
    name: `Debug Attach ${capitalize(app.appName)}`,
    port: app.debugPort,
    restart: true,
  }));

  const launch = { version: '0.2.0', configurations };
  await fs.writeFile(launchPath, JSON.stringify(launch, null, 2) + '\n');
  console.log(`- ✓ 已写入 ${path.relative(repoRoot, launchPath)}（${apps.length} 个 app）`);
}

/**
 * 把 server/package.json 的 dev:<appName> 脚本对齐到
 * `nest start <appName> --debug <PORT+10> --watch`。
 */
async function updateServerDevScripts(apps) {
  console.log('\n>>> 同步 server/package.json dev:* 脚本调试端口');
  const pkgPath = path.join(repoRoot, SERVER_DIR_NAME, 'package.json');
  if (!(await fileExists(pkgPath))) {
    console.warn(`- ⚠️ ${path.relative(repoRoot, pkgPath)} 不存在，跳过`);
    return;
  }

  const pkgRaw = await fs.readFile(pkgPath, 'utf8');
  const pkg = JSON.parse(pkgRaw);
  pkg.scripts = pkg.scripts || {};

  let changed = false;
  for (const app of apps) {
    const key = `dev:${app.appName}`;
    const expected = `nest start ${app.appName} --debug ${app.debugPort} --watch`;
    if (pkg.scripts[key] !== expected) {
      pkg.scripts[key] = expected;
      console.log(`- ✓ ${key} → --debug ${app.debugPort}`);
      changed = true;
    } else {
      console.log(`- ↷ ${key} 已对齐 (--debug ${app.debugPort})`);
    }
  }

  if (changed) {
    await fs.writeFile(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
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

  await setupSkillUsageTracking();

  const targets = await discoverWorkspaces();
  console.log('\n>>> 已识别的工作区:');
  for (const t of targets) {
    console.log(`  - ${t.name} (${path.relative(repoRoot, t.cwd) || '.'})`);
  }

  await ensureAllWorkspacesAllowBuilds(targets);
  await installAllWorkspaces(targets);
  installAISkills();
  await setupAIGuidanceCopies();

  await syncServerEnvFiles();
  const serverApps = await discoverServerApps();
  if (serverApps.length > 0) {
    await updateServerDevScripts(serverApps);
    await writeLaunchJson(serverApps);
  } else {
    console.log('\n>>> 未发现 server app（缺少 server/env/*.env.example），跳过 launch/dev 同步');
  }

  console.log('\n✅ Monorepo 初始化完成。');
}

main().catch((error) => {
  console.error(error?.stack ?? error);
  process.exit(1);
});
