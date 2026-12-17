export function printedNumbers(content: string) {
  return [...content.matchAll(/\$([1-9]\d*)\$/g)].map((match) =>
    Number(match[1]),
  );
}
