// ~/instagram-api/jest.config.js
import { defineConfig } from 'jest';

export default defineConfig({
  // 테스트 파일과 코드를 Babel 로 바꾸지 않는다 - Node 가 타입만 지우고 import 그대로 실행한다.
  transform: {},
  // 코드에 적힌 '../errors.js' 를 '../errors' 로 읽는다 - 그러면 errors.ts 를 찾는다.
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
});
