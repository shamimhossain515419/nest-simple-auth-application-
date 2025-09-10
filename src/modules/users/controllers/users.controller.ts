import { Controller, Post, Body, Get, Req, UseGuards } from '@nestjs/common';
import { UsersService } from '../services/users.service';
import { RegisterUserDto } from '../dto/create-user.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Request } from 'express';
import { UpdateUserDto } from '../dto/update-user.dto';
import { PublicRoute } from 'src/common/decorators/public.decorator';
import { RolesGuard } from 'src/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { UserRole } from 'src/shared/enums/user-role.enum';

/**
 * Type-safe interface for request.user
 * Ensures that authenticated user information is accessible in @Req() decorator
 */
export interface AuthRequest extends Request {
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
}

@ApiTags('users') // Swagger tag for grouping all user-related endpoints
@Controller('users') // Base route for all user endpoints: /users
export class UsersController {
  constructor(private usersService: UsersService) {} // Inject UsersService for DB operations

  /**
   * POST /users/register
   * Public route for registering a new user
   * Accepts RegisterUserDto with required registration fields
   * Returns result of user creation (OTP sending, etc.)
   */
  @PublicRoute() // No authentication required
  @Post('register')
  @ApiOperation({ summary: 'Register new user' }) // Swagger summary
  @ApiResponse({ status: 201, description: 'User created successfully' }) // Swagger response description
  async register(@Body() registerUserDto: RegisterUserDto) {
    return this.usersService.create(registerUserDto); // Delegate creation to UsersService
  }

  /**
   * GET /users/profile
   * Get logged-in user's profile
   * Protected route: only accessible by authenticated users with CUSTOMER role
   * Returns basic user info
   */
  @Get('profile')
  @ApiOperation({ summary: 'Get logged-in user profile' })
  @ApiResponse({ status: 200, description: 'Return user profile' })
  @UseGuards(RolesGuard) // Guard that checks user roles
  @Roles(UserRole.CUSTOMER) // Only CUSTOMER role can access
  getProfile(@Req() request: AuthRequest) {
    const { user } = request; // Extract user info from request (populated by AuthGuard)
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
  }

  /**
   * POST /users/update-profile
   * Update logged-in user's profile
   * Accepts UpdateUserDto containing updated fields
   * Returns updated user entity
   */
  @Post('update-profile')
  @ApiOperation({ summary: 'Update logged-in user profile' })
  @ApiResponse({ status: 200, description: 'Profile updated successfully' })
  async updateProfile(
    @Req() request: AuthRequest,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    const { user } = request; // Get authenticated user info from request
    return this.usersService.updateProfile(user, updateUserDto); // Delegate update to UsersService
  }
}
