// @vitest-environment node
import { describe, expect, it } from "vitest";
import { formatFractions } from "@/lib/examStudy/families/high/fractions";

const tex = String.raw;

describe("공통수학2 분수 표기", () => {
  it.each([
    [
      tex`$\frac{1+\frac{a}{b}}{x+\frac{1}{x}}$`,
      tex`$\dfrac{1+\frac{a}{b}}{x+\frac{1}{x}}$`,
    ],
    [
      tex`$x^{1+\frac12}+x_{\frac{3}{4}}+\frac12$`,
      tex`$x^{1+\frac12}+x_{\frac{3}{4}}+\dfrac12$`,
    ],
    [
      tex`$\left(\frac12\right)+\left|\dfrac34\right|$`,
      tex`$\left(\dfrac12\right)+\left|\dfrac34\right|$`,
    ],
    [
      tex`점 $(-\dfrac{5}{3}, -2)$에서 $f(\frac12)$까지`,
      tex`점 $\left(-\dfrac{5}{3}, -2\right)$에서 $f\left(\dfrac12\right)$까지`,
    ],
    [tex`$A=\{x\mid x>\frac12\}$`, tex`$A=\left\{x\mid x>\dfrac12\right\}$`],
    [tex`$\{x | x>\dfrac12\}$`, tex`$\left\{x | x>\dfrac12\right\}$`],
    [
      tex`$\{x\mid |x-\frac12|<1\}$`,
      tex`$\left\{x\mid \left|x-\dfrac12\right|<1\right\}$`,
    ],
    [tex`$|x-\frac12|+|x|$`, tex`$\left|x-\dfrac12\right|+|x|$`],
    [
      tex`$[\frac12,1)$와 $(0,\frac12]$`,
      tex`$\left[\dfrac12,1\right)$와 $\left(0,\dfrac12\right]$`,
    ],
    [tex`$(x+\frac{(a+b)}{2})$`, tex`$\left(x+\dfrac{(a+b)}{2}\right)$`],
    [tex`$(x$와 $\dfrac12)$`, tex`$(x$와 $\dfrac12)$`],
  ])("%s", (source, expected) => {
    expect(formatFractions(source)).toBe(expected);
    expect(formatFractions(expected)).toBe(expected);
  });
});
