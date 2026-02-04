import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'FIREBASE_ADMIN',
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const serviceAccount = {
          type: 'service_account',
          project_id: configService.get<string>('PROJECT_ID'),
          private_key_id: configService.get<string>('PRIVATE_KEY_ID'),
          private_key: configService.get<string>('PRIVATE_KEY')?.replace(/\\n/g, '\n'),
          client_email: configService.get<string>('CLIENT_EMAIL'),
          client_id: configService.get<string>('CLIENT_ID'),
          auth_uri: configService.get<string>('AUTH_URI'),
          token_uri: configService.get<string>('TOKEN_URI'),
          auth_provider_x509_cert_url: configService.get<string>('AUTH_PROVIDER_x509_CERT_URL'),
          client_x509_cert_url: configService.get<string>('CLIENT_x509_CERT_URL'),
          universe_domain: configService.get<string>('UNIVERSE_DOMAIN'),
        };

        if (!serviceAccount.project_id || !serviceAccount.private_key) {
          console.warn('Firebase credentials not configured');
          return null;
        }

        return admin.initializeApp({
          credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
        });
      },
    },
  ],
  exports: ['FIREBASE_ADMIN'],
})
export class FirebaseModule {}
