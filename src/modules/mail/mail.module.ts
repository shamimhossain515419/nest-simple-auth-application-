import { Module } from '@nestjs/common';
import { MailController } from './controllers/mail/mail.controller';
import { MailService } from './services/mail/mail.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailTransporter } from './providers/mailTransporter.provider';
import { OTP } from './entities/otp.entity';

@Module({
  controllers: [MailController],
  imports: [TypeOrmModule.forFeature([OTP])],
  providers: [MailService, MailTransporter, TypeOrmModule],
  exports: [MailService],
})
export class MailModule {}
