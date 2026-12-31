// ~/instagram-api/utils/like.test.ts
import { describe, expect, it } from '@jest/globals';
import { escapeLike } from './like.js';

describe('escapeLike', () => {
  it('밑줄마다 앞에 역슬래시를 붙인다', () => {
    expect(escapeLike('맛_집_')).toBe('맛\\_집\\_');
  });

  it('퍼센트 앞에도 역슬래시를 붙인다', () => {
    expect(escapeLike('50%')).toBe('50\\%');
  });

  it('특별한 글자가 없으면 그대로 돌려준다', () => {
    expect(escapeLike('맛')).toBe('맛');
  });
});
