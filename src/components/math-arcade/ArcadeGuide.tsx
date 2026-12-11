import Image from "next/image";
import type { GuideId } from "@/contracts/mathSrsGuide.contract";
import bookmarkGuide from "../../../public/images/guides/bookmark-spirit/guide.webp";
import bookmarkDone from "../../../public/images/guides/bookmark-spirit/done.webp";
import martenGuide from "../../../public/images/guides/marten/guide.webp";
import martenDone from "../../../public/images/guides/marten/done.webp";
import swallowGuide from "../../../public/images/guides/paper-swallow/guide.webp";
import swallowDone from "../../../public/images/guides/paper-swallow/done.webp";
import peerGuide from "../../../public/images/guides/peer-recorder/guide.webp";
import peerDone from "../../../public/images/guides/peer-recorder/done.webp";
import woodGuide from "../../../public/images/guides/wood-friend/guide.webp";
import woodDone from "../../../public/images/guides/wood-friend/done.webp";
import s from "./arcade.module.css";

// Bundle the two decorative poses so the signed-out arcade demo can load them.
const poses = {
  "bookmark-spirit": { guide: bookmarkGuide, done: bookmarkDone },
  marten: { guide: martenGuide, done: martenDone },
  "paper-swallow": { guide: swallowGuide, done: swallowDone },
  "peer-recorder": { guide: peerGuide, done: peerDone },
  "wood-friend": { guide: woodGuide, done: woodDone },
};

export function ArcadeGuide({
  id,
  pose,
}: {
  id: GuideId;
  pose: "guide" | "done";
}) {
  return (
    <Image
      src={poses[id][pose]}
      className={s.sceneGuide}
      alt=""
      aria-hidden="true"
      unoptimized
    />
  );
}
