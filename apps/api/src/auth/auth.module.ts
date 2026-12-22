import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AUTH_KEY_RESOLVER, AUTH_SETTINGS, readAuthSettings, remoteKeyResolver } from './auth.config';
import { JwtAuthGuard } from './jwt-auth.guard';

@Module({
  providers: [
    { provide: AUTH_SETTINGS, useValue: readAuthSettings },
    { provide: AUTH_KEY_RESOLVER, useValue: remoteKeyResolver(readAuthSettings) },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AuthModule {}
