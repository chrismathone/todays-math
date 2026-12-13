import type { ReasoningFamily } from "./types";
import { airtimeFamily } from "./g6Medium/airtime";
import { invitationsFamily } from "./g6Medium/invitations";
import { discountsFamily } from "./g6Medium/discounts";
import { votesFamily } from "./g6Medium/votes";
import { stripFamily } from "./g6Medium/strip";
import { semicirclesFamily } from "./g6Medium/semicircles";
import { photosFamily } from "./g6Medium/photos";
import { bottlesFamily } from "./g6Medium/bottles";
import { prismNetFamily } from "./g6Medium/prismNet";
import { framesFamily } from "./g6Medium/frames";
import { trainFamily } from "./g6Medium/train";

export const g6MediumFamilies: readonly ReasoningFamily[] = [
  airtimeFamily,
  invitationsFamily,
  discountsFamily,
  votesFamily,
  stripFamily,
  semicirclesFamily,
  photosFamily,
  bottlesFamily,
  prismNetFamily,
  framesFamily,
  trainFamily,
];

export { g6MediumAnchors } from "./concepts";
