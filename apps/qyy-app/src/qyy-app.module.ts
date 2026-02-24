import { Module } from '@nestjs/common';
import { QyyAppController } from './qyy-app.controller';
import { QyyAppService } from './qyy-app.service';
import {
  AccountDeserializeModule,
  applyTypeOrmDs,
  configModuleImport,
  CoreEntityFeatureModule,
  IdentityRequiredModule,
  PermissionModule,
} from '@gaoke-qyy/nestjs/common';
import { datasourceConfig } from './config/datasourceConfig';
import { mqConfig } from './config/mqConfig';
import {
  GlobalModule,
  JwtAuthModule,
  RedisModule,
} from '@gaoke-qyy/nestjs/core';

@Module({
  imports: [
    configModuleImport({
      configs: [datasourceConfig, mqConfig],
      envName: 'qyy-app',
    }),
    ...applyTypeOrmDs({
      configKey: 'datasource',
      datasourceNameList: ['default'],
    }),
    GlobalModule,
    CoreEntityFeatureModule,
    // account信息挂载
    AccountDeserializeModule,
    // 身份验证拦截
    IdentityRequiredModule,
    // 权限拦截
    PermissionModule,
    // 使用redis
    RedisModule,
    JwtAuthModule.forRoot(),
  ],
  controllers: [QyyAppController],
  providers: [QyyAppService],
})
export class QyyAppModule {}
