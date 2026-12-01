import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';
import { AnonymousOnlyGuard } from './anonymous-only.guard';
import { ServiceAuthGuard } from './service-auth.guard';
import { MongoIdValidationPipe } from './mongo-id-validation.pipe';

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          algorithm: 'HS256' as const,
          expiresIn: ACCESS_TOKEN_TTL_SECONDS,
        },
      }),
    }),
  ],
  providers: [
    JwtAuthGuard,
    AnonymousOnlyGuard,
    ServiceAuthGuard,
    MongoIdValidationPipe,
  ],
  exports: [
    JwtModule,
    JwtAuthGuard,
    AnonymousOnlyGuard,
    ServiceAuthGuard,
    MongoIdValidationPipe,
  ],
})
export class AuthModule {}
