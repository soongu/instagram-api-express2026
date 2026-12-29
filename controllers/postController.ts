// ~/instagram-api/controllers/postController.ts
import type { Request, Response } from 'express';
import * as postService from '../services/postService.js';
import { sendData } from '../responses.js';
import { authOf } from '../middlewares/auth.js';
import { postIdOf } from '../middlewares/params.js';

// 요청에서 값을 꺼내 서비스에 넘기고, 돌려받은 결과로 응답을 정한다.

export async function list(req: Request, res: Response) {
  const { limit, cursor, username } = res.locals.query;
  const page = await postService.getPosts({
    username,
    // 보는 사람은 로그인 정보로 정한다 — 그 사람이 누른 좋아요가 liked 로 간다.
    userId: authOf(req).userId,
    limit,
    cursor,
  });

  sendData(res, page);
}

export async function detail(req: Request, res: Response) {
  // 상세도 목록과 같다 — 보는 사람은 로그인 정보로 정하고, 그 사람이 누른 좋아요가 liked 로 간다.
  const post = await postService.getPost(postIdOf(req), authOf(req).userId);

  sendData(res, post);
}

export async function create(req: Request, res: Response) {
  // 글쓴이는 본문이 아니라 로그인 정보로 정한다.
  const newPost = await postService.createPost({
    ...req.body,
    authorId: authOf(req).userId,
  });

  // 새 게시물을 가리키는 주소를 Location 헤더에 싣는다 — 요청이 온 주소(/api/posts · /api/v2/posts) 아래에.
  res.status(201).location(`${req.baseUrl}/${newPost.id}`);
  sendData(res, newPost);
}

export async function update(req: Request, res: Response) {
  const post = await postService.updatePost(
    postIdOf(req),
    authOf(req).userId,
    req.body,
  );

  sendData(res, post);
}

export async function remove(req: Request, res: Response) {
  const { userId, role } = authOf(req);
  const deleted = await postService.removePost(postIdOf(req), userId, role);

  sendData(res, deleted);
}
