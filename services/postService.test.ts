// ~/instagram-api/services/postService.test.ts
import { describe, expect, it, jest } from '@jest/globals';
import { prisma } from '../db.js';
import { decodeCursor } from '../utils/cursor.js';
import { getPosts, getHashtagPosts } from './postService.js';

// 피드에 쓰는 필드를 다 갖춘 게시물 한 행 - 번호와 시각만 바꿔 가며 만든다.
function postRow(id: number, createdAt: string) {
  return {
    id,
    authorId: 1,
    postAlt: null,
    content: `${id}번 글`,
    likeCount: 0,
    commentCount: 0,
    createdAt: new Date(createdAt),
    updatedAt: new Date(createdAt),
    author: { username: 'minji', profileImage: null },
    images: [{ imageUrl: `https://example.com/${id}.jpg` }],
  };
}

describe('getPosts', () => {
  it('최신 글부터 달라고 한다 - 시각이 늦은 순, 같으면 번호가 큰 순', async () => {
    const findMany = jest.spyOn(prisma.post, 'findMany').mockResolvedValue([]);

    await getPosts({ userId: 1 });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    );
  });

  it('limit 보다 하나 더 오면 다음 페이지가 있고, 마지막으로 내준 행이 커서가 된다', async () => {
    jest
      .spyOn(prisma.post, 'findMany')
      .mockResolvedValue([
        postRow(3, '2026-12-03T00:00:00.000Z'),
        postRow(2, '2026-12-02T00:00:00.000Z'),
        postRow(1, '2026-12-01T00:00:00.000Z'),
      ]);

    const result = await getPosts({ userId: 1, limit: 2 });

    expect(result.items.map((post) => post.id)).toEqual([3, 2]);
    expect(result.hasNext).toBe(true);
    expect(decodeCursor(result.nextCursor!)).toEqual({
      createdAt: '2026-12-02T00:00:00.000Z',
      id: 2,
    });
  });

  it('limit 만큼만 오면 마지막 페이지다 - 커서는 null', async () => {
    jest
      .spyOn(prisma.post, 'findMany')
      .mockResolvedValue([
        postRow(2, '2026-12-02T00:00:00.000Z'),
        postRow(1, '2026-12-01T00:00:00.000Z'),
      ]);

    const result = await getPosts({ userId: 1, limit: 2 });

    expect(result.items).toHaveLength(2);
    expect(result.hasNext).toBe(false);
    expect(result.nextCursor).toBeNull();
  });

  it('커서가 망가져 있으면 DB 에 묻기 전에 INVALID_CURSOR 에러를 던진다', async () => {
    const findMany = jest.spyOn(prisma.post, 'findMany').mockResolvedValue([]);

    await expect(getPosts({ userId: 1, cursor: 'abc' })).rejects.toThrow(
      expect.objectContaining({ code: 'INVALID_CURSOR' }),
    );
    expect(findMany).not.toHaveBeenCalled();
  });

});


describe('getHashtagPosts', () => {
  it('#Seoul 로 물어도 저장된 이름 seoul 로 찾는다', async () => {
    const findUnique = jest
      .spyOn(prisma.hashtag, 'findUnique')
      .mockResolvedValue({ id: 7, name: 'seoul', postCount: 0 });
    jest.spyOn(prisma.post, 'findMany').mockResolvedValue([]);

    await getHashtagPosts('#Seoul', {});

    expect(findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { name: 'seoul' } }),
    );
  });

  it('그런 이름의 해시태그가 없으면 HASHTAG_NOT_FOUND 에러를 던지고, 게시물은 찾지 않는다', async () => {
    jest.spyOn(prisma.hashtag, 'findUnique').mockResolvedValue(null);
    const findMany = jest.spyOn(prisma.post, 'findMany').mockResolvedValue([]);

    await expect(getHashtagPosts('없는태그', {})).rejects.toThrow(
      expect.objectContaining({ code: 'HASHTAG_NOT_FOUND' }),
    );
    expect(findMany).not.toHaveBeenCalled();
  });
});