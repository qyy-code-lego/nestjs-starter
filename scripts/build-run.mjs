import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

const PACKAGE_DROP_FIELDS = [
  'devDependencies',
  'packageManager',
  'pnpm',
  'workspaces',
];

async function readJson(jsonPath) {
  const content = await fs.readFile(jsonPath, 'utf8');
  return JSON.parse(content);
}

async function pathExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function ensureCleanDir(targetPath) {
  await fs.rm(targetPath, { recursive: true, force: true });
  await fs.mkdir(targetPath, { recursive: true });
}

async function copyRequiredDir(fromPath, toPath, required = false) {
  const exists = await pathExists(fromPath);
  if (!exists) {
    if (required) {
      throw new Error(`Required path not found: ${fromPath}`);
    }
    return false;
  }

  await fs.cp(fromPath, toPath, { recursive: true });
  return true;
}

async function copyEnvExamplesOnly(fromPath, toPath) {
  const exists = await pathExists(fromPath);
  if (!exists) {
    throw new Error(`Required path not found: ${fromPath}`);
  }

  await fs.mkdir(toPath, { recursive: true });
  const entries = await fs.readdir(fromPath, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.example')) {
      continue;
    }

    await fs.copyFile(
      path.join(fromPath, entry.name),
      path.join(toPath, entry.name),
    );
  }
}

function mergeDependencies(appPkg, sharedPkg) {
  const merged = {
    ...(sharedPkg.dependencies ?? {}),
    ...(appPkg.dependencies ?? {}),
  };

  delete merged['@qyy-code-lego/nestjs'];

  return Object.fromEntries(
    Object.entries(merged)
      .filter(([name]) => !name.startsWith('@types/'))
      .sort(([left], [right]) => left.localeCompare(right)),
  );
}

function buildRunPackageJson(appPkg, sharedPkg, appNames) {
  const primaryAppName = appNames[0];
  const scripts = Object.fromEntries(
    appNames.map((appName) => [
      `start:${appName}`,
      `node dist/apps/${appName}/main.js`,
    ]),
  );

  const runPkg = {
    name: `${appPkg.name}-run`,
    version: appPkg.version,
    private: true,
    main: `dist/apps/${primaryAppName}/main.js`,
    scripts,
    dependencies: mergeDependencies(appPkg, sharedPkg),
  };

  for (const field of PACKAGE_DROP_FIELDS) {
    delete runPkg[field];
  }

  return runPkg;
}

async function discoverBuiltApps() {
  const nestCliPath = path.join(backendRoot, 'nest-cli.json');
  const nestCliConfig = await readJson(nestCliPath);
  const projects = nestCliConfig.projects ?? {};
  const appNames = [];

  for (const [projectName, projectConfig] of Object.entries(projects)) {
    if (projectConfig?.type !== 'application') {
      continue;
    }

    const appMainPath = path.join(
      backendRoot,
      'dist',
      'apps',
      projectName,
      'main.js',
    );

    if (await pathExists(appMainPath)) {
      appNames.push(projectName);
    }
  }

  if (appNames.length === 0) {
    throw new Error(
      'No built applications found in dist/apps. Run a build first, for example: pnpm build:qyy-code-lego-app',
    );
  }

  return appNames.sort((left, right) => left.localeCompare(right));
}

async function main() {
  const runRoot = path.join(backendRoot, 'run');
  const runAppsRoot = path.join(runRoot, 'dist', 'apps');
  const runEnvPath = path.join(runRoot, 'env');
  const runPublicPath = path.join(runRoot, 'public');

  const backendPackagePath = path.join(backendRoot, 'package.json');
  const sharedPackagePath = path.join(
    backendRoot,
    'packages',
    '@qyy-code-lego',
    'nestjs',
    'package.json',
  );

  const [backendPackageJson, sharedPackageJson] = await Promise.all([
    readJson(backendPackagePath),
    readJson(sharedPackagePath),
  ]);
  const appNames = await discoverBuiltApps();

  await ensureCleanDir(runRoot);

  for (const appName of appNames) {
    const appDistPath = path.join(backendRoot, 'dist', 'apps', appName);
    const runDistPath = path.join(runAppsRoot, appName);
    await copyRequiredDir(appDistPath, runDistPath, true);
  }

  await copyEnvExamplesOnly(path.join(backendRoot, 'env'), runEnvPath);
  await copyRequiredDir(path.join(backendRoot, 'public'), runPublicPath, true);

  const runPackageJson = buildRunPackageJson(
    backendPackageJson,
    sharedPackageJson,
    appNames,
  );

  await fs.writeFile(
    path.join(runRoot, 'package.json'),
    `${JSON.stringify(runPackageJson, null, 2)}\n`,
    'utf8',
  );

  console.log(`Prepared run package at ${runRoot} for apps: ${appNames.join(', ')}`);
}

main().catch((error) => {
  console.error(error?.stack ?? error);
  process.exitCode = 1;
});