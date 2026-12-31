// ~/instagram-api/utils/username.test.ts
import { describe, expect, it } from '@jest/globals';
import { isValidUsername } from './username.js';

describe('isValidUsername', () => {
  it('이름 가운데의 마침표는 쓸 수 있다', () => {
    expect(isValidUsername('dahye.kim')).toBe(true);
  });

  it('마침표로 시작하면 쓸 수 없다', () => {
    expect(isValidUsername('.dahye')).toBe(false);
  });

  it('마침표 하나뿐인 이름은 쓸 수 없다', () => {
    expect(isValidUsername('.')).toBe(false);
  });

  it('마침표로 끝나면 쓸 수 없다', () => {
    expect(isValidUsername('dahye.')).toBe(false);
  });

  it('마침표 두 개를 붙여 쓸 수 없다', () => {
    expect(isValidUsername('ji..woo')).toBe(false);
  });
});
