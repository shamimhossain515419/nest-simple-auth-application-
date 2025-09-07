import { Injectable, RequestTimeoutException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { EntityManager, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Transporter } from 'nodemailer';
import { OTP } from '../../entities/otp.entity';
import { MailTransporter } from '../../providers/mailTransporter.provider';
import { UserEntity } from 'src/modules/users/entities/user.entity';

@Injectable()
export class MailService {
  constructor(
    /**
     * Inject OTP repository to handle OTP DB operations
     */
    @InjectRepository(OTP)
    private readonly userOTPRepository: Repository<OTP>,

    /**
     * Inject MailTransporter provider for sending emails
     */
    private mailTransporter: MailTransporter,
  ) {}

  /**
   * Generate and send OTP to a user
   *
   * @param user - UserEntity object of the recipient
   * @param entityManager - Optional EntityManager for transactions
   * @returns OTP entity
   */
  public async sendOtp(
    user: UserEntity,
    entityManager?: EntityManager,
  ): Promise<OTP> {
    const manager = entityManager ?? this.userOTPRepository.manager;

    // 1️⃣ Generate random 4-digit OTP
    const otp_code = Math.floor(1000 + Math.random() * 9000).toString();

    // 2️⃣ Hash the OTP before saving to DB
    const salt = await bcrypt.genSalt();
    const hashedOTP = await bcrypt.hash(otp_code, salt);

    // 3️⃣ Create OTP entity
    let newOTPData = manager.create(OTP, {
      email: user.email,
      otp_code: hashedOTP,
      attempt: 1,
      expire_at: new Date(Date.now() + 60000), // expires in 60 seconds
      added_by: user.id, // link to user
    });

    // 4️⃣ Save OTP to DB with error handling
    try {
      newOTPData = await manager.save(OTP, newOTPData);
    } catch (error) {
      throw new RequestTimeoutException(error, {
        description: 'Could not save the OTP data',
      });
    }

    // 5️⃣ Prepare HTML email content
    const htmlContent = this.getOtpEmailTemplate(otp_code);

    // 6️⃣ Send email
    await this.sendEmail(user.email, 'Verify Your OTP', htmlContent);

    return newOTPData;
  }

  /**
   * Resend OTP to a user
   * Increments attempt count and refreshes expiration
   */
  public async resendOTP(user: UserEntity): Promise<OTP> {
    // 1️⃣ Generate new OTP
    const otp_code = Math.floor(1000 + Math.random() * 9000).toString();

    // 2️⃣ Fetch existing OTP record for user
    const existOTP = await this.userOTPRepository.findOne({
      where: { added_by: user.id },
    });

    if (!existOTP) {
      // No existing OTP, create a new one
      return this.sendOtp(user);
    }

    // 3️⃣ Hash new OTP
    const salt = await bcrypt.genSalt();
    const hashedOTP = await bcrypt.hash(otp_code, salt);

    // 4️⃣ Update OTP entity
    existOTP.attempt += 1;
    existOTP.expire_at = new Date(Date.now() + 60000); // 60 seconds expiry
    existOTP.otp_code = hashedOTP;

    // 5️⃣ Save updated OTP
    let updatedOTP: OTP;
    try {
      updatedOTP = await this.userOTPRepository.save(existOTP);
    } catch (error) {
      throw new RequestTimeoutException(error, {
        description: 'Could not save the OTP data',
      });
    }

    // 6️⃣ Send OTP email
    const htmlContent = this.getOtpEmailTemplate(otp_code);
    await this.sendEmail(user.email, 'Verify Your OTP', htmlContent);

    return updatedOTP;
  }

  /**
   * Helper function to generate OTP email HTML
   */
  private getOtpEmailTemplate(otp_code: string): string {
    return `
      <div style="font-family: Arial, sans-serif; text-align: center;">
        <h2 style="color: #333;">Verify Your OTP</h2>
        <p style="font-size: 16px;">Your one-time password (OTP) is:</p>
        <p style="font-size: 24px; font-weight: bold; color: #007bff;">${otp_code}</p>
        <p style="font-size: 14px; color: #555;">Please use this OTP to complete your verification process.</p>
      </div>
    `;
  }

  /**
   * Custom sendEmail function using MailTransporter
   */
  private async sendEmail(
    to: string,
    subject: string,
    html: string,
  ): Promise<void> {
    const transporter: Transporter =
      await this.mailTransporter.createTransporter();

    try {
      await transporter.sendMail({
        from: 'no-reply@asianitinc.com', // sender email
        to,
        subject,
        html,
      });
    } catch (error) {
      throw new RequestTimeoutException(error, {
        description: "Can't send the email.",
      });
    }
  }
}
