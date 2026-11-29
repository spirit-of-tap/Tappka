import { describe, expect, it } from 'vitest';

import { feedbackImagePrefix, isFeedbackImageType, isOwnFeedbackImageKey } from './limits';

describe('isOwnFeedbackImageKey', () => {
  const profileId = '11111111-1111-1111-1111-111111111111';

  it('accepts keys from the uploader folder', () => {
    expect(isOwnFeedbackImageKey(`${feedbackImagePrefix(profileId)}1700000000-abc-def.png`, profileId)).toBe(true);
  });

  it('rejects other people, other folders and path tricks', () => {
    expect(isOwnFeedbackImageKey('feedback/someone-else/1.png', profileId)).toBe(false);
    expect(isOwnFeedbackImageKey(`book/${profileId}/1.png`, profileId)).toBe(false);
    expect(isOwnFeedbackImageKey(`${feedbackImagePrefix(profileId)}../../x.png`, profileId)).toBe(false);
    expect(isOwnFeedbackImageKey(`${feedbackImagePrefix(profileId)}x.svg`, profileId)).toBe(false);
  });
});

describe('isFeedbackImageType', () => {
  it('allows screenshots and GIFs but not SVG', () => {
    expect(isFeedbackImageType('image/png')).toBe(true);
    expect(isFeedbackImageType('image/gif')).toBe(true);
    expect(isFeedbackImageType('image/svg+xml')).toBe(false);
  });
});
