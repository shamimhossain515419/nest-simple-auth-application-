import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { UserEntity } from '../../users/entities/user.entity';
import { JwtPayload } from 'src/shared/interfaces/jwt-payload.interface';
import { ConfigService } from '@nestjs/config';
import { OTP } from 'src/modules/mail/entities/otp.entity';
import { OAuth2Client } from 'google-auth-library';
import { FacebookResponse } from 'src/shared/interfaces/common.interface';
import { MailService } from 'src/modules/mail/services/mail/mail.service';

@Injectable()
export class AuthService {
  private client: OAuth2Client;

  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>, // User repository for DB operations
    private readonly jwtService: JwtService, // JWT service for signing and verifying tokens
    private readonly configService: ConfigService, // Config service for env variables
    private readonly dataSource: DataSource, // TypeORM data source for transactions
    private readonly mailService: MailService, // TypeORM data source for transactions
  ) {
    // Initialize Google OAuth2 client
    this.client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  }

  /**
   * Validates user credentials
   * @param email - User's email
   * @param password - User's plain text password
   * @returns UserEntity if valid
   * @throws UnauthorizedException if credentials are invalid
   */
  async validateUser(email: string, password: string) {
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    return user;
  }

  /**
   * Generates access and refresh JWT tokens for a user
   * @param user - User entity
   * @returns object containing accessToken and refreshToken
   */
  private async generateTokens(user: UserEntity) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      first_name: user.first_name,
      last_name: user.last_name,
    };

    const secret = this.configService.get<string>('jwt.secret');
    const issuer = this.configService.get<string>('jwt.issuer');
    const audience = this.configService.get<string>('jwt.audience');

    // Create access token
    const accessToken = await this.jwtService.signAsync(payload, {
      secret,
      expiresIn: this.configService.get<number>('jwt.accessTokenTtl'),
      issuer,
      audience,
    });

    // Create refresh token
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret,
      expiresIn: this.configService.get<number>('jwt.refreshTokenTtl'),
      issuer,
      audience,
    });

    return { accessToken, refreshToken };
  }

  /**
   * Handles login via email/password
   * @returns JWT tokens and user info
   */
  async login(email: string, password: string) {
    const user = await this.validateUser(email, password);
    const tokens = await this.generateTokens(user);

    return {
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      ...tokens,
    };
  }

  /**
   * Verifies OTP for email registration/login
   * @param email - User email
   * @param otp - OTP code
   * @returns JWT tokens and user info
   */
  async verificationEmail(email: string, otp: string) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const otpRepo = queryRunner.manager.getRepository(OTP);
      const userRepo = queryRunner.manager.getRepository(UserEntity);

      const findOtp = await otpRepo.findOne({ where: { email } });
      if (!findOtp) throw new UnauthorizedException('Otp Not found');

      if (findOtp.expire_at < new Date()) {
        throw new UnauthorizedException('Otp expired');
      }

      const isMatch = await bcrypt.compare(otp, findOtp.otp_code);
      if (!isMatch) throw new UnauthorizedException('Invalid Otp');

      const existingUser = await userRepo.findOne({ where: { email } });
      if (existingUser) {
        throw new BadRequestException('Email already exists');
      }

      // Create new user with verified email
      const user = userRepo.create({ email, is_verified: true });
      await userRepo.save(user);

      // Delete OTP after verification
      await otpRepo.delete({ email });

      // Generate JWT tokens for the new user
      const tokens = await this.generateTokens(user);

      await queryRunner.commitTransaction();

      return {
        message: 'Login successful',
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
        ...tokens,
      };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async loginOnEmailVerification(email: string, otp: string) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const otpRepo = queryRunner.manager.getRepository(OTP);
      const userRepo = queryRunner.manager.getRepository(UserEntity);

      const findOtp = await otpRepo.findOne({ where: { email } });
      if (!findOtp) throw new UnauthorizedException('Otp Not found');

      if (findOtp.expire_at < new Date()) {
        throw new UnauthorizedException('Otp expired');
      }

      const isMatch = await bcrypt.compare(otp, findOtp.otp_code);
      if (!isMatch) throw new UnauthorizedException('Invalid Otp');
      const existingUser = await userRepo.findOne({ where: { email } });
      if (!existingUser) {
        throw new BadRequestException('User not fund');
      }
      // Delete OTP after verification
      await otpRepo.delete({ email });
      // Generate JWT tokens for the new user
      const tokens = await this.generateTokens(existingUser);

      await queryRunner.commitTransaction();

      return {
        message: 'Login successful',
        user: {
          id: existingUser.id,
          email: existingUser.email,
          role: existingUser.role,
        },
        ...tokens,
      };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async requestPasswordReset(email: string) {
    const userRepo = this.dataSource.getRepository(UserEntity);
    const otpRepo = this.dataSource.getRepository(OTP);

    const user = await userRepo.findOne({ where: { email } });
    if (!user) throw new NotFoundException('User not found');

    // Generate a 4-digit OTP
    const otpCode = Math.floor(1000 + Math.random() * 9000).toString();
    const hashedOtp = await bcrypt.hash(otpCode, 10);

    // Check if OTP already exists for this email
    let otpEntry = await otpRepo.findOne({ where: { email } });
    if (otpEntry) {
      // Update existing OTP
      otpEntry.otp_code = hashedOtp;
      otpEntry.expire_at = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
      await otpRepo.save(otpEntry);
    } else {
      // Create new OTP
      otpEntry = otpRepo.create({
        email,
        otp_code: hashedOtp,
        expire_at: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      });
      await otpRepo.save(otpEntry);
    }

    // Send OTP via email
    const htmlContent = `
    <div style="font-family: Arial, sans-serif; color: #333; padding: 20px; line-height: 1.5;">
      <h2 style="color: #2E86C1;">Reset Your Password</h2>
      <p>Hello,</p>
      <p>You requested to reset your password for your account.</p>
      <p><strong>Your OTP code is:</strong></p>
      <p style="font-size: 24px; font-weight: bold; color: #E74C3C;">${otpCode}</p>
      <p>This OTP will expire in <strong>10 minutes</strong>. Please do not share it with anyone.</p>
      <p>If you did not request a password reset, you can safely ignore this email.</p>
      <hr style="margin: 20px 0;">
      <p style="font-size: 12px; color: #888;">Thank you,<br/>The Sell Unic Team</p>
    </div>
  `;

    await this.mailService.sendEmail(
      user.email,
      'Reset Your Sell Unic Password',
      htmlContent,
    );

    return { message: 'OTP sent to email' };
  }

  /**
   * Verifies Google OAuth token
   * @param idToken - Google ID token
   * @returns JWT tokens and user info
   */
  async verifyGoogleToken(idToken: string) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Verify token with Google API
      const ticket = await this.client.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID,
      });

      const payload = ticket.getPayload();
      if (!payload) throw new UnauthorizedException('Invalid Google token');

      const { sub, email, email_verified, name } = payload;

      if (!email_verified) {
        throw new UnauthorizedException('Google email not verified');
      }

      const userRepo = queryRunner.manager.getRepository(UserEntity);
      let user = await userRepo.findOne({ where: { email } });

      if (!user) {
        user = userRepo.create({ email, first_name: name });
        await userRepo.save(user);
      }

      const tokens = await this.generateTokens(user);
      await queryRunner.commitTransaction();

      return {
        message: 'Google login successful',
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
        ...tokens,
      };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw new UnauthorizedException('Google login failed');
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Verifies Facebook OAuth token
   * @param accessToken - Facebook access token
   * @returns JWT token and user info
   */
  async verifyFacebookToken(accessToken: string) {
    try {
      const res = await fetch(
        `https://graph.facebook.com/me?fields=id,name,email,picture&access_token=${accessToken}`,
      );

      const fbData = (await res.json()) as FacebookResponse;

      if (!fbData?.id)
        throw new UnauthorizedException('Invalid Facebook token');

      const { email, name } = fbData;
      if (!email)
        throw new UnauthorizedException(
          'Facebook account has no email. Please use another login method.',
        );

      let user = await this.userRepository.findOne({ where: { email } });
      if (!user) {
        user = this.userRepository.create({ email, first_name: name });
        await this.userRepository.save(user);
      }

      const token = this.jwtService.sign({ sub: user.id, email: user.email });

      return {
        message: 'Facebook login successful',
        user: {
          id: user.id,
          email: user.email,
          name: user.first_name ?? user.email,
        },
        token,
      };
    } catch (error) {
      throw new UnauthorizedException(
        error?.message || 'Facebook login failed',
      );
    }
  }

  /**
   * Refresh JWT tokens using a refresh token
   * @param refreshToken - Refresh token
   * @returns New access and refresh tokens
   */
  async refreshTokens(refreshToken: string) {
    const payload = await this.jwtService.verifyAsync<JwtPayload>(
      refreshToken,
      {
        secret: this.configService.get<string>('jwt.secret'),
        issuer: this.configService.get<string>('jwt.issuer'),
        audience: this.configService.get<string>('jwt.audience'),
      },
    );

    const user = await this.userRepository.findOne({
      where: { id: payload.sub },
    });
    if (!user) throw new UnauthorizedException('Invalid refresh token');

    return this.generateTokens(user);
  }
}
