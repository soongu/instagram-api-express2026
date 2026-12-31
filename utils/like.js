// ~/instagram-api/utils/like.js

// LIKE 검색에서 _ 는 «아무 글자 하나», % 는 «아무 글자 여럿» 이라는 뜻이다.
// 사람이 친 글자 그대로 찾도록 둘 앞에 역슬래시를 붙인다.
export function escapeLike(text) {
  return text.replace(/[%_]/g, '\\$&');
}
