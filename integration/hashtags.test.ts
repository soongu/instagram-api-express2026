// ~/instagram-api/integration/hashtags.test.ts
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

describe('GET /api/v2/hashtags/suggestions', () => {
  test('해시태그가 하나도 없으면 빈 목록을 받는다', async () => {
    const agent = await logIn();

    const response = await agent.get('/api/v2/hashtags/suggestions');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  test('게시물이 많은 태그부터 다섯 개를 받는다', async () => {
    const agent = await logIn();
    await prisma.hashtag.createMany({
      data: [
        { name: '여행', postCount: 3 },
        { name: '카페', postCount: 6 },
        { name: '맛집', postCount: 9 },
        { name: '운동', postCount: 1 },
        { name: '독서', postCount: 4 },
        { name: '산책', postCount: 2 },
      ],
    });

    const response = await agent.get('/api/v2/hashtags/suggestions');

    expect(response.body.data).toEqual([
      { name: '맛집', postCount: 9 },
      { name: '카페', postCount: 6 },
      { name: '독서', postCount: 4 },
      { name: '여행', postCount: 3 },
      { name: '산책', postCount: 2 },
    ]);
  });

  test('게시물 수가 같으면 이름순으로 받는다', async () => {
    const agent = await logIn();
    await prisma.hashtag.createMany({
      data: [
        { name: '카페', postCount: 2 },
        { name: '여행', postCount: 2 },
        { name: '맛집', postCount: 2 },
      ],
    });

    const response = await agent.get('/api/v2/hashtags/suggestions');

    expect(response.body.data).toEqual([
      { name: '맛집', postCount: 2 },
      { name: '여행', postCount: 2 },
      { name: '카페', postCount: 2 },
    ]);
  });

  test('게시물이 하나도 남지 않은 태그는 받지 않는다', async () => {
    const agent = await logIn();
    await prisma.hashtag.createMany({
      data: [
        { name: '카페', postCount: 3 },
        { name: '맛집', postCount: 0 },
      ],
    });

    const response = await agent.get('/api/v2/hashtags/suggestions');

    expect(response.body.data).toEqual([{ name: '카페', postCount: 3 }]);
  });

  test('prefix로 시작하는 태그만 받는다', async () => {
    const agent = await logIn();
    await prisma.hashtag.createMany({
      data: [
        { name: '맛집', postCount: 5 },
        { name: '입맛', postCount: 4 },
        { name: '맛스타그램', postCount: 2 },
      ],
    });

    const response = await agent
      .get('/api/v2/hashtags/suggestions')
      .query({ prefix: '맛' });

    expect(response.body.data).toEqual([
      { name: '맛집', postCount: 5 },
      { name: '맛스타그램', postCount: 2 },
    ]);
  });

  test('prefix의 밑줄은 밑줄 하나로만 찾는다', async () => {
    const agent = await logIn();
    await prisma.hashtag.createMany({
      data: [
        { name: '100_days', postCount: 3 },
        { name: '100xdays', postCount: 2 },
      ],
    });

    const response = await agent
      .get('/api/v2/hashtags/suggestions')
      .query({ prefix: '100_' });

    expect(response.body.data).toEqual([{ name: '100_days', postCount: 3 }]);
  });

  test('limit이 규칙에 안 맞으면 400을 받는다', async () => {
    const agent = await logIn();

    const response = await agent
      .get('/api/v2/hashtags/suggestions')
      .query({ limit: 0 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
  });

  test('limit만큼 받는다', async () => {
    const agent = await logIn();
    await prisma.hashtag.createMany({
      data: [
        { name: '맛집', postCount: 5 },
        { name: '카페', postCount: 4 },
        { name: '맛스타그램', postCount: 2 },
      ],
    });

    const response = await agent
      .get('/api/v2/hashtags/suggestions')
      .query({ limit: 2 });

    expect(response.body.data).toEqual([
      { name: '맛집', postCount: 5 },
      { name: '카페', postCount: 4 },
    ]);
  });

});
