import { Plan } from "src/subscriptions/entities/plan.entity";
import { BillingPeriod } from "./constants";

export class PlanUtil {
  /**
   * Check if discount is currently active based on date range
   * Returns true ONLY if current time is within validFrom and validTo
   */
  static isDiscountActive(plan: Plan): boolean {
    const now = new Date();

    if (!plan.discount_percentage || plan.discount_percentage <= 0) {
      return false;
    }

    // Check if discount has started
    if (plan.discountValidFrom) {
      if (now < new Date(plan.discountValidFrom)) {
        return false;
      }
    }

    // Check if discount has expired
    if (plan.discountValidTo) {
      if (now > new Date(plan.discountValidTo)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Calculate final price after discount
   * Returns BASE price if discount is not currently active
   */
  static calculateFinalPrice(plan: Plan): number {
    const basePrice = Number(plan.price) || 0;

    if (!this.isDiscountActive(plan)) {
      return this.roundToTwoDecimals(basePrice);
    }

    const discountPercent = Math.min(100, Math.max(0, Number(plan.discount_percentage || 0)));
    const discountAmount = (basePrice * discountPercent) / 100;
    const finalPrice = basePrice - discountAmount;

    return this.roundToTwoDecimals(Math.max(0, finalPrice));
  }

  /**
   * Get discount display text for UI
   */
  static getDiscountDisplayText(plan: Plan): string | null {
    if (!this.isDiscountActive(plan)) {
      return null;
    }

    const daysLeft = this.getDaysUntilDiscountExpires(plan);

    if (daysLeft !== null && daysLeft <= 7) {
      return `${plan.discount_percentage}% OFF - ${daysLeft} days left!`;
    }

    return `${plan.discount_percentage}% OFF`;
  }

  /**
   * Get days until discount expires
   */
  static getDaysUntilDiscountExpires(plan: Plan): number | null {
    if (!this.isDiscountActive(plan) || !plan.discountValidTo) {
      return null;
    }

    const now = new Date();
    const validTo = new Date(plan.discountValidTo);
    const daysLeft = Math.ceil((validTo.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    return Math.max(0, daysLeft);
  }

  /**
   * Get discount status
   */
  static getDiscountStatus(plan: Plan): {
    isActive: boolean;
    status: 'active' | 'upcoming' | 'expired' | 'none';
    message: string;
  } {
    const now = new Date();

    if (!plan.discount_percentage || plan.discount_percentage <= 0) {
      return {
        isActive: false,
        status: 'none',
        message: 'No discount available',
      };
    }

    if (plan.discountValidFrom && now < new Date(plan.discountValidFrom)) {
      const daysUntilStart = Math.ceil(
        (new Date(plan.discountValidFrom).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
      return {
        isActive: false,
        status: 'upcoming',
        message: `${plan.discount_percentage}% discount starts in ${daysUntilStart} days`,
      };
    }

    if (plan.discountValidTo && now > new Date(plan.discountValidTo)) {
      return {
        isActive: false,
        status: 'expired',
        message: 'Discount has expired',
      };
    }

    const daysLeft = this.getDaysUntilDiscountExpires(plan);
    const urgencyMessage = daysLeft && daysLeft <= 7 ? ` - Only ${daysLeft} days left!` : '';

    return {
      isActive: true,
      status: 'active',
      message: `${plan.discount_percentage}% OFF${urgencyMessage}`,
    };
  }

  /**
   * Get duration in days
   */
  static getDurationDays(plan: Plan): number | null {
    if (plan.billing_period === BillingPeriod.LIFETIME) {
      return null;
    }

    const count = plan.interval_count || 1;

    switch (plan.billing_period) {
      case BillingPeriod.DAY:
        return count;
      case BillingPeriod.WEEK:
        return count * 7;
      case BillingPeriod.MONTH:
        return count * 30;
      case BillingPeriod.YEAR:
        return count * 365;
      default:
        return null;
    }
  }

  /**
   * Get billing period description
   */
  static getBillingPeriodDescription(plan: Plan): string {
    if (plan.billing_period === BillingPeriod.LIFETIME) {
      return 'One-time payment';
    }

    const count = plan.interval_count || 1;

    if (count === 1) {
      const periodMap = {
        [BillingPeriod.DAY]: 'Daily',
        [BillingPeriod.WEEK]: 'Weekly',
        [BillingPeriod.MONTH]: 'Monthly',
        [BillingPeriod.YEAR]: 'Yearly',
      };
      return periodMap[plan.billing_period] || 'Unknown';
    }

    switch (plan.billing_period) {
      case BillingPeriod.DAY:
        return `Every ${count} days`;
      case BillingPeriod.WEEK:
        return `Every ${count} weeks`;
      case BillingPeriod.MONTH:
        return count === 3 ? 'Quarterly' : count === 6 ? 'Semi-annually' : `Every ${count} months`;
      case BillingPeriod.YEAR:
        return `Every ${count} years`;
      default:
        return 'Unknown';
    }
  }

  /**
   * Validate plan data
   */
  static validatePlan(plan: Partial<Plan>): string[] {
    const errors: string[] = [];

    if (plan.price !== undefined && plan.price < 0) {
      errors.push('Price cannot be negative');
    }

    if (plan.discount_percentage !== undefined) {
      if (plan.discount_percentage < 0 || plan.discount_percentage > 100) {
        errors.push('Discount percentage must be between 0 and 100');
      }
    }

    if (plan.billing_period && plan.billing_period !== BillingPeriod.LIFETIME) {
      if (!plan.interval_count || plan.interval_count < 1) {
        errors.push('Interval count is required for recurring plans');
      }
    }

    if (plan.discountValidFrom && plan.discountValidTo) {
      const validFrom = new Date(plan.discountValidFrom);
      const validTo = new Date(plan.discountValidTo);

      if (validFrom >= validTo) {
        errors.push('Discount valid_from must be before valid_to');
      }

      const now = new Date();
      if (validTo < now) {
        errors.push('Discount valid_to cannot be in the past');
      }
    }
    return errors;
  }

  private static roundToTwoDecimals(value: number): number {
    return Math.round(value * 100) / 100;
  }  
}