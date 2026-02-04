import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import * as Twilio from 'twilio';

@Injectable()
export class TwilioService {
  private client: Twilio.Twilio;

  constructor() {
    this.client = Twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN,
    );
  }

  async sendOtp(to: string, otp: number): Promise<any> {
    //   try {
    //     console.log(to, otp);

    //     return await this.client.messages.create({
    //       body: `Your OTP is ${otp}`,
    //       from: process.env.TWILIO_PHONE_NUMBER,
    //       to,
    //     });
    //   } catch (error) {
    //     console.log(error);

    //     throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    //   }
    // }
    console.log(to, otp);
    return;
  }
}
