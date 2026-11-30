import { ISSUE_TITLE_MAX_LENGTH } from './title';

/** Shared by the composer and the API so both enforce the same rules. */
export const FEEDBACK_LIMITS = {
  /** Matches the GitHub issue title cut, so the title is never clipped. */
  titleMaxLength: ISSUE_TITLE_MAX_LENGTH,
  detailsMaxLength: 3000,
  /** The `feedback.body` check constraint. */
  bodyMaxLength: 4000,
  maxImages: 4,
  maxImageBytes: 5 * 1024 * 1024,
  maxPerDay: 10,
} as const;

export const FEEDBACK_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const;

export const FEEDBACK_IMAGE_EXTENSIONS: Record<(typeof FEEDBACK_IMAGE_TYPES)[number], string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export function isFeedbackImageType(type: string): type is (typeof FEEDBACK_IMAGE_TYPES)[number] {
  return (FEEDBACK_IMAGE_TYPES as readonly string[]).includes(type);
}

/** Screenshots live in the public `images` bucket under the uploader's folder. */
export function feedbackImagePrefix(profileId: string): string {
  return `feedback/${profileId}/`;
}

const IMAGE_FILE_NAME = /^[\w-]+\.(png|jpg|webp|gif)$/;

/** Only keys the current person uploaded can be attached to their idea. */
export function isOwnFeedbackImageKey(key: string, profileId: string): boolean {
  const prefix = feedbackImagePrefix(profileId);
  return key.startsWith(prefix) && IMAGE_FILE_NAME.test(key.slice(prefix.length));
}
