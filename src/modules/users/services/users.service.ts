import { Injectable, ConflictException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { UserEntity } from '../entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { RegisterUserDto } from '../dto/create-user.dto';
import * as bcrypt from 'bcrypt';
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
}
