// ~/instagram-api/services/uploadService.js
import { randomUUID } from 'node:crypto';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { prisma } from '../db.js';
import { s3, BUCKET, photoKey, PHOTO_BASE_URL } from '../s3.js';
import { EXTENSIONS } from '../middlewares/upload.js';

// uploads 폴더에서 파일을 지운다. 파일 하나를 못 지워도 멈추지 않고, 에러를 터미널에 찍고 다음 파일로 간다.
export async function removeFiles(fileNames) {
  for (const fileName of fileNames) {
    try {
      await rm(path.join('uploads', fileName), { force: true });
    } catch (error) {
      console.error(error);
    }
  }
}

// 올린 사진마다 누가 올렸는지 적는다 — 아직 어느 게시물에도 쓰지 않은 사진이라 게시물은 비워 둔다.
export async function recordUploads(uploaderId, fileNames) {
  await prisma.upload.createMany({
    data: fileNames.map((fileName) => ({ fileName, uploaderId })),
  });
}

// 받은 사진을 버킷의 uploads/ 아래에 올린다. 서버가 지은 파일 이름 목록을 돌려준다.
export async function savePhotos(uploaderId, files) {
  // 파일 이름은 서버가 짓는다 - 보낸 쪽이 붙인 이름은 쓰지 않는다.
  const fileNames = files.map((file) => randomUUID() + EXTENSIONS[file.mimetype]);

  // 기록을 먼저 적는다 - 올리다 실패해도 기록이 남아 있으니 한 시간 정리 작업이 찾아서 치운다.
  await recordUploads(uploaderId, fileNames);

  await Promise.all(
    files.map((file, i) =>
      s3.send(
        new PutObjectCommand({
          Bucket: BUCKET,
          Key: photoKey(fileNames[i]),
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      ),
    ),
  );

  return fileNames;
}

// 올린 지 이만큼이 지나도록 아무 데도 쓰지 않은 사진은 치운다 - 사진을 올리고 글을 쓰기에 넉넉한 시간이다.
const UNUSED_UPLOAD_LIFETIME = 60 * 60 * 1000; // 1시간(밀리초)

// 올린 지 오래됐는데 아직 게시물에도 프로필에도 쓰지 않은 사진의 기록과 파일을 지운다. 지운 파일 이름 목록을 돌려준다.
export async function removeUnusedUploads() {
  const unused = await prisma.upload.findMany({
    where: { postId: null, profileUserId: null, createdAt: { lt: new Date(Date.now() - UNUSED_UPLOAD_LIFETIME) } },
    select: { id: true, fileName: true },
  });

  const removed = [];
  for (const upload of unused) {
    // 고른 뒤에 그 사진을 게시물이나 프로필에 썼을 수도 있다 - 지금도 아무 데도 쓰지 않았을 때만 기록을 지운다.
    const { count } = await prisma.upload.deleteMany({ where: { id: upload.id, postId: null, profileUserId: null } });
    if (count === 1) {
      await removeFiles([upload.fileName]);
      removed.push(upload.fileName);
    }
  }

  return removed;
}

// 우리가 받은 사진의 주소면 파일 이름을, 아니면 null 을 돌려준다.
// 옛 주소(/uploads/…)와 버킷 주소(https://버킷…/uploads/…) 둘 다 우리 사진이다.
export function uploadedFileName(imageUrl) {
  if (imageUrl.startsWith('/uploads/') || imageUrl.startsWith(PHOTO_BASE_URL)) {
    return path.basename(imageUrl);
  }
  return null;
}