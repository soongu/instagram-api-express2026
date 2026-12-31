// ~/instagram-api/utils/hashtags.test.ts
import { describe, expect, it } from '@jest/globals';
import { normalizeHashtag, extractHashtags } from './hashtags.js';

describe('normalizeHashtag', () => {
  it('앞의 #을 떼고 소문자로 바꾼다', () => {
    expect(normalizeHashtag('#Seoul')).toBe('seoul');
  });

  it('#이 없는 이름은 소문자로만 바꾼다', () => {
    expect(normalizeHashtag('Cafe')).toBe('cafe');
  });
});


describe('extractHashtags', () => {

  it('글 없이 올린 게시물이면 빈 배열을 돌려준다', () => {
    expect(extractHashtags(undefined)).toEqual([]);
  });

  it('글에 나온 차례대로 해시태그 이름을 돌려준다', () => {
    expect(extractHashtags('오늘은 #서울 #Cafe 투어')).toEqual(['서울', 'cafe']);
  });

  it('같은 해시태그는 한 번만 담는다', () => {
    expect(extractHashtags('#cafe #Cafe #CAFE')).toEqual(['cafe']);
  });

  it('#이 붙지 않은 낱말은 담지 않는다', () => {
    expect(extractHashtags('#서울 카페 투어')).not.toContain('카페');
  });

  it('해시태그가 없는 글이면 빈 배열을 돌려준다', () => {
    expect(extractHashtags('해시태그 없는 글')).toEqual([]);
  });

  it('30자인 해시태그는 받는다', () => {
    const name = 'a'.repeat(30);
    expect(extractHashtags(`#${name}`)).toEqual([name]);
  });

  it('30자를 넘는 해시태그가 있으면 HASHTAG_TOO_LONG 에러를 던진다', () => {
    const content = `#${'a'.repeat(31)}`;
    expect(() => extractHashtags(content)).toThrow(
      expect.objectContaining({ code: 'HASHTAG_TOO_LONG' }),
    );
  });

  it('해시태그 30개는 받는다', () => {
    const content = Array.from({ length: 30 }, (_, i) => `#tag${i}`).join(' ');
    expect(extractHashtags(content)).toHaveLength(30);
  });

  it('해시태그가 30개를 넘으면 TOO_MANY_HASHTAGS 에러를 던진다', () => {
    const content = Array.from({ length: 31 }, (_, i) => `#tag${i}`).join(' ');
    expect(() => extractHashtags(content)).toThrow(
      expect.objectContaining({ code: 'TOO_MANY_HASHTAGS' }),
    );
  });
});
