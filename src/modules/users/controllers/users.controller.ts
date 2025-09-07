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

// Type-safe interface for request.user
export interface AuthRequest extends Request {
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
}

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  // Register new user
  @Post('register')
  @ApiOperation({ summary: 'Register new user' })
  @ApiResponse({ status: 201, description: 'User created successfully' })
  async register(@Body() registerUserDto: RegisterUserDto) {
    return this.usersService.create(registerUserDto);
  }

  @PublicRoute()
  @Get('text')
  @ApiOperation({ summary: 'get new user' })
  @ApiResponse({ status: 201, description: 'User created successfully' })
  text() {
    return {
      name: 'Shamim',
    };
  }
  // Get logged-in user's profile
  @Get('profile')
  @ApiOperation({ summary: 'Get logged-in user profile' })
  @ApiResponse({ status: 200, description: 'Return user profile' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.CUSTOMER)
  getProfile(@Req() request: AuthRequest) {
    const { user } = request;
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
  }

  @Post('update-profile')
  @ApiOperation({ summary: 'Update logged-in user profile' })
  @ApiResponse({ status: 200, description: 'Profile updated successfully' })
  async updateProfile(
    @Req() request: AuthRequest,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    // Extract authenticated user from request (JWT validated)
    const { user } = request;
    // Call service to perform update
    return this.usersService.updateProfile(user, updateUserDto);
  }
}
