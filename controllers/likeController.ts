// ~/instagram-api/controllers/likeController.ts
import type { Request, Response } from 'express';
import * as likeService from '../services/likeService.js';
import { sendData } from '../responses.js';
import { authOf } from '../middlewares/auth.js';
import { postIdOf } from '../middlewares/params.js';

export async function list(req: Request, res: Response) {
  const usernames = await likeService.getLikers(postIdOf(req));

  sendData(res, usernames);
}

export async function like(req: Request, res: Response) {
  const status = await likeService.likePost(postIdOf(req), authOf(req).userId);

  sendData(res, status);
}

export async function unlike(req: Request, res: Response) {
  const status = await likeService.unlikePost(
    postIdOf(req),
    authOf(req).userId,
  );

  sendData(res, status);
}
