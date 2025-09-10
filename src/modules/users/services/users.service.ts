import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { UserEntity } from '../entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { RegisterUserDto } from '../dto/create-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { MailService } from 'src/modules/mail/services/mail/mail.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>, // TypeORM repository for UserEntity
    private readonly mailService: MailService, // MailService to send OTP emails
    private readonly dataSource: DataSource, // TypeORM data source for transactions
  ) {}

  /**
   * Create a new user
   * 1. Starts a transaction using QueryRunner.
   * 2. Checks if the email is already registered.
   * 3. If not, sends OTP via MailService.
   * 4. Rolls back transaction if any error occurs.
   * @param registerUserDto - DTO containing user registration info
   * @returns Result of OTP sending process
   */
  async create(registerUserDto: RegisterUserDto) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Check if email already exists
      const exists = await this.userRepository.findOne({
        where: { email: registerUserDto.email },
      });
      if (exists) throw new ConflictException('Email already exists');

      // Delegate OTP sending to MailService
      return await this.mailService.sendOtp(
        registerUserDto,
        queryRunner.manager,
      );
    } catch (error: any) {
      // Rollback the transaction in case of error
      await queryRunner.rollbackTransaction();

      // Throw a BadRequestException with the error details
      throw new BadRequestException(error);
    } finally {
      // Release the query runner to free up resources
      await queryRunner.release();
    }
  }

  /**
   * Find a user by email
   * @param email - Email to search
   * @returns UserEntity or null
   */
  async findByEmail(email: string) {
    return this.userRepository.findOne({ where: { email } });
  }

  /**
   * Find a user by ID
   * @param id - User ID
   * @returns UserEntity or null
   */
  async findById(id: number) {
    return this.userRepository.findOne({ where: { id } });
  }

  /**
   * Update logged-in user's profile
   * Steps:
   * 1. Fetch the user from DB using ID from JWT
   * 2. Check if email is being updated and ensure it's unique
   * 3. Update first_name, last_name, address if provided
   * 4. Check if mobile number is updated and ensure uniqueness
   * 5. Update password if provided
   * 6. Save the updated user in the DB
   * @param userRequest - Object containing user ID from JWT
   * @param updateUserDto - DTO containing updated fields
   * @returns Updated UserEntity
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

    // 2️ Update email if provided and ensure it's unique
    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const exists = await this.userRepository.findOne({
        where: { email: updateUserDto.email },
      });
      if (exists) throw new ConflictException('Email already in use');
      user.email = updateUserDto.email;
    }

    // 3️ Update first_name and last_name if provided
    if (updateUserDto.first_name) {
      user.first_name = updateUserDto.first_name;
    }
    if (updateUserDto.last_name) {
      user.last_name = updateUserDto.last_name;
    }

    // 4️ Update address if provided
    if (updateUserDto.address) {
      user.address = updateUserDto.address;
    }

    // 5️ Update mobile if provided and ensure uniqueness
    if (updateUserDto.mobile) {
      const exists = await this.userRepository.findOne({
        where: { mobile: updateUserDto.mobile },
      });
      if (exists) throw new ConflictException('Mobile already in use');
      user.mobile = updateUserDto.mobile;
    }

    // 6️ Update password if provided
    if (updateUserDto.password) {
      user.password = updateUserDto.password;
    }

    // Save the updated user to the database
    return this.userRepository.save(user);
  }
}
