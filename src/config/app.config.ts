import { registerAs } from '@nestjs/config';

export default registerAs('appConfig', () => ({
  environment: process.env.NODE_ENV || 'production',
  apiVersion: process.env.API_VERSION ?? '0.0.1',

  mailHost: process.env.MAIL_HOST ?? 'localhost',
  mailPort: Number(process.env.MAIL_PORT ?? 2525), // FIXED
  mailSecure: process.env.MAIL_SECURE === 'true',

  smtpUserName: process.env.SMTP_USERNAME ?? '',
  smtpPassword: process.env.SMTP_PASSWORD ?? '',

  awsBucketName: process.env.AWS_PUBLIC_BUCKET_NAME ?? '',
  awsRegion: process.env.AWS_REGION ?? '',
  awsCloudfrontUrl: process.env.AWS_CLOUDFRONT_URL ?? '',
  awsAccessKey: process.env.AWS_ACCESS_KEY_ID ?? '',
  awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? '',
}));
