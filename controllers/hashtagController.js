// ~/instagram-api/controllers/hashtagController.js
import * as postService from '../services/postService.js';
import { sendData } from '../responses.js';
import * as hashtagService from '../services/hashtagService.js';


export async function suggestions(req, res) {
  const { prefix, limit } = res.locals.query;
  const hashtags = await hashtagService.suggestHashtags({ prefix, limit });

  sendData(res, hashtags);
}

export async function posts(req, res) {
  const { limit, cursor } = res.locals.query;
  const page = await postService.getHashtagPosts(req.params.name, { limit, cursor });

  sendData(res, page);
}
