import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { UsersModule } from 'src/users/users.module';
import { StripeService } from './stripe.service';

@Module({
  imports: [ConfigModule, forwardRef(() => UsersModule)],
  providers: [StripeService],
  exports: [StripeService],
})
export class StripeModule {}
