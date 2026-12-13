/**
 * 브라우저와 저장 직전의 공통 처리다. URL을 복호화하거나 서버 환경을 브라우저로 들이지 않는다.
 * 복귀 주소가 여러 번 인코딩돼도 ? · # · /는 %3F · %23 · %2F 앞에 25만 더 붙는다.
 * 스택의 줄·열과 다음 프레임, URL이 아닌 일반 문장의 물음표는 살려 둔다.
 */
const separator = /[?#]|%(?:25)*(?:3f|23)/i;
const slash = /\/|%(?:25)*2f/i;
const pathEnd = /\.[a-z\d]{1,12}$|(?:returnTo|callbackUrl)=$/i;
const position = /(?::\d{1,9}:\d{1,9})?[),;\]}]{0,5}$/;
// «:줄»만 있는 꼴은 함수명이 있는 스택 또는 @ 프레임 끝에서만 위치로 본다.
// 일반 주소의 질의·해시 끝 숫자를 오류 기록으로 되돌리지 않는다.
const frameLine = /:\d{1,9}\)?$/;
function stackPosition(line: string) {
  const text = line.trim();
  if (!frameLine.test(text)) return null;
  const open = text.lastIndexOf(" (");
  if (text.startsWith("at ") && open > 3 && !/\s/.test(text.slice(open + 2)))
    return text.match(/:\d{1,9}\)$/)?.[0];
  if (/^[^\s@:/?#]*@\s*\S+$/.test(text)) return text.match(/:\d{1,9}$/)?.[0];
  return null;
}
export function stripUrlDetails(value: string) {
  if (!separator.test(value)) return value;
  return value.replace(/[^\r\n]+/g, (line) => {
    const frame = stackPosition(line);
    return line.replace(/[^\s"'\x60<>]+/g, (token, offset: number) => {
      let cut = token.search(separator);
      if (cut < 0) return token;
      const prefix = token.slice(0, cut);
      if (
        !slash.test(prefix) &&
        !pathEnd.test(prefix) &&
        !/^(?:\?|%(?:25)*3f)[\w.-]+(?:=|%(?:25)*3d)/i.test(token.slice(cut))
      ) {
        // «왜?/주소?…»처럼 앞 문장 부호와 주소가 붙었으면 경로 이후부터 다시 본다.
        const start = token.search(slash);
        if (start < 0) return token;
        const next = token.slice(start).search(separator);
        if (next < 0) return token;
        cut = start + next;
      }
      const suffix = position.exec(token.slice(cut))?.[0] ?? "";
      const last = frame && offset + token.length === line.trimEnd().length;
      return (
        token.slice(0, cut) +
        (last && !suffix.startsWith(":") && token.endsWith(frame)
          ? frame
          : suffix)
      );
    });
  });
}
