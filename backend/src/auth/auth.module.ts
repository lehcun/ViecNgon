import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from './jwt.strategy';
import { getJwtSecret } from './jwt-secret.util';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { PendingRegistrationCleanupService } from './pending-registration-cleanup.service';

@Module({
  imports: [
    CloudinaryModule,
    JwtModule.registerAsync({
      global: true,
      useFactory: () => ({
        secret: getJwtSecret(),
        signOptions: { expiresIn: '7d' }, // Đồng bộ 7 ngày với COOKIE_OPTIONS
      }),
    }),
  ],
  providers: [AuthService, JwtStrategy, PendingRegistrationCleanupService],
  controllers: [AuthController],
})
export class AuthModule {}
