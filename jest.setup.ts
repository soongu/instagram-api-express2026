// ~/instagram-api/jest.setup.ts
// 테스트는 .env 를 읽지 않는다. 불러오기만 해도 값을 검사하는 파일(s3.ts · tokenService.ts)이 멈추지 않게 가짜 값을 둔다.
// 진짜 버킷에 닿는 테스트는 없다 - 이 이름으로 S3 에 요청이 가면 그 테스트가 잘못 짜인 것이다.
process.env.S3_BUCKET = 'test-bucket';
process.env.AWS_REGION = 'ap-northeast-2';
process.env.JWT_SECRET = 'test-secret';
// 소셜 로그인 전략은 불러올 때 클라이언트 ID 를 확인한다 - 테스트가 소셜 로그인 화면까지 가지는 않는다.
process.env.GOOGLE_CLIENT_ID = 'test-google';
process.env.KAKAO_CLIENT_ID = 'test-kakao';
process.env.NAVER_CLIENT_ID = 'test-naver';

// 요청을 허락할 화면 주소 - 테스트가 보내는 요청에는 Origin 헤더가 없어 이 값과 비교할 일이 없다.
process.env.CORS_ORIGIN = 'http://localhost:5173';

// 통합 테스트는 개발 DB 가 아니라 테스트 DB(compose 의 test-db · 5433)에 붙는다.
process.env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:5433/instagram_test';