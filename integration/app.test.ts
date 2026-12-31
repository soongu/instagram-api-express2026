// ~/instagram-api/integration/app.test.ts
import { expect, test } from '@jest/globals';
import request from 'supertest';
import app from '../expressApp.js';

test('GET / 는 200 을 돌려준다', async () => {
  const response = await request(app).get('/');

  expect(response.status).toBe(200);
});
