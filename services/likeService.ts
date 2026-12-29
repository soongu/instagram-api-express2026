// ~/instagram-api/services/likeService.ts
import { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../db.js';
import { NotFoundError } from '../errors.js';
import {
  notify,
  pushNew,
  findCaused,
  pushRemoved,
} from './notificationService.js';

// 몇 번을 불러도 결과는 「눌린 상태」 하나다.
// 이미 눌렀으면 행이 안 들어가고(count 0), 숫자도 오르지 않는다.
export async function likePost(postId: number, userId: number) {
  try {
    // 행을 넣는 일과 숫자를 고치는 일은 «함께» 끝나야 한다.
    // 하나라도 실패하면 둘 다 없던 일이 된다.
    // 트랜잭션은 좋아요 결과와 함께 «남긴 알림의 번호» 를 돌려준다.
    const { status, notificationIds } = await prisma.$transaction(
      async (tx) => {
        const { count } = await tx.postLike.createMany({
          data: [{ postId, userId }],
          skipDuplicates: true,
        });

        // 행이 새로 들어갔을 때만 게시물을 쓴 사람에게 «좋아요를 눌렀다» 는 알림을 남긴다.
        // 이미 눌렀던 PUT 이 다시 오면 행이 안 들어가니(count 0) 알림도 남기지 않는다.
        // createMany 는 넣은 행을 돌려주지 않아서, 방금 넣은 행을 그 짝으로 다시 찾는다(게시물을 쓴 사람도 함께).
        let notificationIds: number[] = [];
        if (count === 1) {
          const like = await tx.postLike.findUnique({
            where: { postId_userId: { postId, userId } },
            select: { id: true, post: { select: { authorId: true } } },
          });
          // 같은 트랜잭션에서 방금 넣은 행이라 늘 있다 - 그래도 못 찾았다면 우리 코드의 실수라 500 으로 끝내고 트랜잭션도 되돌린다.
          if (like === null)
            throw new Error('방금 넣은 좋아요를 찾지 못했어요');
          // notificationService 는 아직 자바스크립트라 tsc 가 둘째 매개변수의 속성 일곱을 모두 받아야 한다고 짐작한다.
          // 좋아요 알림이 쓰지 않는 두 번호는 undefined 로 적어 넘긴다.
          notificationIds = await notify(tx, {
            type: 'LIKE',
            receiverId: like.post.authorId,
            senderId: userId,
            postId,
            postLikeId: like.id,
            commentId: undefined,
            followId: undefined,
          });
        }

        return {
          status: await changeLikeCount(tx, postId, count, true),
          notificationIds,
        };
      },
    );

    // 여기까지 왔으면 트랜잭션이 끝났다(커밋됐다). 이제 보낸다.
    await pushNew(notificationIds);
    return status;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2003'
    )
      throw new NotFoundError('POST_OR_USER_NOT_FOUND');
    throw error;
  }
}

// 몇 번을 불러도 결과는 「안 눌린 상태」 하나다.
export async function unlikePost(postId: number, userId: number) {
  // 행을 지우는 일과 숫자를 고치는 일도 한 묶음이다.
  const { status, removed } = await prisma.$transaction(async (tx) => {
    // 지우면 그 좋아요가 남긴 알림도 함께 사라진다. 지우기 전에 어떤 알림인지 찾아 둔다.
    const removed = await findCaused(tx, { postLike: { postId, userId } });

    const { count } = await tx.postLike.deleteMany({
      where: { postId, userId },
    });

    return {
      status: await changeLikeCount(tx, postId, -count, false),
      removed,
    };
  });

  // 커밋된 뒤에 «그 알림이 사라졌다» 를 받은 사람에게 알린다.
  pushRemoved(removed);
  return status;
}

// 화면이 읽는 숫자는 따로 적어둔 컬럼이라, 행이 늘고 준 만큼 우리가 맞춰준다.
// SQL 로 직접 고쳐서 updated_at 은 그대로 둔다 — 좋아요를 누른 것은 게시물을 고친 게 아니다.
// 트랜잭션 안에서 부르는 함수라 prisma 가 아니라 넘겨받은 tx 로 쓴다.
async function changeLikeCount(
  tx: Prisma.TransactionClient,
  postId: number,
  amount: number,
  liked: boolean,
) {
  await tx.$executeRaw`
    UPDATE posts SET like_count = like_count + ${amount} WHERE id = ${postId}`;

  const post = await tx.post.findUnique({ where: { id: postId } });
  if (!post) throw new NotFoundError('POST_NOT_FOUND');

  return { liked, likeCount: post.likeCount };
}

// 누가 눌렀는지는 post_likes 에서 그 게시물의 행을 찾아 사용자 이름만 꺼내면 된다.
// 사람 행 전체를 읽지 않고 이름만 고른다 - include: { user: true } 는 비밀번호 해시까지 실어 온다.
export async function getLikers(postId: number) {
  const likes = await prisma.postLike.findMany({
    where: { postId },
    select: { user: { select: { username: true } } },
    orderBy: { id: 'asc' },
  });

  return likes.map((like) => like.user.username);
}
