// ~/instagram-api/s3.ts
import { S3Client } from '@aws-sdk/client-s3';

// 사진을 담을 버킷과 그 버킷이 있는 리전 - .env 에서 읽는다. 없으면 서버가 뜰 때 멈춘다.
const { S3_BUCKET, AWS_REGION } = process.env;
if (!S3_BUCKET || !AWS_REGION) {
  throw new Error('.env에 S3_BUCKET과 AWS_REGION이 있어야 해요');
}

export const BUCKET = S3_BUCKET;

// 키는 적지 않는다 - SDK 가 실행된 컴퓨터에서 자격 증명을 찾아 요청에 서명한다.
export const s3 = new S3Client({ region: AWS_REGION });

// 우리 사진은 버킷의 uploads/ 아래에 둔다 - 버킷 정책이 이 아래만 누구나 읽게 열어 두었다.
export const photoKey = (fileName: string) => `uploads/${fileName}`;

// 브라우저가 사진을 버킷에서 바로 여는 주소의 앞부분
export const PHOTO_BASE_URL = `https://${S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com/uploads/`;
