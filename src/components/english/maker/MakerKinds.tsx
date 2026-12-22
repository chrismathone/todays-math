import s from "./maker.module.css";

export type MakerKind = "passage" | "listening";

/** 만들기의 지문 | 듣기 */
export default function MakerKinds({
  kind,
  onChange,
}: {
  kind: MakerKind;
  onChange: (kind: MakerKind) => void;
}) {
  return (
    <div role="group" aria-label="만들 문제" className={s.seg}>
      {(["passage", "listening"] as const).map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={kind === item}
          onClick={() => {
            if (kind !== item) onChange(item);
          }}
        >
          {item === "passage" ? "지문" : "듣기"}
        </button>
      ))}
    </div>
  );
}
