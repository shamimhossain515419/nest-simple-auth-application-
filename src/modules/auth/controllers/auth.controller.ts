import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthService } from '../services/auth.service';
import { LoginDto } from '../dto/login.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { PublicRoute } from 'src/common/decorators/public.decorator';
import { VerificationOtpDto } from '../dto/verification-otp.dto';

@ApiTags('auth') // Swagger tag for grouping authentication routes
@Controller('auth') // Base route for all auth endpoints: /auth
export class AuthController {
  constructor(private readonly authService: AuthService) {} // Inject AuthService to delegate auth logic

  /**
   * POST /auth/login
   * Public route for logging in with email and password.
   * Accepts a LoginDto { email, password }.
   * Returns JWT tokens and user info.
   */
  @PublicRoute() // Marks this route as accessible without authentication
  @Post('login')
  @ApiOperation({ summary: 'Login with email and password' }) // Swagger description
  async login(@Body() loginDto: LoginDto) {
    // Delegate login logic to AuthService
    return this.authService.login(loginDto.email, loginDto.password);
  }

  /**
   * POST /auth/verification-email
   * Public route for verifying email using OTP.
   * Accepts VerificationOtpDto { email, otp }.
   * Returns JWT tokens and user info if OTP is valid.
   */
  @PublicRoute()
  @Post('verification-email')
  @ApiOperation({ summary: 'Verify email with OTP' })
  async verificationEmail(@Body() verificationOtpDto: VerificationOtpDto) {
    return this.authService.verificationEmail(
      verificationOtpDto.email,
      verificationOtpDto.otp,
    );
  }

  /**
   * POST /auth/verify-google-token
   * Public route for Google OAuth login.
   * Accepts { idToken } from Google.
   * Returns JWT tokens and user info after verifying the Google token.
   */
  @PublicRoute()
  @Post('verify-google-token')
  @ApiOperation({ summary: 'Verify Google OAuth token' })
  async verifyGoogleToken(@Body() googleVerification: { idToken: string }) {
    return this.authService.verifyGoogleToken(googleVerification.idToken);
  }

  /**
   * POST /auth/refresh
   * Route to refresh JWT tokens using a refresh token.
   * Accepts RefreshTokenDto { refreshToken }.
   * Returns new access and refresh tokens if refresh token is valid.
   */
  @Post('refresh')
  @ApiOperation({ summary: 'Get a new access token using refresh token' })
  async refresh(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.authService.refreshTokens(refreshTokenDto.refreshToken);
  }

  @PublicRoute()
  @Post('forgot-password')
  @ApiOperation({ summary: 'Verify Google OAuth token' })
  async forgotPassword(@Body() forgotPassword: { email: string }) {
    return this.authService.requestPasswordReset(forgotPassword.email);
  }

  /**
   * POST /auth/verification-email
   * Public route for verifying email using OTP.
   * Accepts VerificationOtpDto { email, otp }.
   * Returns JWT tokens and user info if OTP is valid.
   */
  @PublicRoute()
  @Post('login-on-email-verification')
  @ApiOperation({ summary: 'Verify email with OTP' })
  async loginOnEmailVerification(
    @Body() verificationOtpDto: VerificationOtpDto,
  ) {
    return this.authService.loginOnEmailVerification(
      verificationOtpDto.email,
      verificationOtpDto.otp,
    );
  }
}
