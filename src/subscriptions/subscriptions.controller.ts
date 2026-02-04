import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  ForbiddenException,
  ParseIntPipe,
} from '@nestjs/common';
import { SubscriptionsService } from './subscriptions.service';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { PlanQueryDto } from './dto/plan-query.dto';
import { SubscriptionQueryDto } from './dto/subscription-query.dto';
import { AssignFeatureToPlanDto } from './dto/assign-feature-to-plan.dto';
import { TrackFeatureUsageDto } from './dto/track-feature-usage.dto';
import { AuthGuard } from '@nestjs/passport';
import { GetUser } from '@app/common';
import { User } from 'src/users/entities/user.entity';
import { SubscriptionStatus } from './entities/user-subscription.entity';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { CreateCheckoutDto } from './dto/create-checkout-session.dto';
import { BillingStatisticsQueryDto } from './dto/billing-statistics-query.dto';
import { Plan } from './entities/plan.entity';

@Controller('subscriptions')
@ApiTags('Subscriptions')
@ApiBearerAuth()
@UseGuards(AuthGuard())
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  // ========== Plans CRUD ==========

  @Post('plans')
  @ApiOperation({
    summary: 'Create a new plan (Admin only)',
    description:
      'Creates a subscription plan and automatically creates Stripe Product and Price via Stripe API. ' +
      'The stripe_product_id and stripe_price_id are automatically generated and saved to the database. ' +
      'You can leave these fields empty - they are optional and will be auto-created. ' +
      '\n\n**Discounts:** ' +
      'Discounts are handled via Stripe Coupons and are NOT permanent. ' +
      'If discount_percentage is provided along with discount_valid_from and discount_valid_to dates, ' +
      'a Stripe Coupon will be automatically created with the specified validity period. ' +
      'The coupon will only be applied during checkout if the current date is within the validity period. ' +
      'Discounts are time-limited and will expire after the discount_valid_to date.',
  })
  async createPlan(@GetUser() user: User, @Body() createPlanDto: CreatePlanDto) {
    if (!user.isAdmin) {
      throw new ForbiddenException('Only admins can create plans');
    }
    return this.subscriptionsService.createPlan(createPlanDto);
  }

  @Get('plans')
  @ApiOperation({ summary: 'Get plans with optional filtering' })
  async getPlans(@Query() query: PlanQueryDto): Promise<Plan[]> {
     const plans = await this.subscriptionsService.findAllPlans(query);
     return plans;
  }

  @Patch('plans/:id')
  @ApiOperation({
    summary: 'Update a plan (Admin only)',
    description:
      'Cannot update plan if it has active subscriptions',
  })
  async updatePlan(
    @GetUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() updatePlanDto: UpdatePlanDto,
  ) {
    if (!user.isAdmin) {
      throw new ForbiddenException('Only admins can update plans');
    }
    return this.subscriptionsService.updatePlan(id, updatePlanDto);
  }

  @Delete('plans/:id')
  @ApiOperation({
    summary: 'Delete a plan (Admin only)',
    description:
      'Cannot delete plan if it has active subscriptions',
  })
  async deletePlan(@GetUser() user: User, @Param('id', ParseIntPipe) id: number) {
    if (!user.isAdmin) {
      throw new ForbiddenException('Only admins can delete plans');
    }
    await this.subscriptionsService.deletePlan(id);
    return { message: 'Plan deleted successfully' };
  }

  // ========== Features ==========

  @Get('features')
  @ApiOperation({
    summary: 'Get all features',
    description: 'Returns list of all features. Available for all authenticated users and admins.',
  })
  async findAllFeatures() {
    return this.subscriptionsService.findAllFeatures();
  }

  // ========== Plan Features (Assign Features to Plans) ==========

  @Post('plans/:id/features')
  @ApiOperation({
    summary: 'Assign feature to plan (Admin only)',
    description: 'Assign a feature to a plan with optional count limit and enabled status',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'Plan ID',
  })
  async assignFeatureToPlan(
    @GetUser() user: User,
    @Param('id', ParseIntPipe) planId: number,
    @Body() assignDto: AssignFeatureToPlanDto,
  ) {
    if (!user.isAdmin) {
      throw new ForbiddenException('Only admins can assign features to plans');
    }
    return this.subscriptionsService.assignFeatureToPlan(planId, assignDto);
  }

  @Delete('plans/:planId/features/:featureId')
  @ApiOperation({
    summary: 'Remove feature from plan (Admin only)',
    description: 'Remove a feature assignment from a plan',
  })
  @ApiParam({
    name: 'planId',
    type: Number,
    description: 'Plan ID',
  })
  @ApiParam({
    name: 'featureId',
    type: Number,
    description: 'Feature ID',
  })
  async removeFeatureFromPlan(
    @GetUser() user: User,
    @Param('planId', ParseIntPipe) planId: number,
    @Param('featureId', ParseIntPipe) featureId: number,
  ) {
    if (!user.isAdmin) {
      throw new ForbiddenException('Only admins can remove features from plans');
    }
    await this.subscriptionsService.removeFeatureFromPlan(planId, featureId);
    return { message: 'Feature removed from plan successfully' };
  }

  // ========== User Subscriptions ==========

  @Post('create-checkout-session')
  @ApiOperation({
    summary: 'Create Stripe Checkout Session',
    description:
      'Creates a Stripe Checkout Session for subscription payment. Returns session ID and URL for frontend to redirect.',
  })
  async createCheckoutSession(
    @GetUser() user: User,
    @Body() createDto: CreateCheckoutDto,
  ) {

    console.log(createDto, 'Here is create DTO')
    return this.subscriptionsService.createCheckoutSession(
      createDto.plan_id,
      user.id,
      createDto.success_url,
      createDto.cancel_url,
    );
  }

  @Get('my-subscription')
  @ApiOperation({
    summary: 'Get current user active subscription',
    description: 'Returns the active subscription for the logged-in user',
  })
  async getMySubscription(@GetUser() user: User) {
    return this.subscriptionsService.getUserActiveSubscription(user.id);
  }

  @Post('cancel/:id')
  @ApiOperation({
    summary: 'Cancel a subscription',
    description: 'Cancel the specified subscription',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'Subscription ID',
  })
  async cancelSubscription(
    @GetUser() user: User,
    @Param('id', ParseIntPipe) subscriptionId: number,
  ) {
    return this.subscriptionsService.cancelSubscription(user.id, subscriptionId);
  }

  // ========== Feature Usage Tracking ==========

  @Post('usage/track')
  @ApiOperation({
    summary: 'Track feature usage',
    description:
      'Track usage of a feature. Automatically checks limits and enforces restrictions.',
  })
  async trackFeatureUsage(
    @GetUser() user: User,
    @Body() trackDto: TrackFeatureUsageDto,
  ) {
    await this.subscriptionsService.trackFeatureUsage(user, trackDto);
    return { message: 'Feature usage tracked successfully' };
  }

  @Get('usage/:featureId')
  @ApiOperation({
    summary: 'Get feature usage status',
    description: 'Get current usage and limit for a specific feature',
  })
  @ApiParam({
    name: 'featureId',
    type: Number,
    description: 'Feature ID',
  })
  async getFeatureUsage(
    @GetUser() user: User,
    @Param('featureId', ParseIntPipe) featureId: number,
  ) {
    const subscription = await this.subscriptionsService.getUserActiveSubscription(
      user.id,
    );
    if (!subscription) {
      throw new ForbiddenException('User does not have an active subscription');
    }
    return this.subscriptionsService.getFeatureUsage(
      user.id,
      subscription.id,
      featureId,
    );
  }

  // ========== Pricing ==========

  @Get('plans/:id/pricing')
  @ApiOperation({
    summary: 'Get plan pricing breakdown',
    description:
      'Get detailed pricing breakdown including base price, discounts, and final price',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'Plan ID',
  })
  async getPlanPricing(@Param('id', ParseIntPipe) planId: number) {
    const plan = await this.subscriptionsService.findPlanById(planId);
    return this.subscriptionsService.getPlanPricing(plan);
  }

  // ========== Admin: View All Subscriptions ==========

  @Get('admin/subscriptions')
  @ApiBearerAuth()
  @UseGuards(AuthGuard())
  @ApiOperation({
    summary: 'Get all user subscriptions (Admin only)',
    description:
      'Get all subscriptions with optional filtering. Supports pagination and filtering by user, plan, status, and active state.',
  })
  async getAllSubscriptions(
    @GetUser() user: User,
    @Query() query: SubscriptionQueryDto,
  ) {
    if (!user.isAdmin) {
      throw new ForbiddenException('Only admins can view all subscriptions');
    }

    // Helper function to convert string to boolean
    const stringToBoolean = (value: string | boolean | undefined): boolean | undefined => {
      if (value === undefined || value === null) {
        return undefined;
      }
      if (typeof value === 'boolean') {
        return value;
      }
      if (typeof value === 'string') {
        const normalized = value.toLowerCase().trim();
        if (normalized === 'true' || normalized === '1') {
          return true;
        }
        if (normalized === 'false' || normalized === '0') {
          return false;
        }
      }
      return undefined;
    };

    return this.subscriptionsService.getAllSubscriptions({
      userId: query.user_id,
      planId: query.plan_id,
      status: query.status,
      isActive: stringToBoolean(query.is_active),
      limit: query.limit || 50,
      offset: query.offset || 0,
    });
  }

  // ========== Admin: Billing Statistics ==========

  @Get('admin/billing-statistics')
  @ApiOperation({
    summary: 'Get billing statistics (Admin only)',
    description:
      'Get revenue, refunds, and subscription statistics from Stripe. Supports monthly, yearly, and custom date range filtering.',
  })
  async getBillingStatistics(
    @GetUser() user: User,
    @Query() query: BillingStatisticsQueryDto,
  ) {
    if (!user.isAdmin) {
      throw new ForbiddenException('Only admins can view billing statistics');
    }
    return this.subscriptionsService.getBillingStatistics(query);
  }
}
