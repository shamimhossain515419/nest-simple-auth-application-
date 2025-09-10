import { Injectable, RequestTimeoutException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { EntityManager, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Transporter } from 'nodemailer';
import { OTP } from '../../entities/otp.entity';
import { MailTransporter } from '../../providers/mailTransporter.provider';
import { RegisterUserDto } from 'src/modules/users/dto/create-user.dto';

@Injectable()
export class MailService {
  constructor(
    /**
     * Inject OTP repository to handle OTP database operations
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
   * Steps:
   * 1️⃣ Generate a random 4-digit OTP
   * 2️⃣ Hash OTP before saving for security
   * 3️⃣ Check if OTP already exists for this email
   * 4️⃣ Create or update OTP record with expiry and attempt count
   * 5️⃣ Send OTP email using MailTransporter
   *
   * @param user - RegisterUserDto containing email and user info
   * @param entityManager - Optional EntityManager for transactional operations
   * @returns Saved OTP entity
   */
  public async sendOtp(
    user: RegisterUserDto,
    entityManager?: EntityManager,
  ): Promise<OTP> {
    // 1️⃣ Generate random 4-digit OTP
    const otp_code = Math.floor(1000 + Math.random() * 9000).toString();
    console.log(otp_code, 'Generated OTP');

    // 2️⃣ Hash the OTP before saving
    const salt = await bcrypt.genSalt();
    const hashedOTP = await bcrypt.hash(otp_code, salt);

    // 3️⃣ Check if an OTP already exists for this email
    const existingOtp = await this.userOTPRepository.findOne({
      where: { email: user.email },
    });

    let otpData: OTP;

    if (existingOtp) {
      // 4️⃣ If OTP exists → update it
      existingOtp.otp_code = hashedOTP;
      existingOtp.attempt = existingOtp.attempt + 1; // Increment attempt count
      existingOtp.expire_at = new Date(Date.now() + 60000); // Reset expiry time (1 minute)
      otpData = await this.userOTPRepository.save(existingOtp);
    } else {
      // 4️⃣ If OTP does not exist → create a new one
      otpData = this.userOTPRepository.create({
        email: user.email,
        otp_code: hashedOTP,
        attempt: 1,
        expire_at: new Date(Date.now() + 60000), // 1 minute expiry
      });

      try {
        otpData = await this.userOTPRepository.save(otpData);
      } catch (error) {
        throw new RequestTimeoutException(error, {
          description: 'Could not save the OTP data',
        });
      }
    }

    // 5️⃣ Send OTP via email
    const htmlContent = this.getOtpEmailTemplate(otp_code, user.email);
    await this.sendEmail(user.email, 'Welcome to Sell Unic', htmlContent);

    return otpData;
  }

  /**
   * Helper function to generate OTP email HTML template
   *
   * @param otp_code - Plain OTP code
   * @param userEmail - Recipient email address
   * @returns HTML string for email body
   */
  private getOtpEmailTemplate(otp_code: string, userEmail: string): string {
    const verifyUrl = `${process.env.FRONTEND_URL}/verify-email?email=${encodeURIComponent(
      userEmail,
    )}&otp=${otp_code}`;

    return `
    <div style="font-family: Arial, sans-serif; color: #333; padding: 20px;">
      <h2>Verify Your Email Address</h2>
      <p>Or click the button below to verify directly:</p>
      <a href="${verifyUrl}" 
         style="display: inline-block; padding: 12px 20px; margin-top: 15px;
                background-color: #4CAF50; color: white; text-decoration: none;
                border-radius: 6px; font-weight: bold;">
        Verify Email Address
      </a>
      <p>This link will expire in 60 seconds.</p>
    </div>
  `;
  }

  /**
   * Send email using MailTransporter
   *
   * @param to - Recipient email
   * @param subject - Email subject
   * @param html - HTML body content
   */
  public async sendEmail(
    to: string,
    subject: string,
    html: string,
  ): Promise<void> {
    const transporter: Transporter =
      await this.mailTransporter.createTransporter();

    try {
      await transporter.sendMail({
        from: 'shamim@xorset.com', // Sender email
        to,
        subject,
        html,
      });
    } catch (error) {
      throw new RequestTimeoutException(error, {
        description: "Can't send the email",
      });
    }
  }
}
