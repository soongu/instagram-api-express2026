// ~/instagram-api/jest.setup.ts
// 테스트는 .env 를 읽지 않는다. 불러오기만 해도 값을 검사하는 파일(s3.ts)이 멈추지 않게 가짜 값을 둔다.
// 진짜 버킷에 닿는 테스트는 없다 - 이 이름으로 S3 에 요청이 가면 그 테스트가 잘못 짜인 것이다.
process.env.S3_BUCKET = 'test-bucket';
process.env.AWS_REGION = 'ap-northeast-2';
