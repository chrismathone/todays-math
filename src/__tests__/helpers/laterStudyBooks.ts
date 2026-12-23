/** 연습 기록을 뜬 뒤에 들어온 중등 유형 묶음 — 옛 연습지를 되짚는 시험은 이것을 빼고 고른다. */
export const isLaterStudyBook = (id: string) =>
  /^legacy:mid:(?:choose|gap)-20261222\|/.test(id);
