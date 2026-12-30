// ~/instagram-api/ecosystem.config.cjs
const path = require('node:path');

module.exports = {
  apps: [
    {
      name: 'instagram',
      // npm 을 거치지 않고 node 가 app.ts 를 바로 실행한다 - tsx 는 node 안에서 불러온다.
      script: 'app.ts',
      // node_args 의 상대 경로는 PM2 데몬이 뜬 폴더가 기준이다(systemd 가 띄우면 /) - tsx 와 .env 를 절대 경로로 적는다.
      node_args: `--import ${require.resolve('tsx')} --env-file-if-exists=${path.join(__dirname, '.env')}`,
      // 새 프로세스가 포트를 잡은 뒤에 옛 프로세스를 끄려면 cluster 모드여야 한다(pm2 reload).
      exec_mode: 'cluster',
      // 하나만 - 둘 이상이면 Socket.IO 연결이 프로세스마다 따로 있어 폴링이 400 으로 끊긴다.
      instances: 1,
    },
  ],
};
