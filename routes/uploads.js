// ~/instagram-api/routes/uploads.js
import express from 'express';
import * as uploadController from '../controllers/uploadController.js';
import { uploadImages } from '../middlewares/upload.js';
import { allowOnly } from '../middlewares/methods.js';
import { validateBody } from '../middlewares/validate.js';
import { presignSchema } from '../schemas/uploadSchema.js';

const router = express.Router();

router.post('/', uploadImages, uploadController.create);
// 사진은 받지 않고 버킷에 바로 올릴 서명 주소만 준다.
router.post(
  '/presigned',
  validateBody(presignSchema),
  uploadController.presign,
);

router.all('/', allowOnly('POST'));
router.all('/presigned', allowOnly('POST'));

export default router;
