// ~/instagram-api/schemas/hashtagSchema.js
import { z } from 'zod';
import { normalizeHashtag } from '../utils/hashtags.js';

// 해시태그 게시물 목록 주소의 쿼리 문자열 - 게시물 목록과 같은 규칙이고 한 페이지의 기본 수만 다르다.
// 그리드가 한 줄에 셋이라 기본값은 셋의 배수인 12 다.
export const hashtagPostsQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .optional()
    .describe('한 페이지의 게시물 수 - 없으면 12'),
  cursor: z.string().min(1).optional().describe('앞 응답의 nextCursor 그대로'),
});

// 해시태그 추천 주소의 쿼리 문자열 - 글을 쓰는 사람이 친 글자를 prefix 로 받는다.
// 추천 칸은 글 쓰는 화면 아래에 잠깐 뜨는 목록이라 기본값은 다섯 개, 많아도 스무 개다.
export const hashtagSuggestionQuerySchema = z.object({
  prefix: z
    .string()
    .regex(/^#?[0-9A-Za-z가-힣_]*$/, {
      error: '해시태그에 쓸 수 있는 글자만 보낼 수 있어요',
    })
    .transform(normalizeHashtag)
    .optional()
    .describe(
      '태그 이름의 앞부분 - 앞의 # 은 있어도 없어도 되고, 없으면 모든 태그에서 고른다',
    ),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(20)
    .default(5)
    .describe('받을 태그 수 - 없으면 5'),
});
