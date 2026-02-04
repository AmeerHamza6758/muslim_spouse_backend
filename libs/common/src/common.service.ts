import { HttpService } from '@nestjs/axios';
import {
  Injectable,
  Inject,
  UnauthorizedException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as admin from 'firebase-admin';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class CommonService {
  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
    @Optional()
    @Inject('FIREBASE_ADMIN')
    private readonly firebaseAdmin?: admin.app.App,
  ) {}

  // password hash
  async generatePasswordHash(password: string): Promise<string> {
    const salt: string = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
  }
  // compare passwords
  async comparePasswords(password: string, hashedPassword: string) {
    return await bcrypt.compare(password, hashedPassword);
  }

  generateOtp(length: number = 4): string {
    if (this.configService.get<string>('NODE_ENV') === 'dev') {
      return '0000';
    }
    const min = Math.pow(10, length - 1);
    const max = Math.pow(10, length) - 1;
    return Math.floor(min + Math.random() * (max - min)).toString();
  }

  setExpiresAt(minutes: number = 5) {
    const expires_at = new Date();
    expires_at.setMinutes(expires_at.getMinutes() + minutes);
    return expires_at;
  }

  getAppName() {
    return this.configService.get<string>('APP_NAME');
  }

  getAppEmail() {
    return this.configService.get<string>('APP_EMAIL');
  }

  getFrontendUrl() {
    return this.configService.get<string>('FRONT_END_PATH');
  }

  calculateAge(dob: Date): number {
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDifference = today.getMonth() - dob.getMonth();

    // If the birth date hasn't occurred yet this year, subtract one from the age
    if (
      monthDifference < 0 ||
      (monthDifference === 0 && today.getDate() < dob.getDate())
    ) {
      age--;
    }

    return age;
  }

  async fetchGoogleUserProfile(access_token: string) {
    // First, try to verify as Firebase ID token
    if (this.firebaseAdmin) {
      try {
        const decodedToken = await this.firebaseAdmin
          .auth()
          .verifyIdToken(access_token);
        
        // Extract user info from Firebase token
        return {
          sub: decodedToken.uid,
          email: decodedToken.email || '',
          picture: decodedToken.picture || '',
          name: decodedToken.name || '',
        };
      } catch (firebaseError) {
        // If Firebase verification fails, fall back to Google OAuth2 API
        // This handles cases where a Google OAuth2 access token is provided
        // Log the error for debugging but continue to try OAuth2 API
        console.log('Firebase token verification failed, trying OAuth2 API');
      }
    }

    // Fallback to Google OAuth2 API with Authorization header
    try {
      const response = await lastValueFrom(
        this.httpService.get('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: {
            Authorization: `Bearer ${access_token}`,
          },
        }),
      );
      return response.data;
    } catch (error) {
      // If both methods fail, throw a clear error
      const errorMessage =
        error?.response?.status === 401
          ? 'Invalid or expired authentication token'
          : 'Failed to fetch user profile from authentication provider';
      throw new UnauthorizedException(errorMessage);
    }
  }

  async generateSlug(
    title: string,
    checkSlugExists: (slug: string) => Promise<boolean>,
  ): Promise<string> {
    let baseSlug = title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!baseSlug) {
      baseSlug = 'untitled';
    }

    let slug = baseSlug;
    let counter = 1;
    let exists = await checkSlugExists(slug);

    while (exists) {
      slug = `${baseSlug}-${counter}`;
      exists = await checkSlugExists(slug);
      counter++;
    }

    return slug;
  }
}
