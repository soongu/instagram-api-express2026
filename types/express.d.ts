// ~/instagram-api/types/express.d.ts
// 우리 미들웨어가 req 에 붙여 두는 값을 Express 의 Request 타입에 더한다.
export {};

declare global {
  namespace Express {
    interface Request {
      // 주소의 번호 - middlewares/params.ts 가 숫자인지 확인하고 담는다.
      postId?: number;
      userId?: number;
      commentId?: number;
      conversationId?: number;
      notificationId?: number;
    }

    interface Locals {
      userId?: number;
    }

  }
}
