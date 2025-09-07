import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Repository } from 'typeorm';
import { UserEntity } from '../entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { RegisterUserDto } from '../dto/create-user.dto';
import * as bcrypt from 'bcrypt';
import { UpdateUserDto } from '../dto/update-user.dto';
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>, // TypeORM repository for UserEntity
  ) {}

  // Create a new user
  async create(registerUserDto: RegisterUserDto) {
    // Check if email already exists
    const exists = await this.userRepository.findOne({
      where: { email: registerUserDto.email },
    });
    if (exists) throw new ConflictException('Email already exists');
    // Hash password before saving
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(registerUserDto.password, salt);
    // Create a new user instance
    const user = this.userRepository.create({
      email: registerUserDto.email,
      password: hashedPassword,
    });
    // Save the new user to the database
    return this.userRepository.save(user);
  }

  // Find a user by email
  async findByEmail(email: string) {
    return this.userRepository.findOne({ where: { email } });
  }

  // Find a user by ID
  async findById(id: number) {
    return this.userRepository.findOne({ where: { id } });
  }

  /**
   * Update logged-in user's profile
   *
   * 1. Find user by ID from JWT
   * 2. Check if new email is unique
   * 3. Update first_name, last_name if provided
   * 4. Hash password before updating if provided
   * 5. Save updated user to DB
   */
  async updateProfile(
    userRequest: { id: string },
    updateUserDto: UpdateUserDto,
  ) {
    // 1️ Fetch the user from DB
    const user = await this.userRepository.findOne({
      where: { id: Number(userRequest.id) },
    });
    if (!user) throw new NotFoundException('User not found');

    // 2️ Check if email is being updated and is unique
    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const exists = await this.userRepository.findOne({
        where: { email: updateUserDto.email },
      });
      if (exists) throw new ConflictException('Email already in use');
      user.email = updateUserDto.email;
    }

    // 3️ Update first name if provided
    if (updateUserDto.first_name) {
      user.first_name = updateUserDto.first_name;
    }

    if (updateUserDto.address) {
      user.address = updateUserDto.address;
    }

    if (updateUserDto.mobile) {
      user.mobile = updateUserDto.mobile;
    }

    // 4️ Update last name if provided
    if (updateUserDto.last_name) {
      user.last_name = updateUserDto.last_name;
    }

    // 5️ Update password securely
    if (updateUserDto.password) {
      if (updateUserDto.password.length < 6) {
        throw new BadRequestException('Password must be at least 6 characters');
      }
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(updateUserDto.password, salt);
    }

    // 6️ Save the updated user to DB
    return this.userRepository.save(user);
  }
}
