import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from 'src/shared/enums/user-role.enum';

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

  @ApiProperty({ enum: UserRole, example: UserRole.CUSTOMER })
  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.CUSTOMER,
  })
  role: UserRole;

  @ApiProperty({ example: 'hashedpassword' })
  @Column({ type: 'varchar' })
  password: string;

  @CreateDateColumn({ type: 'timestamp' }) // timestamp universally supported
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;
}
