import {
  Controller,
  Post,
  Body,
  Patch,
  UseGuards,
  UploadedFile,
  UseInterceptors,
  Get,
  Query,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  Param,
  Delete,
  ConflictException,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { GetUser } from '@app/common/decorators/get-user.decorator';
import { User } from './entities/user.entity';
import { ProfileDto } from './dto/update-profile.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as path from 'path';
import { CommonService, UPLOAD_TYPE_ENUM } from '@app/common';
import {
  FilterRegistrationTrendsDto,
  FilterUserDto,
} from './dto/filter-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UploadDto, UploadIntroTypeDto } from './dto/upload.dto';
import { OauthSaveDto } from './dto/oauth-save.dto';
import { UserAnswer } from 'src/questions/entities/user-answer.entity';
import { UpdateFcmTokenDto } from './dto/update-fcm-token.dto';
import { ChangeStatusDto } from './dto/change-status.dto';
import { ImageAccessRequestsService } from 'src/portfolio-images/image-access-request.service';
import { unlink } from 'fs/promises';
import { ImageModerationService } from 'src/image_moderation/image-moderation.service';

@Controller('users')
@ApiBearerAuth()
@ApiTags('Users')
@UseGuards(AuthGuard())
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly commonService: CommonService,
    private readonly ImageAccessRequestsService: ImageAccessRequestsService,
    private readonly imageModerationService: ImageModerationService,
   
  ) { }

  @Post()
  create(@Body() body: CreateUserDto) {
    return this.usersService.create(body);
  }

  @Post('logout')
  async logout(@GetUser() user: User) {
    return await this.usersService.logout(user);
  }

  @Post('reset-account')
  async resetAccount(@GetUser() user: User) {
    return await this.usersService.resetAccount(user);
  }

  @Post('upload')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './public/users/intro',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  async upload(
    @GetUser() user: User,
    @Body() body: UploadIntroTypeDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (file) {
      if (body.type === UPLOAD_TYPE_ENUM.AUDIO) {
        user.audio_intro = file.path;
      } else if (body.type === UPLOAD_TYPE_ENUM.VIDEO) {
        user.video_intro = file.path;
      } else {
        throw new NotFoundException('Type not found');
      }
      user = await this.usersService.saveUser(user);
    }

    return user;
  }

  @Post('oauth')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './public/users/oauth',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  async oauth(
    @GetUser() currentUser: User,
    @Body() body: OauthSaveDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const user = await this.usersService.findBy({
      where: { id: currentUser.id },
    });

    if (!user) throw new Error('User not found');
    if (!file) throw new BadRequestException('Please provide oauth proof');

    const allowedImageTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ];
    const allowedPdfType = 'application/pdf';

    if (allowedImageTypes.includes(file.mimetype)) {
      try {
        await this.imageModerationService.validateImageSafety(file.path);
      } catch (err) {
        await unlink(file.path).catch((fsErr) => {
          console.error('Failed to delete image file:', fsErr.message);
        });
        throw err;
      }
    } else if (file.mimetype === allowedPdfType) {
    } else {
      await unlink(file.path).catch((err) => {
        console.error('Failed to delete unsupported file:', err.message);
      });
      throw new BadRequestException('Only image or PDF files are allowed.');
    }

    user.oauth_proof = file.path;
    await this.usersService.saveUser(user);

    return user;
  }

  @Post('kyc')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './public/users/intro',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  async kyc(
    @GetUser() user: User,
    @Body() body: UploadDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (file) {
      const allowedImageTypes = [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
      ];

      if (!allowedImageTypes.includes(file.mimetype)) {
        await unlink(file.path).catch((err) => {
          console.error('Failed to delete non-image file:', err.message);
        });
        throw new BadRequestException('Only image files are allowed.');
      }

      try {
        await this.imageModerationService.validateImageSafety(file.path);
      } catch (err) {
        await unlink(file.path).catch((fsErr) => {
          console.error('Failed to delete file:', fsErr.message);
        });

        throw err;
      }

      user = await this.usersService.saveUser({
        ...user,
        kyc_image: file.path,
      });
    }
    return user;
  }

  @Patch()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './public/users',
        filename: (req, file, callback) => {
          const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
    }),
  )
  async update(
    @GetUser() user: User,
    @Body() body: ProfileDto,
    @UploadedFile() image?: Express.Multer.File,
  ) {
    if (image) {
      try {
        await this.imageModerationService.validateImageSafety(image.path);
      } catch (err) {
        await unlink(image.path).catch((fsErr) => {
          console.error('Failed to delete file:', fsErr.message);
        });
        throw err;
      }
    }

    if (image) {
      user.profile_pic = image.path;
    }

    if (body.location) {
      user.location = body.location;
    }
    if (body.dob) {
      user.dob = new Date(body.dob);
      user.age = this.commonService.calculateAge(user.dob);
    }

    if (body.gender) {
      user.gender = body.gender;
    }

    if (body.lat && body.long) {
      user.lat = body.lat;
      user.long = body.long;
      user.location = body.location;
      const coordinates = {
        type: 'Point' as const,
        coordinates: [parseFloat(body.lat), parseFloat(body.long)],
      };
      user.coordinates = coordinates;
    }

    if (body.height) {
      user.height = body.height;
    }

    if (body.bio) {
      user.bio = body.bio;
    }

    if (body.name) {
      user.name = body.name;
    }

    if (body.email) {
      user.email = body.email;
    }

    if (body.phone_number) {
      const existingUser = await this.usersService.findBy({
        where: { phone_number: body.phone_number },
      });

      if (existingUser && existingUser.id !== user.id) {
        throw new ConflictException('Phone number is already in use by another user');
      }

      user.phone_number = body.phone_number;
    }

    if (body.my_ideal_spouse) {
      user.my_ideal_spouse = body.my_ideal_spouse;
    }

    return this.usersService.saveUser(user);
  }

  @Get('profile')
  async getProfile(@GetUser() user: User) {
    const profile: any = await this.usersService.findBy({
      where: { id: user.id },
      relations: [
        'portfolio_images',
        'interests',
        'answers.question.title',
        'answers.question.answers',
        'answers.questionAnswer',
      ],
    });
    const profileAnswers = profile?.answers.filter(
      (obj: any) => obj.question.show_on_profile,
    );
    profile['profileAnswers'] = profileAnswers;
    delete profile?.reset_password_expires;
    delete profile?.reset_password_token;
    delete profile?.password;
    return profile;
  }

  @Get('interests')
  async getUserInterests(@GetUser() user: User) {
    const newUser = await this.usersService.findBy({
      where: { id: user.id },
      relations: ['interests'],
    });
    return newUser?.interests;
  }

  @Get('dashboard')
  getDashboard(@GetUser() user: User) {
    if (!user.isAdmin) throw new ForbiddenException();
    return this.usersService.getDashboard();
  }

  @Get('trends')
  getTrends(
    @GetUser() user: User,
    @Query() query: FilterRegistrationTrendsDto,
  ) {
    if (!user.isAdmin) throw new ForbiddenException();
    return this.usersService.getRegistrationTrends(query);
  }

  @Get('')
  findAll(@GetUser() user: User, @Query() query: FilterUserDto) {
    if (!user.isAdmin) throw new ForbiddenException();
    return this.usersService.findAll(query);
  }

  @Get(':id')
  // async getUserDetails(@GetUser() user: User, @Param('id') id: number) {
  //   const profile = await this.usersService.findBy({
  //     where: { id },
  //     relations: [
  //       'portfolio_images',
  //       'interests',
  //       'answers.question.title',
  //       'answers.questionAnswer',
  //       'receivedInteractions',
  //     ],
  //   });

  //   if (!profile) throw new NotFoundException('User not found');

  //   if (
  //     profile?.portfolio_images &&
  //     profile.portfolio_images.length &&
  //     !user.isAdmin
  //   ) {
  //     profile.portfolio_images =
  //       await this.ImageAccessRequestsService.maskImages(
  //         profile.portfolio_images,
  //         profile,
  //         user,
  //       );
  //   }

  //   profile['requests'] = await this.ImageAccessRequestsService.getUserRequests(
  //     profile,
  //     user,
  //   );

  //   const interaction = profile?.receivedInteractions.find(
  //     (i) => i.user_id === user.id,
  //   );
  //   profile['interaction_type'] = interaction
  //     ? interaction.interaction_type
  //     : null;

  //   delete profile?.reset_password_expires;
  //   delete profile?.reset_password_token;
  //   delete profile?.password;
  //   delete (profile as any).receivedInteractions;

  //   // Check if current user has blocked the profile user
  //   const isBlocked = await this.blockRepository.findOne({
  //     where: [
  //       { blocker: { id: user.id }, blockedUser: { id: profile.id } },
  //     ],
  //   });
  //   profile['isBlocked'] = isBlocked;
  //   return profile;
  // }
  async getUserDetails(@GetUser() user: User, @Param('id') id: number) {
    const profile = await this.usersService.findUserById(user, id);
    return profile;
  }


  @Patch('change-password')
  changePassword(@GetUser() user: User, @Body() body: ChangePasswordDto) {
    if (!user.isAdmin) throw new ForbiddenException();
    return this.usersService.changePassword(user, body);
  }

  @Patch(':id/status')
  changeStatus(@Param('id') id: number, @Body() body: ChangeStatusDto) {
    return this.usersService.changeStatus(id, body);
  }

  @Patch('fcm-token')
  async updateFcmToken(
    @GetUser() user: User,
    @Body() updateFcmTokenDto: UpdateFcmTokenDto,
  ) {
    return await this.usersService.saveUser({
      ...user,
      fcm_token: updateFcmTokenDto.fcmToken,
    });
  }

  @Delete()
  delete(@GetUser() user: User) {
    return this.usersService.deleteAccount(user);
  }
}
