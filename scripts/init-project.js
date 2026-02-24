#!/usr/bin/env node

const fs = require('node:fs/promises');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const readline = require('node:readline/promises');
const { stdin, stdout, stderr, exit } = require('node:process');

const TEMPLATE_ROOT = path.resolve(__dirname, '..');
const SUBMODULE_URL =
  'git@gitlab.gaoke.devcoco.host:group-qyy/project-boilerplate/qyy-nestjs-packages.git';
const SUBMODULE_PATH = path.join('packages', '@gaoke-qyy', 'nestjs');

function logInfo(message) {
  stdout.write(`${message}\n`);
}

function logError(message) {
  stderr.write(`${message}\n`);
}

function printHelp() {
  logInfo('用法:');
  logInfo('  node scripts/init-project.js --target <绝对路径>');
  logInfo('');
  logInfo('参数:');
  logInfo('  -t, --target   目标工程绝对路径（必填）');
  logInfo('  -h, --help     显示帮助信息');
  logInfo('');
  logInfo('示例:');
  logInfo('  node scripts/init-project.js --target /Users/you/workspace/new-project');
  logInfo('');
  logInfo('说明:');
  logInfo('  - 会复制模板文件（排除 packages、.git、以及 .gitignore 命中的内容）');
  logInfo(`  - 会在目标目录添加子模块: ${SUBMODULE_PATH}`);
  logInfo('  - 会初始化 Git 仓库并确保默认分支为 main');
}

function parseArgs(argv) {
  const result = {
    help: false,
    target: '',
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '-h' || arg === '--help') {
      result.help = true;
      continue;
    }

    if (arg === '-t' || arg === '--target') {
      result.target = argv[index + 1] || '';
      index += 1;
      continue;
    }

    if (arg.startsWith('--target=')) {
      result.target = arg.slice('--target='.length);
      continue;
    }

    throw new Error(`未知参数: ${arg}`);
  }

  return result;
}

function runCommand(command, args, options = {}) {
  const outcome = spawnSync(command, args, {
    cwd: options.cwd,
    stdio: options.stdio ?? 'pipe',
    encoding: options.encoding ?? 'utf8',
  });

  return {
    ok: outcome.status === 0,
    status: outcome.status,
    stdout: outcome.stdout || '',
    stderr: outcome.stderr || '',
    error: outcome.error,
  };
}

function ensureGitInstalled() {
  const result = runCommand('git', ['--version']);
  if (!result.ok) {
    throw new Error('未检测到 git，请先安装并配置 git。');
  }
}

function normalizeRelativePath(relativePath) {
  return relativePath.split(path.sep).join('/');
}

function isHardExcluded(relativePath) {
  const normalized = normalizeRelativePath(relativePath);
  if (normalized === '.git' || normalized.startsWith('.git/')) {
    return true;
  }

  if (normalized === 'packages' || normalized.startsWith('packages/')) {
    return true;
  }

  if (normalized === 'scripts/init-project.js') {
    return true;
  }

  return false;
}

function isIgnoredByGitignore(relativePath) {
  const normalized = normalizeRelativePath(relativePath);
  const result = runCommand('git', ['check-ignore', '-q', '--no-index', normalized], {
    cwd: TEMPLATE_ROOT,
    stdio: 'pipe',
  });

  if (result.status === 0) {
    return true;
  }

  if (result.status === 1) {
    return false;
  }

  throw new Error(`无法判断 .gitignore 规则（${normalized}）：${result.stderr.trim()}`);
}

async function pathExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function resolvePathForCompare(targetPath) {
  try {
    return await fs.realpath(targetPath);
  } catch {
    return path.resolve(targetPath);
  }
}

function isSubPath(parentPath, childPath) {
  const relative = path.relative(parentPath, childPath);
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
}

async function directoryEntries(targetPath) {
  return fs.readdir(targetPath, { withFileTypes: true });
}

async function isNonEmptyDirectory(targetPath) {
  const entries = await directoryEntries(targetPath);
  return entries.length > 0;
}

async function promptConfirm(question) {
  const rl = readline.createInterface({ input: stdin, output: stdout });

  try {
    const answer = await rl.question(`${question} 输入 yes 确认: `);
    return answer.trim().toLowerCase() === 'yes';
  } finally {
    rl.close();
  }
}

async function clearDirectory(targetPath) {
  const entries = await directoryEntries(targetPath);

  for (const entry of entries) {
    const fullPath = path.join(targetPath, entry.name);
    await fs.rm(fullPath, { recursive: true, force: true });
  }
}

async function copyTemplateToTarget(sourceDir, targetDir) {
  const stats = {
    copiedFiles: 0,
    copiedDirs: 0,
    skipped: 0,
  };

  async function traverse(currentSourceDir) {
    const entries = await fs.readdir(currentSourceDir, { withFileTypes: true });

    for (const entry of entries) {
      const sourcePath = path.join(currentSourceDir, entry.name);
      const relativePath = path.relative(sourceDir, sourcePath);

      if (!relativePath) {
        continue;
      }

      if (isHardExcluded(relativePath)) {
        stats.skipped += 1;
        continue;
      }

      if (isIgnoredByGitignore(relativePath)) {
        stats.skipped += 1;
        continue;
      }

      const targetPath = path.join(targetDir, relativePath);

      if (entry.isDirectory()) {
        await fs.mkdir(targetPath, { recursive: true });
        stats.copiedDirs += 1;
        await traverse(sourcePath);
        continue;
      }

      if (entry.isSymbolicLink()) {
        const link = await fs.readlink(sourcePath);
        await fs.mkdir(path.dirname(targetPath), { recursive: true });
        await fs.symlink(link, targetPath);
        stats.copiedFiles += 1;
        continue;
      }

      if (entry.isFile()) {
        await fs.mkdir(path.dirname(targetPath), { recursive: true });
        await fs.copyFile(sourcePath, targetPath);
        stats.copiedFiles += 1;
      }
    }
  }

  await traverse(sourceDir);
  return stats;
}

function initGitRepo(targetDir) {
  const initWithMain = runCommand('git', ['init', '-b', 'main'], {
    cwd: targetDir,
    stdio: 'inherit',
  });

  if (initWithMain.ok) {
    return;
  }

  const initPlain = runCommand('git', ['init'], {
    cwd: targetDir,
    stdio: 'inherit',
  });

  if (!initPlain.ok) {
    throw new Error('git init 执行失败。');
  }

  const checkoutMain = runCommand('git', ['checkout', '-b', 'main'], {
    cwd: targetDir,
    stdio: 'inherit',
  });

  if (!checkoutMain.ok) {
    throw new Error('创建 main 分支失败。');
  }
}

function addSubmodule(targetDir) {
  const result = runCommand('git', ['submodule', 'add', SUBMODULE_URL, SUBMODULE_PATH], {
    cwd: targetDir,
    stdio: 'inherit',
  });

  if (!result.ok) {
    throw new Error('添加子模块失败，请检查 SSH 权限与网络连通性。');
  }
}

function updateSubmodules(targetDir) {
  const result = runCommand('git', ['submodule', 'update', '--init', '--recursive'], {
    cwd: targetDir,
    stdio: 'inherit',
  });

  if (!result.ok) {
    throw new Error('子模块更新失败，请检查网络连通性与仓库访问权限。');
  }
}

function installDependencies(targetDir) {
  const result = runCommand('pnpm', ['install'], {
    cwd: targetDir,
    stdio: 'inherit',
  });

  if (!result.ok) {
    throw new Error('pnpm install 执行失败，请确认已安装 pnpm 并检查网络。');
  }
}

async function main() {
  let parsed;

  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (error) {
    logError(`❌ ${error.message}`);
    printHelp();
    exit(1);
  }

  if (parsed.help) {
    printHelp();
    return;
  }

  if (!parsed.target) {
    logError('❌ 缺少必填参数 --target');
    printHelp();
    exit(1);
  }

  if (!path.isAbsolute(parsed.target)) {
    logError('❌ --target 必须是绝对路径');
    exit(1);
  }

  const targetDir = path.resolve(parsed.target);

  try {
    logInfo('🔍 检查环境...');
    ensureGitInstalled();

    const templateRootForCompare = await resolvePathForCompare(TEMPLATE_ROOT);
    const targetDirForCompare = await resolvePathForCompare(targetDir);

    if (targetDirForCompare === templateRootForCompare) {
      throw new Error('目标路径不能是当前模板根目录。');
    }

    if (isSubPath(templateRootForCompare, targetDirForCompare)) {
      throw new Error('目标路径不能位于当前模板目录内部。');
    }

    const targetExists = await pathExists(targetDir);
    if (!targetExists) {
      await fs.mkdir(targetDir, { recursive: true });
      logInfo(`📁 已创建目标目录: ${targetDir}`);
    }

    const targetHasGit = await pathExists(path.join(targetDir, '.git'));
    if (targetHasGit) {
      throw new Error('目标目录已存在 .git，已中止以避免破坏已有仓库。');
    }

    if (await isNonEmptyDirectory(targetDir)) {
      if (!stdin.isTTY || !stdout.isTTY) {
        throw new Error('目标目录非空且当前非交互环境，无法确认是否清空。');
      }

      logInfo(`⚠️  目标目录非空: ${targetDir}`);
      const confirmed = await promptConfirm('是否清空目标目录后继续？');

      if (!confirmed) {
        logInfo('🛑 已取消执行。');
        return;
      }

      logInfo('🧹 正在清空目标目录...');
      await clearDirectory(targetDir);
      logInfo('✅ 目标目录已清空。');
    }

    logInfo('📦 开始复制模板文件...');
    const copyStats = await copyTemplateToTarget(TEMPLATE_ROOT, targetDir);
    logInfo(
      `✅ 复制完成：文件 ${copyStats.copiedFiles} 个，目录 ${copyStats.copiedDirs} 个，跳过 ${copyStats.skipped} 项。`,
    );

    logInfo('🧱 初始化 Git 仓库（main 分支）...');
    initGitRepo(targetDir);
    logInfo('✅ Git 仓库初始化完成。');

    logInfo('🔗 添加子模块 packages/@gaoke-qyy/nestjs ...');
    await fs.mkdir(path.join(targetDir, 'packages', '@gaoke-qyy'), { recursive: true });
    addSubmodule(targetDir);
    logInfo('✅ 子模块初始化完成。');

    logInfo('🔄 执行子模块更新（--init --recursive）...');
    updateSubmodules(targetDir);
    logInfo('✅ 子模块更新完成。');

    logInfo('📥 安装依赖（pnpm install）...');
    installDependencies(targetDir);
    logInfo('✅ 依赖安装完成。');

    logInfo('🎉 项目初始化完成！');
    logInfo(`📍 目标路径: ${targetDir}`);
    logInfo('👉 下一步建议：');
    logInfo(`   1) cd ${targetDir}`);
  } catch (error) {
    logError(`❌ 初始化失败：${error.message}`);
    exit(1);
  }
}

main();
