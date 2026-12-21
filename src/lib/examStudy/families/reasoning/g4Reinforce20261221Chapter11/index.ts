import { comparing } from "./comparing";
import { fiveDigits } from "./fiveDigits";
import { hundredMillion } from "./hundredMillion";
import { myriadScales } from "./myriadScales";
import { skipCounting } from "./skipCounting";
import { tenThousand } from "./tenThousand";
import { trillion } from "./trillion";

export const g4Reinforce20261221Chapter11Families = [
  ...tenThousand,
  ...fiveDigits,
  ...myriadScales,
  ...hundredMillion,
  ...trillion,
  ...skipCounting,
  ...comparing,
];
