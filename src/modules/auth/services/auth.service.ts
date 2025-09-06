import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { UserEntity } from '../../users/entities/user.entity';
import { JwtPayload } from 'src/shared/interfaces/jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Validate user credentials (email + password).
   * If invalid -> throw UnauthorizedException.
   * If valid -> return user entity.
   */
  async validateUser(email: string, password: string) {
    const user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return user;
  }

  /**
   * Generate both Access & Refresh tokens for the user.
   * Access token = short-lived (e.g., 15 minutes)
   * Refresh token = long-lived (e.g., 7 days)
   */
  private async generateTokens(user: UserEntity) {
    const payload = {
      sub: user.id, // "sub" = subject = user ID
      email: user.email,
      role: user.role,
      first_name: user.first_name,
      last_name: user.last_name,
    };

    // Access Token
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_SECRET,
      expiresIn: process.env.JWT_ACCESS_TOKEN_TTL || '15m',
      issuer: process.env.JWT_TOKEN_ISSUER,
      audience: process.env.JWT_TOKEN_AUDIENCE,
    });

    // Refresh Token
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_SECRET,
      expiresIn: process.env.JWT_REFRESH_TOKEN_TTL || '7d',
      issuer: process.env.JWT_TOKEN_ISSUER,
      audience: process.env.JWT_TOKEN_AUDIENCE,
    });

    return { accessToken, refreshToken };
  }

  /**
   * Login flow:
   * 1. Validate user credentials
   * 2. Generate tokens
   * 3. Return success response
   */
  async login(email: string, password: string) {
    const user = await this.validateUser(email, password);
    const tokens = await this.generateTokens(user);
    console.log(user, 'user');

    return {
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
      },
      ...tokens,
    };
  }

  /**
   * Refresh flow:
   * 1. Verify refresh token
   * 2. Find user by ID
   * 3. Generate new tokens
   */
  async refreshTokens(refreshToken: string) {
    const payload = await this.jwtService.verifyAsync<JwtPayload>(
      refreshToken,
      {
        secret: process.env.JWT_SECRET,
        issuer: process.env.JWT_TOKEN_ISSUER,
        audience: process.env.JWT_TOKEN_AUDIENCE,
      },
    );

    const user = await this.userRepository.findOne({
      where: { id: payload.sub },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return this.generateTokens(user);
  }
}
