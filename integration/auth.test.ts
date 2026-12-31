// ~/instagram-api/integration/auth.test.ts (발췌 - describe 위)
import { beforeEach, afterAll, describe, expect, test } from '@jest/globals';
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
    .send({ emailOrPhone: 'mina@example.com', name: '김민아', username: 'mina', password: 'mina12345' })
    .expect(201);
  await agent.post('/api/v2/auth/login').send({ username: 'mina', password: 'mina12345' }).expect(200);
  return agent;
}

describe('POST /api/v2/auth/signup', () => {

  test('이미 쓰는 사용자 이름이면 409와 USERNAME_TAKEN을 받는다', async () => {
    await request(app)
      .post('/api/v2/auth/signup')
      .send({
        emailOrPhone: 'mina@example.com',
        name: '김민아',
        username: 'mina',
        password: 'mina12345',
      })
      .expect(201);

    const response = await request(app)
      .post('/api/v2/auth/signup')
      .send({
        emailOrPhone: 'mina2@example.com',
        name: '김민아',
        username: 'mina',
        password: 'mina12345',
      });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('USERNAME_TAKEN');
  });

  test('가입하면 201을 받는다', async () => {
    const response = await request(app).post('/api/v2/auth/signup').send({
      emailOrPhone: 'mina@example.com',
      name: '김민아',
      username: 'mina',
      password: 'mina12345',
    });

    expect(response.status).toBe(201);
  });

  test('마침표 두 개를 붙여 쓴 사용자 이름이면 400을 받는다', async () => {
    const response = await request(app)
      .post('/api/v2/auth/signup')
      .send({
        emailOrPhone: 'jiwoo@example.com',
        name: '박지우',
        username: 'ji..woo',
        password: 'jiwoo12345',
      });

    expect(response.status).toBe(400);
    expect(response.body.error.details.properties.username.errors).toEqual([
      '마침표는 사용자 이름의 처음과 끝에 쓸 수 없고, 두 개를 붙여 쓸 수도 없어요',
    ]);
  });

});
