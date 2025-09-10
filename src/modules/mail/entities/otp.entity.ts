import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class OTP {
  /**
   * Primary key
   */
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email?: string;

  @Column({
    type: 'varchar',
    nullable: true,
  })
  mobile?: string;

  @Column({
    type: 'varchar',
    length: 512,
    nullable: false,
  })
  otp_code: string;

  /**
   * attempt
   */
  @Column({
    type: 'int',
    nullable: false,
    default: 0,
  })
  attempt: number;

  /**
   * expire at
   */
  @Column({
    type: 'timestamp',
    nullable: false,
  })
  expire_at: Date;

  @CreateDateColumn({ type: 'timestamp' }) // timestamp universally supported
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;
}
