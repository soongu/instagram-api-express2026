// ~/instagram-api/utils/cursor.test.ts
import { describe, expect, it } from '@jest/globals';
import { decodeCursor, encodeCursor } from './cursor.js';

describe('encodeCursor로 만든 커서를 decodeCursor로 풀면', () => {
  it('시각과 번호가 그대로 나온다', () => {
    const post = { id: 7, createdAt: new Date('2026-12-10T00:00:00.000Z') };
    expect(decodeCursor(encodeCursor(post))).toEqual({
      createdAt: '2026-12-10T00:00:00.000Z',
      id: 7,
    });
  });

  it('createdAt이 아닌 시각 컬럼도 그 이름 그대로 나온다', () => {
    const room = { id: 3, lastMessageAt: new Date('2026-12-09T09:30:00.000Z') };
    expect(
      decodeCursor(encodeCursor(room, 'lastMessageAt'), 'lastMessageAt'),
    ).toEqual({
      lastMessageAt: '2026-12-09T09:30:00.000Z',
      id: 3,
    });
  });
});

describe('decodeCursor는 우리가 만들지 않은 커서를 거절한다', () => {
  it('JSON으로 풀리지 않으면 INVALID_CURSOR 에러를 던진다', () => {
    expect(() => decodeCursor('abc')).toThrow(
      expect.objectContaining({ code: 'INVALID_CURSOR' }),
    );
  });

  it('번호가 숫자가 아니면 INVALID_CURSOR 에러를 던진다', () => {
    const cursor = Buffer.from(
      JSON.stringify({ createdAt: '2026-12-10T00:00:00.000Z', id: '7' }),
    ).toString('base64url');
    expect(() => decodeCursor(cursor)).toThrow(
      expect.objectContaining({ code: 'INVALID_CURSOR' }),
    );
  });
});
