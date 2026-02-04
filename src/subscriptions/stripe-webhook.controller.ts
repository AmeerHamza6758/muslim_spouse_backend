import {
  Controller,
  Post,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
  Req,
  RawBodyRequest,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SubscriptionsService } from './subscriptions.service';
import Stripe from 'stripe';
import { ApiTags, ApiOperation, ApiExcludeController } from '@nestjs/swagger';
import { Request } from 'express';

@Controller('webhooks/stripe')
@ApiTags('Webhooks')
@ApiExcludeController()
export class StripeWebhookController {
  private readonly logger = new Logger(StripeWebhookController.name);
  private readonly stripe: Stripe;
  private readonly webhookSecret: string;

  constructor(
    private readonly subscriptionsService: SubscriptionsService,
    private readonly configService: ConfigService,
  ) {
    this.stripe = new Stripe(
      this.configService.get<string>('STRIPE_SECRET_KEY')!,
    );
    this.webhookSecret = this.configService.get<string>(
      'STRIPE_WEBHOOK_SECRET',
    )!;
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Stripe webhook endpoint' })
  async handleStripeWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    let event: Stripe.Event;

    try {
      const rawBody = req.rawBody || req.body;

      if (!signature) {
        this.logger.error('Missing stripe-signature header');
        return { received: false, error: 'Missing signature header' };
      }

      if (!this.webhookSecret) {
        this.logger.error('STRIPE_WEBHOOK_SECRET not configured');
        return { received: false, error: 'Webhook secret not configured' };
      }

      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        this.webhookSecret,
      );

      this.logger.log(`Webhook verified: ${event.type} (${event.id})`);
    } catch (err) {
      this.logger.error(`Webhook signature verification failed: ${err.message}`);
      return { received: false, error: err.message };
    }

    // Check if event was already processed (idempotency)
    try {
      const stripeCustomerId =
        typeof event.data.object === 'object' && 'customer' in event.data.object
          ? (event.data.object.customer as string)
          : null;
      const stripeSubscriptionId =
        typeof event.data.object === 'object' &&
        'id' in event.data.object &&
        event.type.includes('subscription')
          ? (event.data.object as any).id
          : null;
      const stripeInvoiceId =
        typeof event.data.object === 'object' &&
        'id' in event.data.object &&
        event.type.includes('invoice')
          ? (event.data.object as any).id
          : null;

      // Record webhook event for idempotency
      await this.subscriptionsService.recordWebhookEvent(
        event.id,
        event.type,
        {
          stripeCustomerId: stripeCustomerId || undefined,
          stripeSubscriptionId: stripeSubscriptionId || undefined,
          stripeInvoiceId: stripeInvoiceId || undefined,
        },
      );
    } catch (error) {
      // If recording fails (e.g., duplicate event), log and continue
      this.logger.warn(
        `Failed to record webhook event ${event.id}: ${error.message}`,
      );
    }

    // Handle different event types with idempotent processing
    try {
      switch (event.type) {
        case 'customer.subscription.created':
        case 'customer.subscription.updated':
          await this.handleSubscriptionUpdate(event.data.object as Stripe.Subscription, event.id);
          break;

        case 'customer.subscription.deleted':
          await this.handleSubscriptionDeleted(event.data.object as Stripe.Subscription, event.id);
          break;

        case 'invoice.payment_succeeded':
          await this.handlePaymentSucceeded(event.data.object as Stripe.Invoice, event.id);
          break;

        case 'invoice.payment_failed':
          await this.handlePaymentFailed(event.data.object as Stripe.Invoice, event.id);
          break;

        default:
          this.logger.debug(`Unhandled event type: ${event.type}`);
          // Mark unhandled events as processed
          await this.subscriptionsService.markWebhookEventProcessed(event.id, true);
      }

      // Mark event as successfully processed
      await this.subscriptionsService.markWebhookEventProcessed(event.id, true);
    } catch (error) {
      this.logger.error(
        `Error processing webhook event ${event.id}: ${error.message}`,
        error.stack,
      );
      // Mark event as failed
      await this.subscriptionsService.markWebhookEventProcessed(
        event.id,
        false,
        error.message,
      );
      // Return success to Stripe to prevent retries (we'll reconcile manually)
      // Or return error if you want Stripe to retry
      return { received: true, processed: false, error: error.message };
    }

    return { received: true, processed: true };
  }

  private async handleSubscriptionUpdate(
    subscription: Stripe.Subscription,
    eventId: string,
  ) {
    try {
      // Handle subscription expiration (canceled, unpaid, past_due)
      if (
        subscription.status === 'canceled' ||
        subscription.status === 'unpaid' ||
        subscription.status === 'past_due' ||
        subscription.status === 'incomplete_expired'
      ) {
        await this.subscriptionsService.handleSubscriptionExpiration(subscription);
      } else {
        // Handle subscription creation/update/reactivation
        await this.subscriptionsService.handleStripeSubscriptionWebhook(subscription);

        // If subscription is active, handle reactivation (remove FREE plan)
        if (subscription.status === 'active' || subscription.status === 'trialing') {
          await this.subscriptionsService.handleSubscriptionReactivation(subscription);
        }
      }

      this.logger.log(
        `Subscription ${subscription.id} processed (status: ${subscription.status})`,
      );
    } catch (error) {
      this.logger.error(
        `Error handling subscription update: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  private async handleSubscriptionDeleted(
    subscription: Stripe.Subscription,
    eventId: string,
  ) {
    try {
      await this.subscriptionsService.handleStripeSubscriptionDeleted(subscription);
      this.logger.log(`Subscription ${subscription.id} deleted`);
    } catch (error) {
      this.logger.error(
        `Error handling subscription deleted: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  private async handlePaymentSucceeded(
    invoice: Stripe.Invoice,
    eventId: string,
  ) {
    try {
      const invoiceData = invoice as any; // Stripe Invoice type may not expose subscription properly
      const subscriptionId =
        typeof invoiceData.subscription === 'string'
          ? invoiceData.subscription
          : invoiceData.subscription?.id;

      if (subscriptionId) {
        // Fetch latest subscription state from Stripe
        const subscription = await this.stripe.subscriptions.retrieve(
          subscriptionId,
        );
        await this.handleSubscriptionUpdate(subscription, eventId);
      } else {
        this.logger.warn(`Invoice ${invoice.id} has no associated subscription`);
      }
    } catch (error) {
      this.logger.error(
        `Error handling payment succeeded: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  private async handlePaymentFailed(
    invoice: Stripe.Invoice,
    eventId: string,
  ) {
    try {
      const invoiceData = invoice as any; // Stripe Invoice type may not expose subscription properly
      const subscriptionId =
        typeof invoiceData.subscription === 'string'
          ? invoiceData.subscription
          : invoiceData.subscription?.id;

      if (subscriptionId) {
        // Fetch latest subscription state from Stripe
        const subscription = await this.stripe.subscriptions.retrieve(
          subscriptionId,
        );
        // Handle expiration for unpaid subscriptions
        await this.subscriptionsService.handleSubscriptionExpiration(subscription);
        this.logger.warn(
          `Payment failed for invoice: ${invoice.id}, subscription: ${subscriptionId}`,
        );
      } else {
        this.logger.warn(`Invoice ${invoice.id} has no associated subscription`);
      }
    } catch (error) {
      this.logger.error(
        `Error handling payment failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
