export class SaveUserOtpDto {
  readonly otp: string;
  readonly user_id: number;
  readonly type: string;
  readonly expires_at: Date;
}
