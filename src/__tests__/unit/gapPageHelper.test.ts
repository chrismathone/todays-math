/** 보강 2차가 함께 쓰는 지면 시험 부품이 1차 모듈에서도 똑같이 통과하는가. */
import { GAP_COMMON_A } from "@/lib/high/gap/commonA";
import { M2_CHOOSE } from "@/lib/middle/m2Choose";
import { describeGapPages } from "../helpers/gapPage";

describeGapPages(
  "고등 1차",
  GAP_COMMON_A,
  GAP_COMMON_A.map((e) => e.rpmType),
);
describeGapPages(
  "중학 1차",
  M2_CHOOSE,
  M2_CHOOSE.map((e) => e.rpmType),
);
