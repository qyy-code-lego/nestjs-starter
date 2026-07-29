#!/usr/bin/env node

/**
 * build-monorepo.mjs
 *
 * 将 monorepo 的"通用骨架"物化到目标根目录：
 *   1. 拷贝 templates/CLAUDE.md → <root>/CLAUDE.md
 *   2. 拷贝 templates/init-monorepo.mjs → <root>/scripts/init-monorepo.mjs
 *   3. 扫描根目录下所有含 package.json 的一级子目录（除 server / node_modules / packages），
 *      据此推断各端 dev 脚本
 *   4. 生成 / 合并 <root>/package.json（含 typescript 最新版、init/skills/dev 脚本）
 *   5. 生成 / 合并 <root>/pnpm-workspace.yaml
 *   6. 创建 skills-usage/sessions 与实时汇总脚本
 *   7. 合并 templates/monorepo.gitignore 到 <root>/.gitignore
 *
 * 仅由 scripts/init-project.js 在 --sub-folder 模式末端调用。
 *
 * 用法：
 *   node scripts/build-monorepo.mjs --root <绝对路径> [--server <子目录名>]
 */

import { spawnSync } from 'node:child_process';
import { promises as fs, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = path.join(__dirname, 'templates');

function parseArgs(argv) {
  const result = { root: '', server: 'server' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--root') {
      result.root = argv[++i] || '';
    } else if (arg.startsWith('--root=')) {
      result.root = arg.slice('--root='.length);
    } else if (arg === '--server') {
      result.server = argv[++i] || 'server';
    } else if (arg.startsWith('--server=')) {
      result.server = arg.slice('--server='.length);
    } else if (arg === '-h' || arg === '--help') {
      result.help = true;
    }
  }
  return result;
}

function printHelp() {
  console.log(`用法:
  node scripts/build-monorepo.mjs --root <绝对路径> [--server <子目录名>]

参数:
  --root    monorepo 根目录绝对路径（必填）
  --server  server 子目录名（默认: server）`);
}

async function fileExists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function readJsonIfExists(p) {
  if (!(await fileExists(p))) return null;
  const raw = await fs.readFile(p, 'utf8');
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function readTextIfExists(p) {
  if (!(await fileExists(p))) return '';
  return fs.readFile(p, 'utf8');
}

function getLatestVersion(pkgName) {
  const res = spawnSync('npm', ['view', pkgName, 'version'], { encoding: 'utf8' });
  if (res.status === 0) {
    const v = (res.stdout || '').trim();
    if (v) return `^${v}`;
  }
  return null;
}

async function discoverFrontendDirs(root, serverName) {
  const found = [];
  const entries = await fs.readdir(root, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('.')) continue;
    if (entry.name === 'node_modules' || entry.name === 'packages' || entry.name === 'scripts') continue;
    if (entry.name === serverName) continue;
    const pkgPath = path.join(root, entry.name, 'package.json');
    const pkg = await readJsonIfExists(pkgPath);
    if (!pkg) continue;
    found.push({ name: entry.name, pkg });
  }
  return found;
}

function pickDevScript(scripts) {
  if (!scripts) return null;
  const candidates = ['dev', 'dev:h5', 'dev:web', 'start', 'serve'];
  for (const c of candidates) {
    if (scripts[c]) return c;
  }
  return null;
}

async function buildRootPackageJson(root, serverName, frontends) {
  const existingPath = path.join(root, 'package.json');
  const existing = (await readJsonIfExists(existingPath)) || {};

  const serverPkg = await readJsonIfExists(path.join(root, serverName, 'package.json'));
  const serverScripts = serverPkg?.scripts || {};

  // 1. server dev scripts: 透传所有 dev:* 形式
  const serverDevScripts = {};
  for (const [k, _v] of Object.entries(serverScripts)) {
    if (k.startsWith('dev:')) {
      serverDevScripts[`dev:${serverName}:${k.slice('dev:'.length)}`] = `cd ${serverName} && pnpm ${k}`;
    }
  }

  // 2. frontend dev scripts: 扫描每个前端 package.json 推断
  const frontendDevScripts = {};
  for (const fe of frontends) {
    const dev = pickDevScript(fe.pkg.scripts);
    if (dev) {
      frontendDevScripts[`dev:frontend:${fe.name}`] = `cd ${fe.name} && pnpm ${dev}`;
    }
  }

  // 3. skills 脚本（统一指向 server 子模块）
  const skillsBase = `node ${serverName}/packages/@qyy-code-lego/nestjs/skills/bin/install-skills.mjs`;
  const skillsScripts = {
    'skills:install': `${skillsBase} --target=all --force`,
    'skills:install:claude': `${skillsBase} --target=claude-code --force`,
    'skills:install:copilot': `${skillsBase} --target=copilot --force`,
    'skills:install:gemini': `${skillsBase} --target=gemini --force`,
    'skills:install:codex': `${skillsBase} --target=codex --force`,
    'skills:install:trae': `${skillsBase} --target=trae --force`,
  };

  const tsVersion = getLatestVersion('typescript') || '^5.6.0';

  const merged = {
    name: existing.name || path.basename(root),
    version: existing.version || '1.0.0',
    private: true,
    description: existing.description || 'Monorepo root (managed by build-monorepo.mjs)',
    type: existing.type || 'commonjs',
    scripts: {
      ...(existing.scripts || {}),
      'init:monorepo': 'node scripts/init-monorepo.mjs',
      ...skillsScripts,
      ...serverDevScripts,
      ...frontendDevScripts,
    },
    devDependencies: {
      ...(existing.devDependencies || {}),
      typescript: tsVersion,
    },
  };

  // 保留其他用户已定义字段
  for (const [k, v] of Object.entries(existing)) {
    if (!(k in merged)) merged[k] = v;
  }

  await fs.writeFile(existingPath, JSON.stringify(merged, null, 2) + '\n', 'utf8');
  console.log(`- ✓ ${path.relative(root, existingPath)}`);
}

async function mergeGitignore(root) {
  const target = path.join(root, '.gitignore');
  const templateChunk = await fs.readFile(path.join(TEMPLATES_DIR, 'monorepo.gitignore'), 'utf8');
  const existing = await readTextIfExists(target);

  const markerStart = '# === monorepo root ignores (managed by build-monorepo.mjs) ===';
  const markerEnd = '# === end monorepo root ignores ===';
  const chunkWithEnd = `${templateChunk.trimEnd()}\n${markerEnd}\n`;

  let next;
  if (existing.includes(markerStart) && existing.includes(markerEnd)) {
    // 替换已有块
    const before = existing.slice(0, existing.indexOf(markerStart));
    const after = existing.slice(existing.indexOf(markerEnd) + markerEnd.length).replace(/^\n+/, '');
    next = `${before.trimEnd()}\n\n${chunkWithEnd}${after ? `\n${after}` : ''}`;
  } else {
    next = existing ? `${existing.trimEnd()}\n\n${chunkWithEnd}` : chunkWithEnd;
  }

  await fs.writeFile(target, next, 'utf8');
  console.log(`- ✓ ${path.relative(root, target)}`);
}

async function ensureSkillsUsageTracking(root, serverName) {
  const dir = path.join(root, 'skills-usage');
  const sessions = path.join(dir, 'sessions');
  const scriptPath = path.join(dir, 'total.mjs');
  const sourceScript = path.join(
    root,
    serverName,
    'packages',
    '@qyy-code-lego',
    'nestjs',
    'skills',
    'atomic',
    'skill-usage-tracking',
    'scripts',
    'total.mjs',
  );

  await fs.mkdir(sessions, { recursive: true });

  const keep = path.join(sessions, '.gitkeep');
  if (!existsSync(keep)) {
    await fs.writeFile(keep, '', 'utf8');
  }
  console.log(`- ✓ skills-usage/sessions/.gitkeep`);

  if (existsSync(sourceScript)) {
    await fs.copyFile(sourceScript, scriptPath);
    console.log(`- ✓ skills-usage/total.mjs`);
  } else {
    console.warn(`- ⚠️ 未找到 ${path.relative(root, sourceScript)}，跳过 skills-usage/total.mjs 复制`);
  }

  const deprecatedTotalJson = path.join(dir, 'total.json');
  if (existsSync(deprecatedTotalJson)) {
    console.warn(`- ⚠️ skills-usage/total.json 已废弃，build-monorepo 不再创建或维护该文件`);
  }
}

async function copyTemplateFile(srcRel, destRel, root, replacements = {}) {
  const src = path.join(TEMPLATES_DIR, srcRel);
  const dest = path.join(root, destRel);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  let content = await fs.readFile(src, 'utf8');
  for (const [token, value] of Object.entries(replacements)) {
    content = content.split(token).join(value);
  }
  await fs.writeFile(dest, content, 'utf8');
  console.log(`- ✓ ${destRel}`);
}

async function main() {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed.help) {
    printHelp();
    return;
  }
  if (!parsed.root || !path.isAbsolute(parsed.root)) {
    console.error('❌ 必须通过 --root 指定 monorepo 根目录的绝对路径');
    printHelp();
    process.exit(1);
  }
  if (!existsSync(parsed.root)) {
    console.error(`❌ 根目录不存在: ${parsed.root}`);
    process.exit(1);
  }

  const root = parsed.root;
  const serverName = parsed.server;

  console.log(`\n🏗  build-monorepo`);
  console.log(`   root:   ${root}`);
  console.log(`   server: ${serverName}`);

  console.log('\n📄 拷贝模板物料');
  const replacements = { __SERVER_DIR__: serverName };
  await copyTemplateFile('CLAUDE.md', 'CLAUDE.md', root, replacements);
  await copyTemplateFile(
    'init-monorepo.mjs',
    path.join('scripts', 'init-monorepo.mjs'),
    root,
    replacements,
  );

  console.log('\n🔎 扫描前端工程');
  const frontends = await discoverFrontendDirs(root, serverName);
  if (frontends.length === 0) {
    console.log('   （未发现额外端工程，仅 server）');
  } else {
    for (const fe of frontends) {
      console.log(`   - ${fe.name}`);
    }
  }

  console.log('\n📦 生成 / 合并 package.json');
  await buildRootPackageJson(root, serverName, frontends);

  // 清理可能残留的根 pnpm-workspace.yaml：本 monorepo 中各端独立安装依赖，根目录不应是 pnpm workspace
  const stalePnpmWs = path.join(root, 'pnpm-workspace.yaml');
  if (existsSync(stalePnpmWs)) {
    await fs.unlink(stalePnpmWs);
    console.log(`- 🗑  删除残留 pnpm-workspace.yaml`);
  }

  console.log('\n📊 准备 skills-usage 目录与实时汇总脚本');
  await ensureSkillsUsageTracking(root, serverName);

  console.log('\n📄 合并 .gitignore');
  await mergeGitignore(root);

  console.log('\n✅ build-monorepo 完成');
}

main().catch((error) => {
  console.error(error?.stack ?? error);
  process.exit(1);
});
