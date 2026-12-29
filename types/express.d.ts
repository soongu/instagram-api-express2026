// ~/instagram-api/types/express.d.ts
// 우리 미들웨어가 req 에 붙여 두는 값을 Express 의 Request 타입에 더한다.
// import 가 있는 파일은 그것만으로 모듈이라 export {} 가 따로 필요 없다.
import type { Auth } from '../middlewares/auth.js';

declare global {
  namespace Express {
    interface Request {
      // 주소의 번호 - middlewares/params.ts 가 숫자인지 확인하고 담는다.
      postId?: number;
      userId?: number;
      commentId?: number;
      conversationId?: number;
      notificationId?: number;
      // 로그인한 사람 - middlewares/auth.ts 의 requireLogin 이 토큰을 확인하고 담는다.
      auth?: Auth;
    }
  }
}
