import { Module, forwardRef } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from 'src/users/users.module';
import { CommonModule, QUEUE_NAMES } from '@app/common';
import { PassportModule } from '@nestjs/passport';
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from './jwt/jwt.strategy';
import { BullModule } from '@nestjs/bull';
import { TwilioModule } from 'src/twilio/twilio.module';
import { StripeModule } from 'src/stripe/stripe.module';
import { SubscriptionsModule } from 'src/subscriptions/subscriptions.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: QUEUE_NAMES.EMAILS,
    }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      useFactory: (configService: ConfigService): JwtModuleOptions => {
        const expiresIn = configService.get<string>('JWT_EXPIRED_IN') || '1d';
        return {
          secret: configService.get<string>('JWT_SECRET') || '',
        signOptions: {
            expiresIn: expiresIn as any,
          },
        };
        },
      inject: [ConfigService],
    }),
    UsersModule,
    CommonModule,
    TwilioModule,
    forwardRef(() => StripeModule),
    forwardRef(() => SubscriptionsModule),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtStrategy, PassportModule],
})
export class AuthModule {}
