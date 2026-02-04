import {
  ParseFilePipe,
  MaxFileSizeValidator,
  FileValidator,
} from '@nestjs/common';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
];

export const MAX_IMAGE_SIZE = 50000000; // 50MB

export class ImageTypeValidator extends FileValidator<{ allowedTypes: string[] }> {
  constructor() {
    super({ allowedTypes: ALLOWED_IMAGE_MIME_TYPES });
  }

  isValid(file?: Express.Multer.File): boolean {
    if (!file || !file.mimetype) {
      return false;
    }
    return this.validationOptions.allowedTypes.includes(file.mimetype);
  }

  buildErrorMessage(): string {
    return `File type not allowed. Allowed types: ${this.validationOptions.allowedTypes.join(', ')}`;
  }
}

export const imageFileValidator = (fileIsRequired = true) =>
  new ParseFilePipe({
    validators: [
      new MaxFileSizeValidator({ maxSize: MAX_IMAGE_SIZE }),
      new ImageTypeValidator(),
    ],
    fileIsRequired,
  });
