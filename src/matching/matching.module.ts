import { Module } from '@nestjs/common';
import { MatchingService } from './matching.service';
import { MatchingController } from './matching.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserAnswer } from 'src/questions/entities/user-answer.entity';
import { AuthModule } from 'src/auth/auth.module';
import { User } from 'src/users/entities/user.entity';
import { UsersModule } from 'src/users/users.module';
import { UserFiltersModule } from 'src/user-filters/user-filters.module';
import { Block } from 'src/chats/entities/block.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserAnswer, User, Block]),
    AuthModule,
    UsersModule,
    UserFiltersModule,
  ],
  controllers: [MatchingController],
  providers: [MatchingService],
})
export class MatchingModule {}
