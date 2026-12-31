// ~/instagram-api/services/conversationService.js
import { prisma } from '../db.js';
import { BadRequestError, NotFoundError } from '../errors.js';
import { encodeCursor, decodeCursor } from '../utils/cursor.js';

// 사용자 이름으로 사람의 번호를 찾는다 - 없으면 404 다.
async function findUserId(username) {
  const user = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  });

  if (!user) throw new NotFoundError('USER_NOT_FOUND');

  return user.id;
}

// 대화방 한 줄에 실을 사람 정보
const personFields = {
  id: true,
  username: true,
  name: true,
  profileImage: true,
};

// 메시지 한 줄에 실을 값
const messageFields = {
  id: true,
  senderId: true,
  content: true,
  createdAt: true,
};

// 대화방 한 줄 - 두 자리의 사람과 가장 최근 메시지 하나를 함께 받는다.
// 가장 최근 메시지는 대화방 행에 적어 둔 번호로 그 메시지 한 행만 읽는다.
const conversationFields = {
  id: true,
  createdAt: true,
  lastMessageAt: true,
  aClearedAt: true,
  bClearedAt: true,
  participantAId: true,
  participantA: { select: personFields },
  participantB: { select: personFields },
  lastMessage: { select: messageFields },
};

// 이 방에서 내 자리의 «지운 시각» - 내가 a 자리면 aClearedAt, b 자리면 bClearedAt 이다.
function myClearedAt(conversation, myId) {
  return conversation.participantAId === myId
    ? conversation.aClearedAt
    : conversation.bClearedAt;
}

// 방마다 내가 안 읽은 메시지 수 - 상대가 보냈고, 아직 안 읽었고, 내가 지운 시각 뒤에 온 메시지를 센다.
// 지운 시각은 방마다 달라서 _count 의 where 하나로는 못 적는다. 방마다 조건을 하나씩 만들어 OR 로 묶고,
// groupBy 로 방 번호마다 나눠 한 번에 센다. 안 읽은 것이 없는 방은 결과에 없다.
async function countUnread(conversations, myId) {
  if (conversations.length === 0) return new Map();

  const groups = await prisma.directMessage.groupBy({
    by: ['conversationId'],
    where: {
      senderId: { not: myId },
      isRead: false,
      OR: conversations.map((conversation) => {
        const clearedAt = myClearedAt(conversation, myId);
        return clearedAt
          ? { conversationId: conversation.id, createdAt: { gt: clearedAt } }
          : { conversationId: conversation.id };
      }),
    },
    _count: { _all: true },
  });

  return new Map(
    groups.map((group) => [group.conversationId, group._count._all]),
  );
}

// 두 자리 가운데 내가 아닌 쪽이 상대다. 응답에는 상대만 싣는다.
// 메시지가 하나도 없는 방은 lastMessage 가 null 이다. 내가 지운 시각 전의 메시지도 미리보기로 주지 않는다.
// 지운 시각은 그 사람만의 기록이라 응답에 싣지 않는다. 안 읽은 수는 countUnread 가 센 것을 받는다.
function toConversation(
  {
    participantAId,
    participantA,
    participantB,
    aClearedAt,
    bClearedAt,
    lastMessage,
    ...conversation
  },
  myId,
  unread,
) {
  const iAmA = participantA.id === myId;
  const clearedAt = iAmA ? aClearedAt : bClearedAt;

  return {
    ...conversation,
    otherUser: iAmA ? participantB : participantA,
    lastMessage:
      lastMessage && (!clearedAt || lastMessage.createdAt > clearedAt)
        ? lastMessage
        : null,
    unreadCount: unread.get(conversation.id) ?? 0,
  };
}

// 두 사람을 대화방의 두 자리에 놓는다 - 작은 번호가 언제나 a 자리다.
// 누가 먼저 열든 같은 두 사람은 같은 짝이 되어, UNIQUE 짝 하나로 방이 하나만 선다.
function pairOf(userId, otherId) {
  return userId < otherId
    ? { participantAId: userId, participantBId: otherId }
    : { participantAId: otherId, participantBId: userId };
}

// 그 사람과의 대화방을 연다 - 없으면 만들고, 있으면 있는 방을 준다.
export async function openConversation(username, myId) {
  const otherId = await findUserId(username);

  if (otherId === myId) throw new BadRequestError('CANNOT_MESSAGE_SELF');

  const pair = pairOf(myId, otherId);

  // 이미 있으면 행이 안 들어간다(count 0) - 팔로우할 때와 같은 방법이다.
  const { count } = await prisma.conversation.createMany({
    data: [pair],
    skipDuplicates: true,
  });

  const conversation = await prisma.conversation.findUnique({
    where: { participantAId_participantBId: pair },
    select: conversationFields,
  });

  return {
    created: count > 0,
    conversation: toConversation(
      conversation,
      myId,
      await countUnread([conversation], myId),
    ),
  };
}

// 대화방 하나 - 목록의 한 줄과 같은 모양이다. 없는 방과 남의 방은 404 다.
// 화면은 주소의 번호만으로 메시지 창의 머리(상대)를 그린다 - 받아 둔 목록에 그 방이 없어도.
export async function getConversation(conversationId, myId) {
  await findMyConversation(conversationId, myId);

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: conversationFields,
  });

  return toConversation(
    conversation,
    myId,
    await countUnread([conversation], myId),
  );
}

// 커서 다음 행은 시각이 더 이르거나, 시각이 같고 번호가 더 작은 행이다 - 게시물 목록과 같은 차례다.
function afterCursor({ createdAt, id }) {
  return {
    createdAt: { lte: createdAt },
    OR: [{ createdAt: { lt: createdAt } }, { id: { lt: id } }],
  };
}

// 목록의 커서 다음 방 - 마지막 메시지 시각이 더 이르거나, 시각이 같고 번호가 더 작은 방이다.
function afterListCursor({ lastMessageAt, id }) {
  return {
    lastMessageAt: { lte: lastMessageAt },
    OR: [{ lastMessageAt: { lt: lastMessageAt } }, { id: { lt: id } }],
  };
}

// 내 대화방 목록 - 마지막 메시지가 늦은 방이 먼저다. 한 번에 limit 개씩 나눠 준다.
export async function getConversations(myId, { limit = 20, cursor }) {
  const rows = await prisma.conversation.findMany({
    where: {
      // 두 조건이 모두 OR 를 써서 한 객체에 펼치면 뒤의 OR 가 앞의 OR 를 덮는다 - AND 로 묶는다.
      AND: [
        // 내가 a 자리에 있는 방과 b 자리에 있는 방 - 지운 적이 없거나, 지운 뒤에 메시지가 온 방만
        // fields 는 값이 아니라 같은 행의 다른 컬럼과 비교할 때 쓴다(last_message_at > a_cleared_at).
        {
          OR: [
            {
              participantAId: myId,
              OR: [
                { aClearedAt: null },
                {
                  lastMessageAt: { gt: prisma.conversation.fields.aClearedAt },
                },
              ],
            },
            {
              participantBId: myId,
              OR: [
                { bClearedAt: null },
                {
                  lastMessageAt: { gt: prisma.conversation.fields.bClearedAt },
                },
              ],
            },
          ],
        },
        cursor ? afterListCursor(decodeCursor(cursor, 'lastMessageAt')) : {},
      ],
    },
    select: conversationFields,
    orderBy: [{ lastMessageAt: 'desc' }, { id: 'desc' }],
    take: limit + 1,
  });

  const hasNext = rows.length > limit;
  const page = rows.slice(0, limit);

  const unread = await countUnread(page, myId);

  return {
    items: page.map((row) => toConversation(row, myId, unread)),
    hasNext,
    nextCursor: hasNext
      ? encodeCursor(page[page.length - 1], 'lastMessageAt')
      : null,
  };
}

// 안 읽은 메시지가 있는 내 대화방 수 - 화면의 사이드바가 «메시지» 옆에 점을 찍을지 정한다.
// 내 방을 모두 읽고(번호와 지운 시각만) 목록과 같은 방법으로 센다.
export async function countUnreadConversations(myId) {
  const conversations = await prisma.conversation.findMany({
    where: { OR: [{ participantAId: myId }, { participantBId: myId }] },
    select: {
      id: true,
      participantAId: true,
      aClearedAt: true,
      bClearedAt: true,
    },
  });

  const unread = await countUnread(conversations, myId);

  return { conversationCount: unread.size };
}

// 내가 참여한 대화방을 찾는다 - 없는 방과 남의 방에 똑같이 404 로 답한다.
// 남의 방에 403 으로 답하면 «이 번호의 방은 있다» 를 알려 주게 된다. 진짜 이유는 서버 로그에만 남긴다.
async function findMyConversation(conversationId, myId) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      participantAId: true,
      participantBId: true,
      aClearedAt: true,
      bClearedAt: true,
    },
  });

  if (!conversation) throw new NotFoundError('CONVERSATION_NOT_FOUND');

  if (
    conversation.participantAId !== myId &&
    conversation.participantBId !== myId
  ) {
    console.warn(
      `${conversationId}번 대화방은 ${myId}번 사용자의 방이 아니라서 404 로 답했어요.`,
    );
    throw new NotFoundError('CONVERSATION_NOT_FOUND');
  }

  return conversation;
}

// 이력 한 줄 - 목록의 마지막 메시지와 같은 값에 «받는 사람이 읽었나» 를 더한다.
const historyFields = { ...messageFields, isRead: true };

// 대화방의 메시지 - 가장 최근 메시지가 먼저다. 화면은 위로 올릴 때마다 그 앞을 limit 개씩 더 받는다.
// after 를 주면 그 번호 뒤의 메시지를 오래된 것부터 준다 - 연결이 끊긴 사이에 온 메시지를 채울 때 쓴다.
export async function getMessages(
  conversationId,
  myId,
  { limit = 20, cursor, after },
) {
  const conversation = await findMyConversation(conversationId, myId);
  const clearedAt = myClearedAt(conversation, myId);

  if (after !== undefined) {
    const rows = await prisma.directMessage.findMany({
      where: {
        AND: [
          { conversationId },
          clearedAt ? { createdAt: { gt: clearedAt } } : {},
          // 메시지 번호는 만든 차례대로 붙는다 - 화면이 가진 가장 최근 번호보다 큰 것이 그 뒤에 만든 메시지다.
          { id: { gt: after } },
        ],
      },
      select: historyFields,
      orderBy: { id: 'asc' },
      take: limit + 1,
    });

    // 더 있으면(hasNext) 화면은 마지막 번호로 다시 묻는다. 위로 올리는 커서와 방향이 달라 nextCursor 는 주지 않는다.
    return {
      items: rows.slice(0, limit),
      hasNext: rows.length > limit,
      nextCursor: null,
    };
  }

  const rows = await prisma.directMessage.findMany({
    where: {
      // 두 조건이 모두 createdAt 을 쓰니 한 객체에 펼치지 않고 AND 로 묶는다.
      AND: [
        { conversationId },
        // 내가 지운 적이 있으면 그 뒤에 온 메시지만
        clearedAt ? { createdAt: { gt: clearedAt } } : {},
        cursor ? afterCursor(decodeCursor(cursor)) : {},
      ],
    },
    select: historyFields,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit + 1,
  });

  const hasNext = rows.length > limit;
  const items = rows.slice(0, limit);

  return {
    items,
    hasNext,
    nextCursor: hasNext ? encodeCursor(items[items.length - 1]) : null,
  };
}

// 상대가 보낸 메시지 가운데 아직 안 읽은 것을 모두 읽음으로 바꾼다 - 바뀐 수와 상대 번호를 돌려준다.
// 내가 보낸 메시지는 상대가 읽을 것이라 건드리지 않는다. 다시 불러도 바꿀 것이 없어 0 이다.
export async function markAsRead(conversationId, myId) {
  const conversation = await findMyConversation(conversationId, myId);

  const { count } = await prisma.directMessage.updateMany({
    where: { conversationId, senderId: { not: myId }, isRead: false },
    data: { isRead: true },
  });

  const otherId =
    conversation.participantAId === myId
      ? conversation.participantBId
      : conversation.participantAId;

  return { readCount: count, otherId };
}

// 대화방을 «내 쪽에서만» 지운다 - 내 자리의 지운 시각을 지금으로 적는다. 상대의 기록은 그대로다.
// 두 사람이 모두 지운 메시지는 이제 아무에게도 안 보이니 그 메시지만 실제로 지운다.
export async function clearConversation(conversationId, myId) {
  const conversation = await findMyConversation(conversationId, myId);
  const field =
    conversation.participantAId === myId ? 'aClearedAt' : 'bClearedAt';

  const { aClearedAt, bClearedAt } = await prisma.conversation.update({
    where: { id: conversationId },
    data: { [field]: new Date() },
    select: { aClearedAt: true, bClearedAt: true },
  });

  if (aClearedAt && bClearedAt) {
    // 두 시각 가운데 이른 쪽까지가 «둘 다 지운» 메시지다.
    const both = aClearedAt < bClearedAt ? aClearedAt : bClearedAt;
    await prisma.directMessage.deleteMany({
      where: { conversationId, createdAt: { lte: both } },
    });
  }
}

// 대화방에 메시지를 보낸다 - 보낸 사람은 연결이 열릴 때 확인한 사람이다.
// 저장한 메시지와 그 방의 두 사람 번호를 돌려준다. 두 사람에게만 알리려고.
export async function sendMessage(conversationId, myId, content) {
  // 이력을 줄 때와 같은 확인 - 없는 방과 남의 방이면 404 에러를 던진다.
  const conversation = await findMyConversation(conversationId, myId);

  // 메시지를 만들고 그 방의 «마지막 메시지» 도 고친다. 둘 중 하나만 되면 목록과 이력이 어긋나서 한 트랜잭션으로 묶는다.
  const message = await prisma.$transaction(async (tx) => {
    // 이벤트로 알릴 때 어느 방의 메시지인지 화면이 알아야 해서 대화방 번호를 함께 싣는다.
    const created = await tx.directMessage.create({
      data: { conversationId, senderId: myId, content },
      select: { conversationId: true, ...historyFields },
    });

    // 이 메시지보다 늦은 메시지가 이미 적혀 있으면 고치지 않는다 - 늦게 끝난 요청이 앞 메시지로 덮어쓰지 않게.
    // update 는 맞는 행이 없으면 에러를 던져 메시지까지 되돌린다. updateMany 는 고친 수(0)만 돌려준다.
    await tx.conversation.updateMany({
      where: { id: conversationId, lastMessageAt: { lte: created.createdAt } },
      data: { lastMessageId: created.id, lastMessageAt: created.createdAt },
    });

    return created;
  });

  return {
    message,
    participantAId: conversation.participantAId,
    participantBId: conversation.participantBId,
  };
}

// 이 대화방의 상대 번호 - 내가 참여한 방이 아니면 404 에러를 던진다.
export async function otherParticipantId(conversationId, myId) {
  const conversation = await findMyConversation(conversationId, myId);

  return conversation.participantAId === myId
    ? conversation.participantBId
    : conversation.participantAId;
}
