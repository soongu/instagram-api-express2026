import { afterAll, beforeEach, describe, expect, test } from '@jest/globals';
import request from 'supertest';
import app from '../expressApp.js';
import { prisma } from '../db.js';

// 테스트마다 빈 데이터베이스에서 시작한다 - users 를 비우면 그 사람을 가리키는 테이블도 함께 비워진다.
beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE users, hashtags CASCADE`;
});

// 연결을 닫아야 Jest 가 기다리지 않고 끝난다.
afterAll(async () => {
  await prisma.$disconnect();
});

// 가입하고 로그인한 요청 도구를 돌려준다 - 로그인 응답의 쿠키를 다음 요청에 함께 보낸다.
async function logIn() {
  const agent = request.agent(app);
  await agent
    .post('/api/v2/auth/signup')
    .send({
      emailOrPhone: 'mina@example.com',
      name: '김민아',
      username: 'mina',
      password: 'mina12345',
    })
    .expect(201);
  await agent
    .post('/api/v2/auth/login')
    .send({ username: 'mina', password: 'mina12345' })
    .expect(200);
  return agent;
}

describe('GET /api/v2/posts', () => {
  test('토큰 없이 부르면 401과 실패 봉투를 받는다', async () => {
    const response = await request(app).get('/api/v2/posts');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('LOGIN_REQUIRED');
  });
});


test('로그인하면 게시물을 최신 순으로 받는다', async () => {
  const agent = await logIn();
  const mina = await prisma.user.findUniqueOrThrow({
    where: { username: 'mina' },
  });
  await prisma.post.create({
    data: {
      authorId: mina.id,
      content: '첫 글',
      createdAt: new Date('2026-12-01T09:00:00Z'),
    },
  });
  await prisma.post.create({
    data: {
      authorId: mina.id,
      content: '둘째 글',
      createdAt: new Date('2026-12-02T09:00:00Z'),
    },
  });

  const response = await agent.get('/api/v2/posts');

  expect(response.status).toBe(200);
  expect(
    response.body.data.items.map((post: { content: string }) => post.content),
  ).toEqual(['둘째 글', '첫 글']);
});