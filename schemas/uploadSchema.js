// ~/instagram-api/schemas/uploadSchema.js
import { z } from 'zod';
import { EXTENSIONS, MAX_IMAGE_SIZE } from '../middlewares/upload.js';

// 서명 주소를 받기 전에 올릴 사진의 종류와 크기를 먼저 알린다 - 서버로 받을 때와 같은 규칙으로 본다.
export const presignSchema = z.object({
  contentType: z
    .enum(Object.keys(EXTENSIONS))
    .describe('올릴 사진의 종류 - 파일의 type 그대로'),
  size: z
    .number()
    .int()
    .min(1)
    .max(MAX_IMAGE_SIZE)
    .describe('올릴 사진의 크기(바이트) - 파일의 size 그대로'),
});
