export enum OTP_TYPES {
  EMAIL = 'email',
  PHONE = 'phone',
}

export enum QUEUE_NAMES {
  EMAILS = 'email',
  NOTIFICATIONS = 'notifications',
}

export enum PROCESS_NAME {
  SEND_EMAILS = 'send-email',
  SEND_NOTIFICATIONS = 'send-notifications',
}
export enum EMAIL_SUBJECTS {
  OTP_VERIFICATION = 'Your One-Time Password (OTP) for Account Verification',
  RESET_PASSWORD = 'Password Reset Request',
  HELP_CENTER = 'Help Center Request',
  HELP_CENTER_RQQUEST_USER = 'Help Center Request',
}

export enum EMAIL_TEMPLATES {
  OTP_VERIFICATION = 'otp-verification',
  RESET_PASSWORD = 'reset-password',
  HELP_CENTER = 'help-center',
  HELP_CENTER_RQQUEST_USER = 'help-center-user',
}

export enum GENDER_ENUMS {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other',
}

export interface GoogleResponseDto {
  readonly sub: string;
  readonly email: string;
  readonly picture: string;
  readonly name: string;
}

export enum UPLOAD_TYPE_ENUM {
  VIDEO = 'video',
  AUDIO = 'audio',
}

export enum SETTINGS_ENUMS {
  PRIVACY_POLICY = 'Privacy Policy',
  TERMS_AND_CONDITIONS = 'Terms and conditions',
  USER_OATH = 'User oath',
  ABOUT_US = 'About Us',
}

export enum INTERACTION_TYPE {
  LIKE = 'like',
  PASS = 'pass',
  VISITED = 'visit',
}

export enum MessageType {
  TEXT = 'text',
  IMAGE = 'image',
}

export enum REPORT_STATUSES {
  PENDING = 'pending',
  SUSPENDED = 'suspended',
  REJECTED = 'rejected',
}

export enum NOTIFICATION_TYPES {
  LIKED = 'liked',
  MESSAGE = 'message',
  REQUEST = 'request',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export const NotificationMessages = {
  PROFILE_LIKE: {
    title: 'Someone liked your profile!',
    body: (username?: string) =>
      username
        ? `${username} just liked your profile. Check it out!`
        : 'Someone just liked your profile. Check it out!',
  },
  PROFILE_VISIT: {
    title: 'Someone visited your profile!',
    body: (username: string) =>
      `${username} just viewed your profile. See who it is!`,
  },

  NEW_MESSAGE: {
    title: 'New message received!',
    body: (username?: string) =>
      username
        ? `${username} sent you a message. Open chat now!`
        : 'You have received a new message. Open chat now!',
  },

  MEDIA_REQUEST: {
    title: 'Gallery Photos Request',
    body: (username?: string) =>
      username
        ? `${username} requested you to show your photos`
        : 'Someone requested you to show your photos',
  },

  FRIEND_REQUEST: {
    title: 'New friend request!',
    body: (username?: string) =>
      username
        ? `${username} wants to connect with you. Accept or decline!`
        : 'You have a new friend request. Accept or decline!',
  },
  MEDIA_REQUEST_APPROVED: {
    title: 'Gallery Photos Request Approved',
    body: (username?: string) =>
      username
        ? `${username} approved your request to show their photos`
        : 'Someone approved your request to show their photos',
  },
  MEDIA_REQUEST_REJECTED: {
    title: 'Gallery Photos Request Rejected',
    body: (username?: string) =>
      username
        ? `${username} rejected your request to show their photos`
        : 'Someone rejected your request to show their photos',
  },
};

export enum REQUEST_STATUSES {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum HelpCenterStatus {
  ON_HOLD = 'onHold',
  PENDING = 'pending',
  IN_PROGRESS = 'inProgress',
  COMPLETED = 'completed',
}

export enum BlogStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
}

export enum FEATURE_KEYS {
  INTROS = 'intros',
  ADS = 'ads',
  WHO_VIEWED_ME = 'who_viewed_me',
  WHO_LIKES_ME = 'who_likes_me',
  ADVANCE_FILTER = 'advance_filter',
  READ_RECEIPTS = 'read_receipts',
  VIEW_PROFILES = 'view_profiles',
}

export enum PlanTier {
  FREE = 'free',
  ESSENTIAL = 'essential',
  PREMIUM = 'premium',
  ELITE = 'elite',
}

export enum BillingPeriod {
  DAY = 'day',
  WEEK = 'week',
  MONTH = 'month',
  YEAR = 'year',
  LIFETIME = 'lifetime',
}