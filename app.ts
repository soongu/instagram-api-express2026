// ~/instagram-api/app.ts
import app from './expressApp.js';
import * as uploadService from './services/uploadService.js';
import { startRealtime, stopRealtime } from './realtime.js';

// 아무 데도 쓰이지 않은 사진을 치운다 - 서버가 뜰 때 한 번, 그 뒤로는 10분마다.
const CLEANUP_INTERVAL = 10 * 60 * 1000;

async function cleanUpUploads() {
  try {
    const removed = await uploadService.removeUnusedUploads();
    if (removed.length > 0) {
      console.log(`아무 데도 쓰이지 않은 사진 ${removed.length}장을 지웠어요.`);
    }
  } catch (error) {
    // 치우다가 실패해도(데이터베이스가 잠깐 꺼지는 등) 서버는 꺼지지 않는다 — 다음 차례에 다시 해 본다.
    console.error(error);
  }
}

cleanUpUploads();
setInterval(cleanUpUploads, CLEANUP_INTERVAL);

const PORT = process.env.PORT ?? 3000;

const server = app.listen(PORT, (error) => {
  // 포트를 잡지 못했으면(다른 프로세스가 이미 쓰는 중이면) 기다린다고 말하지 말고 멈춘다.
  if (error) throw error;
  console.log(`서버가 ${PORT}번 포트에서 기다리고 있어요.`);
});

// 같은 서버에 Socket.IO 를 붙인다.
startRealtime(server);

// PM2 가 끄라고 보내는 SIGINT, kill 명령이 보내는 SIGTERM 을 받으면
// 새 연결은 받지 않고, 처리 중인 요청을 마친 뒤에 끈다.
function shutDown(signal: NodeJS.Signals) {
  console.log(`${signal} 신호를 받았어요. 처리 중인 요청을 마치고 꺼요.`);
  stopRealtime(() => process.exit(0));
}

process.on('SIGINT', shutDown);
process.on('SIGTERM', shutDown);
