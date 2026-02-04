import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateSwipeDto } from './dto/create-swipe.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { UserInteraction } from './entities/user-interactions.entity';
import {
  INTERACTION_TYPE,
  NotificationMessages,
} from '@app/common';
import { UsersService } from 'src/users/users.service';
import { NotificationsService } from 'src/notifications/notifications.service';
import { Block } from 'src/chats/entities/block.entity';

@Injectable()
export class SwipeService {
  constructor(
    @InjectRepository(UserInteraction)
    private readonly userInteractionsRepository: Repository<UserInteraction>,
    @InjectRepository(Block)
    private readonly blockRepository: Repository<Block>,
    private readonly userService: UsersService,
    private readonly notificationService: NotificationsService,
  ) {}

  async create(user: User, body: CreateSwipeDto) {
    const { interaction_type, target_user_id } = body;

    // First, find the existing interaction (if any)
    const existingInteraction = await this.userInteractionsRepository.findOne({
      where: { user: { id: user.id }, targetUser: { id: target_user_id } },
    });

    // If an interaction exists, handle it based on the type
    if (existingInteraction) {
      // For Like or Pass, update the existing record (ensure `updated_at` is refreshed)
      if (
        interaction_type === INTERACTION_TYPE.LIKE ||
        interaction_type === INTERACTION_TYPE.PASS
      ) {

        existingInteraction.interaction_type = interaction_type;
        existingInteraction.updated_at = new Date(); // Refresh `updated_at`
        return await this.userInteractionsRepository.save(existingInteraction);
      } else {
        // Allow "Visit" to happen multiple times — no update needed
        return existingInteraction;
      }
    }

    // If no existing interaction, proceed to create a new one
    const targetUser = await this.userService.findBy({
      where: { id: target_user_id },
    });

    if (!targetUser) throw new NotFoundException('Target user not found');

    // Create new interaction for "Like", "Pass", or "Visit"
    const interaction = await this.userInteractionsRepository.save({
      user: { id: user.id },
      targetUser: { id: targetUser?.id },
      interaction_type,
    });

    // Send notification for "Like" or "Visit" interactions (NOT for "Pass")
    if (
      interaction_type === INTERACTION_TYPE.LIKE ||
      interaction_type === INTERACTION_TYPE.VISITED
    ) {
      let title;
      let not_body;
      let type;

      if (interaction_type === INTERACTION_TYPE.LIKE) {
        title = NotificationMessages.PROFILE_LIKE.title;
        not_body = NotificationMessages.PROFILE_LIKE.body(user.name);
        type = INTERACTION_TYPE.LIKE;
      } else if (interaction_type === INTERACTION_TYPE.VISITED) {
        title = NotificationMessages.PROFILE_VISIT.title;
        not_body = NotificationMessages.PROFILE_VISIT.body(user.name);
        type = INTERACTION_TYPE.VISITED;
      }

      // Send the notification for "Like" or "Visit"
      await this.notificationService.create(
        targetUser?.fcm_token as string | null,
        targetUser?.id,
        type,
        title,
        not_body,
        user.id,
        {
          type: type.toString(),
          recipientId: targetUser.id.toString(),
          senderId: user.id?.toString(),
        },
      );
    }

    return interaction;
  }

  async getUserInteractions(user_id: number) {
    // Get all interactions (both sent and received)
    const allInteractions = await this.userInteractionsRepository.find({
      where: [{ user: { id: user_id } }, { targetUser: { id: user_id } }],
      order: { updated_at: 'DESC' },
      relations: ['user', 'targetUser'],
      select: {
        user: {
          id: true,
          email: true,
          name: true,
          dob: true,
          age: true,
          profile_pic: true,
        },
        targetUser: {
          id: true,
          email: true,
          name: true,
          dob: true,
          age: true,
          profile_pic: true,
        },
      },
    });

    // Filter interactions based on subscription features
    const filteredInteractions = await this.filterInteractionsByFeatures(user_id, allInteractions);

    return filteredInteractions;
  }

  /**
   * Filter interactions - excludes blocked users (both directions)
   */
  private async filterInteractionsByFeatures(
    userId: number,
    interactions: UserInteraction[],
  ): Promise<UserInteraction[]> {
    // Get all blocked user IDs (both directions)
    const blockedUserIds = await this.getBlockedUserIds(userId);

    // Filter out interactions with blocked users
    return interactions.filter((interaction) => {
      const otherUserId =
        interaction.user.id === userId
          ? interaction.targetUser.id
          : interaction.user.id;
      return !blockedUserIds.includes(otherUserId);
    });
  }

  /**
   * Get all user IDs that are blocked (either blocked by user or blocked the user)
   */
  private async getBlockedUserIds(userId: number): Promise<number[]> {
    const blocks = await this.blockRepository.find({
      where: [
        { blocker: { id: userId } },
        { blockedUser: { id: userId } },
      ],
      relations: ['blocker', 'blockedUser'],
    });

    const blockedIds = new Set<number>();
    blocks.forEach((block) => {
      if (block.blocker.id === userId) {
        blockedIds.add(block.blockedUser.id);
      } else {
        blockedIds.add(block.blocker.id);
      }
    });

    return Array.from(blockedIds);
  }

  async getUserInteractionsV2(
    user_id: number,
    pagination: PaginationQueryDto,
  ): Promise<{
    results: UserInteraction[];
    count: number;
    page: number;
    perPage: number;
  }> {
    // Get all interactions first
    const allInteractions = await this.userInteractionsRepository.find({
      where: [{ user: { id: user_id } }, { targetUser: { id: user_id } }],
      order: { updated_at: 'DESC' },
      relations: ['user', 'targetUser'],
      select: {
        user: {
          id: true,
          email: true,
          name: true,
          dob: true,
          age: true,
          profile_pic: true,
        },
        targetUser: {
          id: true,
          email: true,
          name: true,
          dob: true,
          age: true,
          profile_pic: true,
        },
      },
    });

    // Filter interactions based on subscription features
    const filteredInteractions = await this.filterInteractionsByFeatures(user_id, allInteractions);

    // Apply pagination to filtered results
    const skip = (pagination.page - 1) * pagination.perPage;
    const paginatedResults = filteredInteractions.slice(skip, skip + pagination.perPage);

    return {
      results: paginatedResults,
      count: filteredInteractions.length,
      page: pagination.page,
      perPage: pagination.perPage,
    };
  }
}
