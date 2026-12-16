import { assignInterceptRecords } from "./interceptRecords";
import { interceptFromSymmetricInputs } from "./intercepts";
import { equalVerticalTravel, splitSlopeTravel } from "./slopes";
import { repairFunctionRecords, reverseFunctionRecords } from "./values";

export const m2WrittenPhase2EleventhFunctionsFamilies = [
  repairFunctionRecords,
  reverseFunctionRecords,
  assignInterceptRecords,
  interceptFromSymmetricInputs,
  equalVerticalTravel,
  splitSlopeTravel,
];
