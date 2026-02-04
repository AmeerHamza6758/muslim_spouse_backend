import {
  Controller,
  Post,
  Body,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  CreateRegisterAuthDto,
  GenerateOtpDto,
  VerifyOtpDto,
} from './dto/create-auth.dto';
import { LoginDto } from './dto/login.body';
import { Throttle } from '@nestjs/throttler';
import { CreatePhoneRegisterAuthDto } from './dto/create-phone-register.dto';
import { AuthGuard } from '@nestjs/passport';
import { GetUser } from '@app/common';
import { User } from 'src/users/entities/user.entity';
import { ApiBearerAuth } from '@nestjs/swagger';
import { SocialAuthDto } from './dto/social-auth.dto';
import { ForgotPasswordDto } from './dto/forgot-password-dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() body: CreateRegisterAuthDto) {
    return this.authService.create(body);
  }

  @Post('register-phone')
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  registerPhone(
    @GetUser() user: User,
    @Body() body: CreatePhoneRegisterAuthDto,
  ) {
    return this.authService.savePhone(user, body);
  }

  @Post('social-auth')
  public socialAuth(@Body() body: SocialAuthDto) {
    return this.authService.googleAuth(body);
  }

  @Post('admin/login')
  login(@Body() body: LoginDto) {
    return this.authService.adminLogin(body);
  }

  @Post('otp/generate')
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  generateOtp(@Body() generateOtp: GenerateOtpDto) {
    return this.authService.generateOtp(generateOtp);
  }

  @Post('otp/verify')
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  verifyOtp(@Body() verifyOtp: VerifyOtpDto) {
    return this.authService.verifyOtp(verifyOtp);
  }

  @Post('admin/forgot-password')
  forgotPassword(@Body() body: ForgotPasswordDto) {
    return this.authService.forgotPassword(body.email);
  }

  @Post('reset-password')
  async resetPassword(@Body() body: ResetPasswordDto) {
    return this.authService.resetPassword(body);
  }
}
