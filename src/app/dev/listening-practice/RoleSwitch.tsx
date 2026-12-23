/**
 * 듣기평가 연습 시연의 교사 · 학생 바꾸기(원장님 2026-12-14 «플로팅 버튼으로 선생님/학생 전환만»). 단추는 교사의 «학생 화면»과
 * 같은 부품(`practice-teacher/RoleSwitch.tsx`) — 여기는 시연 두 화면의 주소만 붙인다.
 */
import { ListeningRoleSwitch as RoleSwitch } from "@/components/english/listening/practice-teacher/RoleSwitch";

export function ListeningRoleSwitch({ at }: { at: "teacher" | "student" }) {
  return (
    <RoleSwitch
      at={at}
      teacherHref="/dev/listening-practice-teacher"
      studentHref="/dev/listening-practice"
    />
  );
}
