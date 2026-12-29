// ~/instagram-api/middlewares/auth.ts
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import type { Role } from '../generated/prisma/client.js';
import * as tokenService from '../services/tokenService.js';
import * as userService from '../services/userService.js';
import { ForbiddenError, UnauthorizedError } from '../errors.js';

// 로그인한 사람 - requireLogin 이 토큰에서 꺼내 req.auth 에 담는다.
export interface Auth {
  userId: number;
  // 역할을 담기 전에 만든 토큰이면 없다 - 그 토큰은 관리자가 아니다.
  role: Role | undefined;
  // 어느 로그인 기록으로 들어온 요청인지 - 소셜 계정을 이을 때 떠날 때와 돌아올 때가 같은 로그인인지 확인한다.
  sessionId: string | undefined;
}

// 요청에 실려 온 토큰 — 헤더에 적어 보냈으면 그것을, 아니면 쿠키를 본다.
export function readToken(
  req: Pick<Request, 'headers' | 'cookies'>,
): string | undefined {
  const header = req.headers.authorization;

  if (header && header.startsWith('Bearer ')) {
    return header.slice('Bearer '.length);
  }

  return req.cookies.accessToken;
}

// 로그인한 사람만 다음으로 보낸다 — 토큰의 서명과 기한만 확인하고, 데이터베이스는 찾아보지 않는다.
// 기한만 지난 토큰은 TOKEN_EXPIRED 로 따로 알린다 — 화면은 이 코드를 보고 새 토큰을 받는다.
export function requireLogin(req: Request, res: Response, next: NextFunction) {
  const token = readToken(req);

  if (token === undefined) {
    next(new UnauthorizedError('LOGIN_REQUIRED'));
    return;
  }

  let payload;

  try {
    payload = tokenService.verifyAccessToken(token);
  } catch (error) {
    next(
      new UnauthorizedError(
        error instanceof jwt.TokenExpiredError
          ? 'TOKEN_EXPIRED'
          : 'LOGIN_REQUIRED',
      ),
    );
    return;
  }

  // 토큰의 sub 는 글자라 숫자로 바꿔 담는다 — 서비스들은 사람 번호를 숫자로 받는다.
  req.auth = {
    userId: Number(payload.sub),
    role: payload.role,
    sessionId: payload.sid,
  };
  next();
}

// 로그인한 사람을 꺼낸다 - requireLogin 을 지나지 않은 요청이면 req.auth 가 없으니 401 로 끝낸다.
// 읽는 곳마다 확인을 되풀이하지 않도록 확인을 이 함수 한 곳에 모은다.
export function authOf(req: Request): Auth {
  if (req.auth === undefined) {
    throw new UnauthorizedError('LOGIN_REQUIRED');
  }

  return req.auth;
}

// 관리자만 다음으로 보낸다 — 토큰의 역할로 먼저 거르고,
// 토큰이 관리자라고 할 때만 데이터베이스에서 지금 역할을 한 번 더 본다(역할을 내렸어도 토큰은 만료까지 ADMIN 이라서).
export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const { userId, role } = authOf(req);

  if (role !== 'ADMIN' || !(await userService.isAdmin(userId))) {
    next(new ForbiddenError('ADMIN_ONLY'));
    return;
  }

  next();
}
