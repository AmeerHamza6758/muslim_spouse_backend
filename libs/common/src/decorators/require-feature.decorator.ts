import { SetMetadata } from '@nestjs/common';

export const REQUIRE_FEATURE_KEY = 'require_feature';

/**
 * Decorator to specify which feature is required for a route
 * @param featureKey - Feature key (e.g., 'intros', 'ads', 'who_viewed_me')
 * @param options - Optional configuration
 */
export const RequireFeature = (
  featureKey: string,
  options?: {
    /**
     * If true, allows access even if count limit is reached (for read-only operations)
     * Default: false
     */
    allowOnLimitReached?: boolean;
  },
) => SetMetadata(REQUIRE_FEATURE_KEY, { featureKey, ...options });
