// ~/instagram-api/jest.config.js
import { defineConfig } from 'jest';

export default defineConfig({
  // 테스트 파일과 코드를 Babel 로 바꾸지 않는다 - Node 가 타입만 지우고 import 그대로 실행한다.
  transform: {},
  // .ts 파일을 ES 모듈로 불러온다 - 그래야 top-level await 가 있는 파일(userService.js)을 거쳐도 멈추지 않는다.
  extensionsToTreatAsEsm: ['.ts'],
  // 코드에 적힌 '../errors.js' 를 '../errors' 로 읽는다 - 그러면 errors.ts 를 찾는다.
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  // 모든 테스트 파일보다 먼저, 전체에서 딱 한 번 실행한다.
  globalSetup: '<rootDir>/jest.globalSetup.ts',
  // 테스트 파일보다 먼저 한 번 실행한다 - 환경 변수를 여기서 채운다.
  setupFiles: ['<rootDir>/jest.setup.ts'],
  // 테스트마다 시작하기 전에 spyOn 으로 바꿔 둔 함수를 원래대로 돌려놓는다 - 앞 테스트의 호출 기록과 정해 둔 대답이 넘어오지 않는다.
  restoreMocks: true,
  // 동시에 돌면 한 파일의 TRUNCATE 가 다른 파일이 만든 행을 지운다.
  maxWorkers: 1,
});
