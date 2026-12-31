// ~/instagram-api/middlewares/logger.js
export function logger(req, res, next) {
  // 로드 밸런서의 상태 검사는 남기지 않는다 - 30초마다 오는 같은 줄이 실제 요청을 가린다.
  if (req.get('user-agent')?.startsWith('ELB-HealthChecker')) return next();
  // 테스트를 돌릴 때도 남기지 않는다 - Jest 는 NODE_ENV 를 test 로 정하고, 요청마다 찍힌 줄이 테스트 결과를 가린다.
  if (process.env.NODE_ENV === 'test') return next();

  const start = performance.now();

  // 응답을 다 보낸 뒤에 한 줄 — 상태 코드와 걸린 시간은 그때 정해져 있다.
  res.on('finish', () => {
    const ms = performance.now() - start;
    console.log(
      `${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms`,
    );
  });

  next();
}
