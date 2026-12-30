// ~/instagram-api/ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: 'instagram',
      // npm 을 거치지 않고 node 가 app.ts 를 바로 실행한다 - tsx 는 node 안에서 불러온다.
      script: 'app.ts',
      node_args: '--import tsx --env-file-if-exists=.env',
      exec_mode: 'cluster',
      instances: 1,
    },
  ],
};
