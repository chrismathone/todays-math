import { Fragment } from "react";
import katex from "katex";
import { plainMathToTex } from "@/lib/math-explorers/plainMath";

// The preview's curated fragments are inline math. Use the same KaTeX renderer
// without the product's lazy Markdown chunk or framework asset requests.
export function MathText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={className}>
      {plainMathToTex(text)
        .split(/(\$[^$]+\$)/g)
        .map((part, index) =>
          part.startsWith("$") && part.endsWith("$") ? (
            <span
              key={index}
              className="offline-math"
              dangerouslySetInnerHTML={{
                __html: katex.renderToString(part.slice(1, -1), {
                  throwOnError: false,
                }),
              }}
            />
          ) : (
            <Fragment key={index}>{part}</Fragment>
          ),
        )}
    </span>
  );
}
export const FadingMath = MathText;
