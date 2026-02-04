import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  CreateRegisterAuthDto,
  GenerateOtpDto,
  VerifyOtpDto,
} from './dto/create-auth.dto';
import { UsersService } from 'src/users/users.service';
import {
  CommonService,
  EMAIL_SUBJECTS,
  EMAIL_TEMPLATES,
  GoogleResponseDto,
  OTP_TYPES,
  PROCESS_NAME,
  QUEUE_NAMES,
} from '@app/common';
import { JwtService } from '@nestjs/jwt';
import { User } from 'src/users/entities/user.entity';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
// MailerService removed - using queue-based email sending only
import { CreatePhoneRegisterAuthDto } from './dto/create-phone-register.dto';
import { MoreThan, Not } from 'typeorm';
import { LoginDto } from './dto/login.body';
import { SocialAuthDto } from './dto/social-auth.dto';
import * as crypto from 'crypto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { TwilioService } from 'src/twilio/twilio.service';
import { StripeService } from 'src/stripe/stripe.service';
import { SubscriptionsService } from 'src/subscriptions/subscriptions.service';
import { Inject, forwardRef } from '@nestjs/common';

@Injectable()
export class AuthService {
  constructor(
    @InjectQueue(QUEUE_NAMES.EMAILS) private readonly emailQueue: Queue,
    private readonly userService: UsersService,
    private readonly commonService: CommonService,
    private readonly jwtService: JwtService,
    private readonly twilioService: TwilioService,
    private readonly stripeService: StripeService,
    @Inject(forwardRef(() => SubscriptionsService))
    private readonly subscriptionsService: SubscriptionsService,
  ) {}

  generateToken(user: User, jwtSignOptions?: object) {
    return this.jwtService.sign(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        phone_number: user.phone_number,
      },
      jwtSignOptions,
    );
  }

  async adminLogin(body: LoginDto) {
    const { email, password } = body;
    const user = await this.userService.findBy({ where: { email } });
    if (!user || !user.password)
      throw new UnauthorizedException('Invalid email or password');
    const isMatched = await this.commonService.comparePasswords(
      password,
      user.password,
    );
    if (!isMatched)
      throw new UnauthorizedException('Invalid email or password');
    const token = this.generateToken(user);
    delete user.password;
    delete user.reset_password_expires;
    delete user.reset_password_token;
    return {
      user,
      token,
    };
  }

  async create(body: CreateRegisterAuthDto) {
    const { email } = body;
    let user = await this.userService.findBy({ where: { email } });

    if (user?.status === false)
      throw new UnauthorizedException(
        'Account disabled please contact administrator',
      );

    if (!user) {
      user = await this.userService.create({
        email,
      });
    }
    return await this.generateOtp({ email: user.email });
  }

  async savePhone(user: User, body: CreatePhoneRegisterAuthDto) {
    const { phone_number, name } = body;
    console.log(phone_number, name);

    const exists = await this.userService.findBy({
      where: {
        id: Not(user.id),
        phone_number,
      },
    });

    console.log(exists);

    if (exists)
      throw new NotFoundException('User with this phone already exists');
    await this.userService.create({
      ...user,
      phone_number,
      name,
    });

    console.log('user created');

    return await this.generateOtp({ phone_number });
  }

  async generateOtp(body: GenerateOtpDto) {
    const { email, phone_number } = body;
    console.log(email, phone_number);

    const searchCriteria = email ? { email } : { phone_number };
    const user = await this.userService.findBy({ where: searchCriteria });

    console.log(user);

    if (!user) throw new NotFoundException('User not found');

    const otpDetails = {
      user_id: user.id,
      otp: this.commonService.generateOtp(4),
      expires_at: this.commonService.setExpiresAt(),
      type: email ? OTP_TYPES.EMAIL : OTP_TYPES.PHONE,
    };

    console.log(otpDetails);

    await this.userService.saveOtp(otpDetails);
    // send otp to email
    if (email) {
      await this.emailQueue.add(PROCESS_NAME.SEND_EMAILS, {
        to: email,
        subject: EMAIL_SUBJECTS.OTP_VERIFICATION,
        template: EMAIL_TEMPLATES.OTP_VERIFICATION,
        context: {
          otp: otpDetails.otp,
          company_name: this.commonService.getAppName(),
          company_email: this.commonService.getAppEmail(),
        },
      });
    }
    const otp = 1234;
    if (phone_number) {
      console.log('here phone number if');
      await this.twilioService.sendOtp(phone_number, otp);
    }
    return user;
  }

  async verifyOtp(verifyOtp: VerifyOtpDto) {
    const { phone_number, email, otp } = verifyOtp;
    const searchCriteria = email ? { email } : { phone_number };
    const user = await this.userService.findBy({ where: searchCriteria });
    if (!user) throw new NotFoundException('User not found');
    const otpVerify = await this.userService.verifyOtp(
      user.id,
      email ? OTP_TYPES.EMAIL : OTP_TYPES.PHONE,
      otp,
    );
    if (!otpVerify) throw new UnauthorizedException('Invalid OTP');

    const updateField = email
      ? { email_verified_at: new Date() }
      : { phone_verified_at: new Date() };

    const updatedUser = await this.userService.updateUser(user, updateField);

    // Handle Stripe customer creation and FREE plan subscription for email verification
    let userWithStripe = updatedUser;
    if (email && updatedUser.email) {
      if (!updatedUser.stripe_cust_id) {
        const stripeCustomer = await this.stripeService.createCustomer(
          updatedUser,
        );
        // Save the Stripe customer ID to the user
        userWithStripe = await this.userService.updateUser(updatedUser, {
          stripe_cust_id: stripeCustomer.id,
        });

        // Automatically subscribe user to FREE plan after Stripe customer creation
        try {
          await this.subscriptionsService.subscribeUserToFreePlan(userWithStripe.id);
        } catch (error) {
          // Log error but don't fail registration if FREE plan subscription fails
          console.error(`Failed to subscribe user ${userWithStripe.id} to FREE plan:`, error.message);
        }
      }
    }

    if (userWithStripe.email_verified_at) {
      const token = this.generateToken(userWithStripe);
      return {
        user: userWithStripe,
        token,
      };
    }
    return {
      user: userWithStripe,
    };
  }

  async googleAuth(body: SocialAuthDto) {
    const { accessToken } = body;
    const userInfo: GoogleResponseDto =
      await this.commonService.fetchGoogleUserProfile(accessToken);
    let user = await this.userService.findBy({
      where: { email: userInfo.email },
    });
    if (!user) {
      user = await this.userService.create({
        name: userInfo.name,
        email: userInfo.email,
        profile_pic: userInfo.picture,
        email_verified_at: new Date(),
      });
    }

    // Handle Stripe customer creation and FREE plan subscription
    let userWithStripe = user;
    if (user.email && !user.stripe_cust_id) {
      const stripeCustomer = await this.stripeService.createCustomer(user);
      // Save the Stripe customer ID to the user
      userWithStripe = await this.userService.updateUser(user, {
        stripe_cust_id: stripeCustomer.id,
      });

      // Automatically subscribe user to FREE plan after Stripe customer creation
      try {
        await this.subscriptionsService.subscribeUserToFreePlan(userWithStripe.id);
      } catch (error) {
        // Log error but don't fail registration if FREE plan subscription fails
        console.error(`Failed to subscribe user ${userWithStripe.id} to FREE plan:`, error.message);
      }
    }

    const token = this.generateToken(userWithStripe);
    return {
      user: userWithStripe,
      token,
    };
  }

  async forgotPassword(email: string) {
    const user = await this.userService.findBy({
      where: { email, isAdmin: true },
    });
    if (!user) throw new NotFoundException('User not found');
    user.reset_password_token = crypto.randomBytes(32).toString('hex');
    user.reset_password_expires = new Date(Date.now() + 3600000);
    await this.userService.saveUser(user);

    // send email
    const resetLink = `${this.commonService.getFrontendUrl()}/reset-password?token=${user.reset_password_token}`;
    await this.emailQueue.add(PROCESS_NAME.SEND_EMAILS, {
      to: email,
      subject: EMAIL_SUBJECTS.RESET_PASSWORD,
      template: EMAIL_TEMPLATES.RESET_PASSWORD,
      context: {
        name: user.name,
        resetLink,
        year: new Date().getFullYear(),
        appName: this.commonService.getAppName(),
      },
    });
    return {
      message: 'A reset password link has been sent to you email',
    };
  }

  async resetPassword(body: ResetPasswordDto) {
    const { token, new_password } = body;
    const user = await this.userService.findBy({
      where: {
        reset_password_token: token,
        reset_password_expires: MoreThan(new Date()),
      },
    });

    if (!user) throw new BadRequestException('Invalid or expired token');

    await this.userService.saveUser({
      ...user,
      password: await this.commonService.generatePasswordHash(new_password),
      reset_password_expires: null,
      reset_password_token: null,
    });

    return {
      message: 'Password changes successfully!',
    };
  }
}
