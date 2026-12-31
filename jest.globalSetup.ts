// ~/instagram-api/jest.globalSetup.ts
import { execSync } from 'node:child_process';

// 테스트 파일을 하나라도 실행하기 전에 딱 한 번 실행한다 - 테스트 DB 에 마이그레이션을 적용한다.
export default function globalSetup() {
  // 여기서 정한 환경 변수는 아래 prisma 명령에도, 테스트 파일을 실행하는 프로세스에도 전해진다.
  process.env.DATABASE_URL =
    'postgresql://postgres:postgres@localhost:5433/instagram_test';
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
}
