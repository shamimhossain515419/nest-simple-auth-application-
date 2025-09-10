import { Module } from '@nestjs/common';
import { AuthController } from './controllers/auth.controller';
import { AuthService } from './services/auth.service';
import { UserModule } from '../users/user.module';
import { ConfigModule } from '@nestjs/config';
import jwtConfig from 'src/config/jwt.config';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from 'src/guards/jwt.strategy';
import { MailModule } from '../mail/mail.module';
import { OAuth2Client } from 'google-auth-library';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    {
      provide: 'GOOGLE_OAUTH_CLIENT',
      useFactory: () => new OAuth2Client(process.env.GOOGLE_CLIENT_ID),
    },
  ],
  imports: [
    ConfigModule.forFeature(jwtConfig),
    JwtModule.registerAsync(jwtConfig.asProvider()),
    UserModule,
    MailModule,
  ],
  exports: [AuthService],
})
export class AuthModule {}
