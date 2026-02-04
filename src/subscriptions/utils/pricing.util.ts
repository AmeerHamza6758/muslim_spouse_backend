import { Plan } from '../entities/plan.entity';
import { BillingPeriod } from '@app/common';

/**
 * Calculate the final price for a plan based on billing period and discounts
 * 
 * Pricing logic:
 * - Monthly: full price (highest)
 * - Annual: "pay for 10 months, get 12" (≈ 15–20% off)
 * - Lifetime: only for Premium & Elite, priced around 3–4× the annual
 */
export class PricingUtil {
  /**
   * Calculate base price based on billing period
   */
  static calculateBasePrice(plan: Plan): number {
    const monthlyPrice = Number(plan.price);

    switch (plan.billing_period) {
      case BillingPeriod.MONTH:
        return monthlyPrice;

      case BillingPeriod.YEAR:
        // "Pay for 10 months, get 12" = 10/12 = 83.33% of annual (16.67% discount)
        // Or use 15-20% discount as specified
        const annualDiscount = 0.17; // 17% discount (middle of 15-20%)
        return monthlyPrice * 12 * (1 - annualDiscount);

      case BillingPeriod.LIFETIME:
        // Only for Premium & Elite, priced around 3–4× the annual
        if (
          plan.tier === 'premium' ||
          plan.tier === 'elite'
        ) {
          const annualPrice = monthlyPrice * 12 * (1 - 0.17);
          return annualPrice * 3.5; // Average of 3-4x
        }
        // For other tiers, lifetime not available
        return monthlyPrice;

      default:
        return monthlyPrice;
    }
  }

  /**
   * Calculate discount amount based on plan's discount settings
   */
  static calculateDiscount(plan: Plan): number {
    const now = new Date();
    const basePrice = this.calculateBasePrice(plan);

    // Check if discount is valid
    if (plan.discountValidFrom && plan.discountValidTo) {
      if (now < plan.discountValidFrom || now > plan.discountValidTo) {
        return 0; // Discount not valid
      }
    } else if (plan.discountValidFrom && now < plan.discountValidFrom) {
      return 0; // Discount not started
    } else if (plan.discountValidTo && now > plan.discountValidTo) {
      return 0; // Discount expired
    }

    // Calculate discount based on percentage
    if (plan.discount_percentage && plan.discount_percentage > 0) {
      return (basePrice * Number(plan.discount_percentage)) / 100;
    }

    return 0;
  }

  /**
   * Calculate final price after applying discounts
   */
  static calculateFinalPrice(plan: Plan): number {
    const basePrice = this.calculateBasePrice(plan);
    const discount = this.calculateDiscount(plan);
    const finalPrice = basePrice - discount;

    return Math.max(0, finalPrice);
  }

  static getPricingBreakdown(plan: Plan) {
    const monthlyPrice = Number(plan.price);
    const basePrice = this.calculateBasePrice(plan);
    const discount = this.calculateDiscount(plan);
    const finalPrice = this.calculateFinalPrice(plan);

    return {
      monthlyPrice,
      basePrice,
      discount,
      finalPrice,
      billingPeriod: plan.billing_period,
      discountPercentage: plan.discount_percentage,
      discountValidFrom: plan.discountValidFrom,
      discountValidTo: plan.discountValidTo,
    };
  }
}
