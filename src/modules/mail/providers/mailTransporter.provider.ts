import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Transporter, createTransport } from 'nodemailer';

@Injectable()
export class MailTransporter {
  constructor(private readonly configService: ConfigService) {}

  public createTransporter(): Transporter {
    return createTransport({
      host: this.configService.get<string>('appConfig.mailHost'),
      port: Number(this.configService.get<string>('appConfig.mailPort')), // ensure it's a number
      secure: this.configService.get<boolean>('appConfig.secure'),
      auth: {
        user: this.configService.get<string>('appConfig.smtpUserName'),
        pass: this.configService.get<string>('appConfig.smtpPassword'),
      },
    });
  }
}
