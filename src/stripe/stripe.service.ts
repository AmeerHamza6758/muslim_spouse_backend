import { BillingPeriod } from '@app/common';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { User } from 'src/users/entities/user.entity';

@Injectable()
export class StripeService {
  private readonly stripe: Stripe | null;
  private readonly logger = new Logger(StripeService.name);

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('STRIPE_SECRET_KEY');

    if (!apiKey) {
      this.logger.warn('STRIPE_SECRET_KEY is not configured - Stripe features will be disabled');
      this.stripe = null;
      return;
    }

    this.stripe = new Stripe(apiKey, {
      apiVersion: '2025-12-15.clover',
    });

    this.logger.log('Stripe service initialized');
  }

  private ensureStripeConfigured(): Stripe {
    if (!this.stripe) {
      throw new Error('Stripe is not configured. Please set STRIPE_SECRET_KEY in environment variables.');
    }
    return this.stripe;
  }


  async createCustomer(user: User): Promise<Stripe.Customer> {
    const stripe = this.ensureStripeConfigured();
    return stripe.customers.create({
      email: user.email,
    });
  }

  // Create Stripe Product
  async createProduct(
    name: string,
    description?: string,
    metadata?: Record<string, string>,
  ): Promise<Stripe.Product> {
    const stripe = this.ensureStripeConfigured();
    try {
      const product = await stripe.products.create({
        name,
        description: description || undefined,
        metadata: {
          ...metadata,
          created_via: 'api',
        },
      });

      this.logger.log(`Stripe Product created: ${product.id} - ${product.name}`);
      return product;
    } catch (error) {
      this.logger.error(`Failed to create Stripe Product: ${error.message}`, error);
      throw error;
    }
  }

   //Create Stripe Price with custom billing intervals
  async createPrice(
    productId: string,
    amount: number,
    billingPeriod: BillingPeriod,
    intervalCount: number,
    currency: string = 'usd',
    metadata?: Record<string, string>,
  ): Promise<Stripe.Price> {
    const stripe = this.ensureStripeConfigured();
    try {
      const unitAmount = Math.round(amount * 100); // Convert to cents

      const priceParams: Stripe.PriceCreateParams = {
        product: productId,
        unit_amount: unitAmount,
        currency: currency.toLowerCase(),
        metadata: {
          ...metadata,
          billing_period: billingPeriod,
          interval_count: intervalCount?.toString() || '1',
        },
      };

      // Lifetime plans = one-time payment
      if (billingPeriod === BillingPeriod.LIFETIME) {
        const price = await stripe.prices.create(priceParams);

        this.logger.log(
          `Stripe Price created (one-time): ${price.id} - $${amount.toFixed(2)} (lifetime)`,
        );

        return price;
      }

      // Recurring plans
      let stripeInterval: 'day' | 'week' | 'month' | 'year';

      switch (billingPeriod) {
        case BillingPeriod.DAY:
          stripeInterval = 'day';
          break;
        case BillingPeriod.WEEK:
          stripeInterval = 'week';
          break;
        case BillingPeriod.MONTH:
          stripeInterval = 'month';
          break;
        case BillingPeriod.YEAR:
          stripeInterval = 'year';
          break;
        default:
          throw new Error(`Unsupported billing period for Stripe: ${billingPeriod}`);
      }

      priceParams.recurring = {
        interval: stripeInterval,
        interval_count: intervalCount || 1,
      };

      const price = await stripe.prices.create(priceParams);

      this.logger.log(
        `Stripe Price created (recurring): ${price.id} - $${amount.toFixed(2)} every ${intervalCount || 1} ${stripeInterval}(s)`,
      );

      return price;
    } catch (error) {
      this.logger.error(
        `Failed to create Stripe Price for product ${productId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Create or Update Stripe Coupon for time-limited discounts
   */
  async createOrUpdateCoupon(params: {
    planId: number;
    discountPercentage: number;
    validFrom?: Date | null;
    validTo?: Date |  null;
  }): Promise<Stripe.Coupon> {
    const stripe = this.ensureStripeConfigured();
    try {
      const { planId, discountPercentage, validFrom, validTo } = params;

      // Stripe coupon ID must match /^[a-zA-Z0-9_-]+$/
      const normalizedDiscount = discountPercentage
        .toString()
        .replace(/[^A-Za-z0-9_-]/g, '_'); // replace dots or other chars
      const couponId = `PLAN_${planId}_DISCOUNT_${normalizedDiscount}`;

      // Check if coupon exists
      try {
        const existingCoupon = await stripe.coupons.retrieve(couponId);
        this.logger.log(`Coupon already exists: ${couponId}`);
        return existingCoupon;
      } catch (error) {
        // Coupon doesn't exist, create new one
      }

      const couponParams: Stripe.CouponCreateParams = {
        id: couponId,
        percent_off: discountPercentage,
        duration: 'once', // Applies only to first payment
        metadata: {
          plan_id: planId.toString(),
          discount_percentage: discountPercentage.toString(),
          created_at: new Date().toISOString(),
          valid_from: validFrom?.toISOString() || 'immediate',
          valid_to: validTo?.toISOString() || 'no_expiry',
        },
      };

      // CRITICAL: Set redemption deadline to enforce validTo
      if (validTo) {
        couponParams.redeem_by = Math.floor(validTo.getTime() / 1000);

        this.logger.log(
          `Creating time-limited coupon: ${discountPercentage}% off, expires ${validTo.toISOString()}`,
        );
      } else {
        this.logger.log(`Creating permanent coupon: ${discountPercentage}% off, no expiry`);
      }

      const coupon = await stripe.coupons.create(couponParams);

      this.logger.log(`Created Stripe Coupon: ${coupon.id} - ${discountPercentage}% off`);

      return coupon;
    } catch (error) {
      this.logger.error(`Failed to create Stripe coupon: ${error.message}`, error.stack);
      throw error;
    }
  }

   // Delete Stripe Coupon
  async deleteCoupon(couponId: string): Promise<void> {
    const stripe = this.ensureStripeConfigured();
    try {
      await stripe.coupons.del(couponId);
      this.logger.log(`Deleted Stripe Coupon: ${couponId}`);
    } catch (error) {
      this.logger.warn(`Failed to delete Stripe coupon ${couponId}: ${error.message}`);
    }
  }

   //Create Checkout Session with optional coupon
  async createCheckoutSession(params: {
    priceId: string;
    successUrl: string;
    cancelUrl: string;
    customerId?: string;
    couponId?: string;
    metadata?: Record<string, string>;
  }): Promise<Stripe.Checkout.Session> {
    try {
      const sessionParams: Stripe.Checkout.SessionCreateParams = {
        mode: 'subscription',
        line_items: [
          {
            price: params.priceId,
            quantity: 1,
          },
        ],
        success_url: params.successUrl,
        cancel_url: params.cancelUrl,
        metadata: params.metadata || {},
      };

      if (params.customerId) {
        sessionParams.customer = params.customerId;
      }

      // Apply coupon if provided
      if (params.couponId) {
        sessionParams.discounts = [{ coupon: params.couponId }];
      }
      const stripe = this.ensureStripeConfigured();
      const session = await stripe.checkout.sessions.create(sessionParams);

      this.logger.log(`Created Checkout Session: ${session.id}`);
      return session;
    } catch (error) {
      this.logger.error(`Failed to create checkout session: ${error.message}`, error.stack);
      throw error;
    }
  }

   // Update Stripe Product
  async updateProduct(
    productId: string,
    name?: string,
    description?: string,
    metadata?: Record<string, string>,
  ): Promise<Stripe.Product> {
    const stripe = this.ensureStripeConfigured();
    try {
      const updateData: Stripe.ProductUpdateParams = {};
      if (name) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (metadata) updateData.metadata = metadata;

      const product = await stripe.products.update(productId, updateData);

      this.logger.log(`Stripe Product updated: ${product.id} - ${product.name}`);
      return product;
    } catch (error) {
      this.logger.error(`Failed to update Stripe Product: ${error.message}`, error);
      throw error;
    }
  }

   // Get Stripe instance
  getStripeInstance(): Stripe {
    return this.ensureStripeConfigured();
  }

  
   // Fetch paid invoices from Stripe within a date range
  async getPaidInvoices(
    startDate: Date,
    endDate: Date,
  ): Promise<Stripe.Invoice[]> {
    const stripe = this.ensureStripeConfigured();
    try {
      const invoices: Stripe.Invoice[] = [];
      let hasMore = true;
      let startingAfter: string | undefined = undefined;

      while (hasMore) {
        const params: Stripe.InvoiceListParams = {
          status: 'paid',
          created: {
            gte: Math.floor(startDate.getTime() / 1000),
            lte: Math.floor(endDate.getTime() / 1000),
          },
          limit: 100, // Stripe max per page
        };

        if (startingAfter) {
          params.starting_after = startingAfter;
        }

        const response = await stripe.invoices.list(params);

        invoices.push(...response.data);
        hasMore = response.has_more;
        if (hasMore && response.data.length > 0) {
          startingAfter = response.data[response.data.length - 1].id;
        }
      }

      this.logger.log(
        `Fetched ${invoices.length} paid invoices from ${startDate.toISOString()} to ${endDate.toISOString()}`,
      );

      return invoices;
    } catch (error) {
      this.logger.error(
        `Failed to fetch paid invoices: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

   // Fetch refunds from Stripe within a date range
  async getRefunds(startDate: Date, endDate: Date): Promise<Stripe.Refund[]> {
    const stripe = this.ensureStripeConfigured();
    try {
      const refunds: Stripe.Refund[] = [];
      let hasMore = true;
      let startingAfter: string | undefined = undefined;

      while (hasMore) {
        const params: Stripe.RefundListParams = {
          created: {
            gte: Math.floor(startDate.getTime() / 1000),
            lte: Math.floor(endDate.getTime() / 1000),
          },
          limit: 100, // Stripe max per page
        };

        if (startingAfter) {
          params.starting_after = startingAfter;
        }

        const response = await stripe.refunds.list(params);

        refunds.push(...response.data);
        hasMore = response.has_more;
        if (hasMore && response.data.length > 0) {
          startingAfter = response.data[response.data.length - 1].id;
        }
      }

      this.logger.log(
        `Fetched ${refunds.length} refunds from ${startDate.toISOString()} to ${endDate.toISOString()}`,
      );

      return refunds;
    } catch (error) {
      this.logger.error(`Failed to fetch refunds: ${error.message}`, error.stack);
      throw error;
    }
  }

   // Get active subscriptions count from Stripe
  async getActiveSubscriptionsCount(): Promise<number> {
    const stripe = this.ensureStripeConfigured();
    try {
      let count = 0;
      let hasMore = true;
      let startingAfter: string | undefined = undefined;

      while (hasMore) {
        const params: Stripe.SubscriptionListParams = {
          status: 'active',
          limit: 100,
        };

        if (startingAfter) {
          params.starting_after = startingAfter;
        }

        const response = await stripe.subscriptions.list(params);

        count += response.data.length;
        hasMore = response.has_more;
        if (hasMore && response.data.length > 0) {
          startingAfter = response.data[response.data.length - 1].id;
        }
      }

      return count;
    } catch (error) {
      this.logger.error(
        `Failed to fetch active subscriptions count: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}