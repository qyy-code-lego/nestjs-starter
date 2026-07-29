const path = require('path');
const nodeExternals = require('webpack-node-externals');
const { RunScriptWebpackPlugin } = require('run-script-webpack-plugin');

const 子模块源码白名单 = [/^@qyy-code-lego\/nestjs(?:\/.*)?$/];
const 子模块源码别名 = {
  '@qyy-code-lego/nestjs/common': path.resolve(
    __dirname,
    'packages/@qyy-code-lego/nestjs/libs/common/src',
  ),
  '@qyy-code-lego/nestjs/core': path.resolve(
    __dirname,
    'packages/@qyy-code-lego/nestjs/libs/core/src',
  ),
  '@qyy-code-lego/nestjs/entities': path.resolve(
    __dirname,
    'packages/@qyy-code-lego/nestjs/libs/entities/src',
  ),
};

function 获取应用名() {
  const lifecycleEvent = process.env.npm_lifecycle_event || '';
  const matchedAppName = lifecycleEvent.match(/^(?:build|dev):(.+)$/)?.[1];

  if (matchedAppName) {
    return matchedAppName;
  }

  return 'main';
}

module.exports = function (options, webpack) {
  const webpack编译运行 = process.env.WEBPACK_RUN === 'true';
  const appName = 获取应用名();
  const outputFilename = `apps/${appName}/main.js`;
  const outputChunkFilename = `apps/${appName}/chunks/[id].js`;
  // 打包后不需要运行，如果需要的话
  const runScript = new RunScriptWebpackPlugin({
    name: outputFilename,
    autoRestart: false,
  });
  const pluginsAdd = [];
  if (webpack编译运行) {
    pluginsAdd.push(runScript);
  }

  return {
    ...options,
    devtool: 'source-map',
    entry: webpack编译运行 ? ['webpack/hot/poll?100', options.entry] : options.entry,
    resolve: {
      ...(options.resolve || {}),
      alias: {
        ...((options.resolve && options.resolve.alias) || {}),
        ...子模块源码别名,
      },
    },
    output: {
      ...options.output,
      filename: outputFilename,
      chunkFilename: outputChunkFilename,
    },
    externals: [
      nodeExternals({
        allowlist: ['webpack/hot/poll?100', ...子模块源码白名单],
      }),
    ],
    plugins: [
      ...options.plugins,
      ...pluginsAdd,
      ...(webpack编译运行
        ? [
            new webpack.HotModuleReplacementPlugin(),
            new webpack.WatchIgnorePlugin({
              paths: [/\.js$/, /\.d\.ts$/],
            }),
          ]
        : []),
    ],
  };
};
