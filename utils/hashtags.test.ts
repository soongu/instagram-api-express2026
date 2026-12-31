// ~/instagram-api/utils/hashtags.test.ts
import { expect, it } from '@jest/globals';
import { normalizeHashtag } from './hashtags.js';

it('앞의 #을 떼고 소문자로 바꾼다', () => {
  expect(normalizeHashtag('#Seoul')).toBe('seoul');
});
