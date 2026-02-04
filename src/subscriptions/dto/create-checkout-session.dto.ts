import { IsNotEmpty, IsNumber, IsString, IsUrl, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCheckoutDto {
  @IsNumber()
  @IsNotEmpty()
  @Min(1)
  @ApiProperty({
    description: 'Plan ID to subscribe to',
    example: 1,
    required: true,
  })
  plan_id: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'URL to redirect after successful payment',
    example: 'https://yourapp.com/subscription/success?session_id={CHECKOUT_SESSION_ID}',
    required: true,
  })
  success_url: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({
    description: 'URL to redirect after cancelled payment',
    example: 'https://yourapp.com/subscription/cancel',
    required: true,
  })
  cancel_url: string;
}