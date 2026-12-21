const prefix = "reasoning-g4-r20261221-ch25-";
const line = "e4-2-5-1-c1";
const direction = "e4-2-5-1-c2";
const change = "e4-2-5-2-c2";
const plotting = "e4-2-5-3-c1";
const prediction = "e4-2-5-3-c2";

export const g4Reinforce20261221Chapter25Targets: Readonly<
  Record<string, readonly string[]>
> = {
  [prefix + "plateau-and-return"]: [line, direction],
  [prefix + "bypassed-point"]: [line, direction],
  [prefix + "matching-strip"]: [line, direction],
  [prefix + "complement-path"]: [line, direction],
  [prefix + "two-missing-heights"]: [line, direction],
  [prefix + "shortest-direction-record"]: [line, direction],
  [prefix + "accumulated-falls"]: [change],
  [prefix + "longest-above"]: [change],
  [prefix + "returns-hidden-by-loans"]: [change],
  [prefix + "shifted-counter"]: [change],
  [prefix + "usable-scale"]: [plotting],
  [prefix + "elapsed-alignment"]: [plotting],
  [prefix + "repeat-meeting"]: [plotting, prediction],
  [prefix + "estimates-between-points"]: [plotting, prediction],
  [prefix + "one-refill"]: [plotting, prediction],
  [prefix + "threshold-window"]: [plotting, prediction],
};
