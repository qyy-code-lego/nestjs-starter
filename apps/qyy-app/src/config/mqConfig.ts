import { getKafkaConfig } from '@gaoke-qyy/nestjs/core';
import { registerAs } from '@nestjs/config';

export const mqConfig = registerAs('mq', () => {
  return {
    kafka: getKafkaConfig(),
  };
});
