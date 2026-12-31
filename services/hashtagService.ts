// ~/instagram-api/services/hashtagService.ts
import type { z } from 'zod';
import { prisma } from '../db.js';
import type { hashtagSuggestionQuerySchema } from '../schemas/hashtagSchema.js';
import { escapeLike } from '../utils/like.js';

// 게시물 쓰는 화면에 보여 줄 추천 해시태그를 고른다.
export async function suggestHashtags({
  prefix = '', limit
}: z.infer<typeof hashtagSuggestionQuerySchema>) {
  return prisma.hashtag.findMany({
    // 게시물을 지워도 태그 행은 남고 게시물 수만 0이 된다 - 그런 태그는 추천하지 않는다.
    where: { name: { startsWith: escapeLike(prefix) }, postCount: { gt: 0 } },
    select: { name: true, postCount: true },
    orderBy: [{ postCount: 'desc' }, { name: 'asc' }],
    take: limit,
  });
}
