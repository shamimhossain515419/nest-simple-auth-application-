import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from 'src/shared/enums/user-role.enum';
import * as bcrypt from 'bcrypt';

@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn() // auto increment primary key, DB agnostic
  id: number;

  @ApiProperty({ example: 'user@example.com' })
  @Column({ unique: true })
  email: string;

  @ApiProperty({ example: '01214745841' })
  @Column({ unique: true, nullable: true })
  mobile: string;

  @ApiProperty({ example: 'Md. Shamim Hossain' })
  @Column({ type: 'varchar', nullable: true })
  first_name?: string;

  @ApiProperty({ example: 'Hossain' })
  @Column({ type: 'varchar', nullable: true })
  last_name?: string;

  @ApiProperty({ example: 'Dhaka, Bangladesh' })
  @Column({ type: 'varchar', nullable: true })
  address?: string;

  @ApiProperty({ example: 'Dhaka, Bangladesh' })
  @Column({ type: 'boolean', nullable: true, default: false })
  is_verified?: boolean;

  @ApiProperty({ enum: UserRole, example: UserRole.CUSTOMER })
  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.CUSTOMER,
  })
  role: UserRole;

  @ApiProperty({ example: 'hashedpassword' })
  @Column({ type: 'varchar', nullable: true })
  password: string;
  @BeforeInsert()
  @BeforeUpdate()
  async hashPassword() {
    if (this.password) {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    }
  }

  @ApiProperty({ example: 'https://example.com' })
  @Column({ type: 'varchar', nullable: true })
  avatar: string;

  @CreateDateColumn({ type: 'timestamp' }) // timestamp universally supported
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;
}
