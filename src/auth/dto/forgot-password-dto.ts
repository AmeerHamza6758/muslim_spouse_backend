import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, Matches } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ required: true, type: 'string', example: 'user@example.com' })
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  @Matches(/^\S+@\S+\.\S+$/, { message: 'Email must not contain spaces' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  readonly email: string;
}
