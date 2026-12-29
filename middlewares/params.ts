// ~/instagram-api/middlewares/params.ts
import type { Request, Response, NextFunction } from 'express';
import { NotFoundError } from '../errors.js';

export function parseId(req: Request, res: Response, next: NextFunction) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    next(new NotFoundError('POST_NOT_FOUND'));
    return;
  }

  req.postId = id;
  next();
}

// parseId 가 담은 게시물 번호를 꺼낸다 - 주소에 :id 가 없는 라우트에서 읽었다면 우리 코드의 실수라 500 으로 끝낸다.
export function postIdOf(req: Request): number {
  if (req.postId === undefined) {
    throw new Error('parseId 를 거치지 않은 요청에서 postId 를 읽었어요');
  }

  return req.postId;
}

export function parseUserId(req: Request, res: Response, next: NextFunction) {
  const userId = Number(req.params.userId);

  if (!Number.isInteger(userId)) {
    next(new NotFoundError('USER_NOT_FOUND'));
    return;
  }

  req.userId = userId;
  next();
}

export function parseCommentId(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const commentId = Number(req.params.commentId);

  if (!Number.isInteger(commentId)) {
    next(new NotFoundError('COMMENT_NOT_FOUND'));
    return;
  }

  req.commentId = commentId;
  next();
}

export function parseConversationId(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const conversationId = Number(req.params.id);

  if (!Number.isInteger(conversationId)) {
    next(new NotFoundError('CONVERSATION_NOT_FOUND'));
    return;
  }

  req.conversationId = conversationId;
  next();
}

export function parseNotificationId(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const notificationId = Number(req.params.id);

  if (!Number.isInteger(notificationId)) {
    next(new NotFoundError('NOTIFICATION_NOT_FOUND'));
    return;
  }

  req.notificationId = notificationId;
  next();
}
