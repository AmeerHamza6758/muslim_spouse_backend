import { Injectable, BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import * as FormData from 'form-data';
import axios from 'axios';

@Injectable()
export class ImageModerationService {
  private readonly apiUser = process.env.API_USER;
  private readonly apiSecret = process.env.API_SECRET;
  private readonly nodeEnv = process.env.NODE_ENV;

  async validateImageSafety(filePath: string): Promise<void> {
    if (this.nodeEnv === 'dev' || this.nodeEnv === 'development') {
      console.log('Image moderation skipped in development environment');
      return;
    }

    if (!this.apiUser || !this.apiSecret) {
      console.warn(
        'SightEngine API credentials not configured. Image moderation is disabled. ' +
        'Please set API_USER and API_SECRET environment variables to enable image moderation.',
      );
      return;
    }

    const form = new FormData();
    form.append('media', fs.createReadStream(filePath));
    form.append('models', 'nudity,wad,offensive');
    try {
      const response = await axios.post(
        'https://api.sightengine.com/1.0/check.json',
        form,
        {
          headers: form.getHeaders(),
          params: {
            api_user: this.apiUser,
            api_secret: this.apiSecret,
          },
        },
      );

      const result = response.data;

      const nudityRaw = result?.nudity?.raw ?? 0;
      const nudityPartial = result?.nudity?.partial ?? 0;
      const offensiveProb = result?.offensive?.prob ?? 0;
      const weaponProb = result?.weapon?.prob ?? 0;

      if (
        nudityRaw > 0.6 ||
        nudityPartial > 0.5 ||
        offensiveProb > 0.6 ||
        weaponProb > 0.5
      ) {
        throw new BadRequestException('Inappropriate image content detected.');
      }
    } catch (error) {
      const errorData = error?.response?.data;
      const errorMessage = errorData?.message || error.message;

      console.error('SightEngine API Error:', {
        status: error?.response?.status,
        data: errorData,
        message: errorMessage,
      });

      // Provide more helpful error messages
      if (errorData?.code === 381) {
        throw new BadRequestException(
          'SightEngine API credentials are invalid or using demo API. ' +
          'Please create an account at https://sightengine.com and set valid API_USER and API_SECRET in your environment variables.',
        );
      }

      if (error?.response?.status === 401 || error?.response?.status === 403) {
        throw new BadRequestException(
          'SightEngine API authentication failed. Please check your API_USER and API_SECRET credentials.',
        );
      }

      throw new BadRequestException(
        errorMessage || 'Image moderation service error. Please try again.',
      );
    }
  }
}
