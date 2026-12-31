// ~/instagram-api/schemas/hashtagSchema.test.ts
import { describe, expect, it } from '@jest/globals';
import { hashtagSuggestionQuerySchema } from './hashtagSchema.js';

describe('hashtagSuggestionQuerySchema의 prefix', () => {
  it('앞의 #은 떼고 받는다', () => {
    expect(hashtagSuggestionQuerySchema.parse({ prefix: '#맛' }).prefix).toBe(
      '맛',
    );
  });

  it('대문자는 소문자로 바꿔 받는다', () => {
    expect(hashtagSuggestionQuerySchema.parse({ prefix: 'Seo' }).prefix).toBe(
      'seo',
    );
  });

  it('해시태그에 쓸 수 없는 글자가 있으면 받지 않는다', () => {
    expect(
      hashtagSuggestionQuerySchema.safeParse({ prefix: '%' }).success,
    ).toBe(false);
  });
});

describe('hashtagSuggestionQuerySchema의 limit', () => {
  it('없으면 5로 채운다', () => {
    expect(hashtagSuggestionQuerySchema.parse({}).limit).toBe(5);
  });

  it('1과 20은 받는다', () => {
    expect(hashtagSuggestionQuerySchema.safeParse({ limit: '1' }).success).toBe(
      true,
    );
    expect(
      hashtagSuggestionQuerySchema.safeParse({ limit: '20' }).success,
    ).toBe(true);
  });

  it('0과 21은 받지 않는다', () => {
    expect(hashtagSuggestionQuerySchema.safeParse({ limit: '0' }).success).toBe(
      false,
    );
    expect(
      hashtagSuggestionQuerySchema.safeParse({ limit: '21' }).success,
    ).toBe(false);
  });

  it('정수가 아니면 받지 않는다', () => {
    expect(
      hashtagSuggestionQuerySchema.safeParse({ limit: '2.5' }).success,
    ).toBe(false);
  });
});
