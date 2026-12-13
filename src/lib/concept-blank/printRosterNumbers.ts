/** 학생 선택창의 전체 순번을 유지한다. 일부 선택 순번인 «배정»과 구분한다. */
export function duplicateRosterNumbers(
  students: readonly { id: string; name: string }[],
) {
  const counts = new Map<string, number>();
  const names = students.map((s) => s.name.trim().normalize("NFC"));
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  const numbers = new Map<string, number>();
  students.forEach((s, i) => {
    if (counts.get(names[i])! > 1) numbers.set(s.id, i + 1);
  });
  return numbers;
}
