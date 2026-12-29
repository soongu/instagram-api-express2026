// ~/instagram-api/middlewares/params.js
import { NotFoundError } from '../errors.js';
import type { Request, Response, NextFunction } from 'express';

export function parseId(req: Request, res: Response, next: NextFunction) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    next(new NotFoundError('POST_NOT_FOUND'));
    return;
  }

  req.postId = id;

  next();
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

export function parseCommentId(req: Request, res: Response, next: NextFunction) {
  const commentId = Number(req.params.commentId);

  if (!Number.isInteger(commentId)) {
    next(new NotFoundError('COMMENT_NOT_FOUND'));
    return;
  }

  req.commentId = commentId;
  next();
}

export function parseConversationId(req: Request, res: Response, next: NextFunction) {
  const conversationId = Number(req.params.id);

  if (!Number.isInteger(conversationId)) {
    next(new NotFoundError('CONVERSATION_NOT_FOUND'));
    return;
  }

  req.conversationId = conversationId;
  next();
}

export function parseNotificationId(req: Request, res: Response, next: NextFunction) {
  const notificationId = Number(req.params.id);

  if (!Number.isInteger(notificationId)) {
    next(new NotFoundError('NOTIFICATION_NOT_FOUND'));
    return;
  }

  req.notificationId = notificationId;
  next();
}
