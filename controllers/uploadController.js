// ~/instagram-api/controllers/uploadController.js
import * as uploadService from '../services/uploadService.js';
import { BadRequestError } from '../errors.js';
import { sendData } from '../responses.js';
import { PHOTO_BASE_URL } from '../s3.js';


export async function presign(req, res) {
  const result = await uploadService.presignUpload(req.auth.userId, req.body);
  res.status(201);
  sendData(res, result);
}

// 파일은 앞의 uploadImages 미들웨어가 이미 저장했다 — 여기서는 누가 올렸는지 적고, 저장된 파일의 주소를 돌려준다.
export async function create(req, res) {
  if (!req.files || req.files.length === 0) {
    throw new BadRequestError('NO_IMAGES');
  }

  const fileNames = await uploadService.savePhotos(req.auth.userId, req.files);

  // 버킷에 있는 사진의 주소를 돌려준다 - 게시물의 imageUrls 에 이대로 싣는다.
  const imageUrls = fileNames.map((fileName) => PHOTO_BASE_URL + fileName);

  res.status(201);
  sendData(res, { imageUrls });
}
