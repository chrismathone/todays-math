import * as trig from "@/lib/examStudy/families/reasoning/stock/m3DecemberSixthTrig";
import * as circles from "@/lib/examStudy/families/reasoning/stock/m3DecemberSixthCircles";

export const sixthSubjects = [
  [
    trig.averagedReadings,
    "J30502",
    [/삼각비 표/, /사인/, /코사인/, /평균/],
    [/각|u,v/, /사이/],
    [/45/, /u\+v|두 각/],
  ],
  [
    trig.twoChordTape,
    "J30502",
    [/반지름/, /두 현/, /30/],
    [/가장 짧|최소/, /자연수/],
    [/줄/, /부족|직전|앞 자연수/],
  ],
  [
    trig.rectangleInPlot,
    "J30503",
    [/삼각형/, /직사각형/, /30/, /60/],
    [/넓이가 가장 큰|최대 넓이|넓이의 최댓값/],
    [/가로/, /높이/, /꼭짓점.*위/],
  ],
  [
    trig.mirroredRoute,
    "J30503",
    [/바닥/, /시선|수평/, /30/, /60/],
    [/가장 짧|최단/],
    [/거쳐|경유/, /하나|유일/],
  ],
  [
    trig.slopingTrough,
    "J30503",
    [/바닥/, /물/, /30/],
    [/깊이/, /닿/],
    [/높은 쪽/, /단면/, /넓이/],
  ],
  [
    circles.angleTangentPair,
    "J30602",
    [/두 반직선/, /두 원/, /접/],
    [/큰 원의 반지름/, /길이/],
    [/바깥쪽/, /서로도|서로 접/],
  ],
  [
    circles.perpendicularChordInvariant,
    "J30601",
    [/두 현/, /수직/, /중심/],
    [/제곱합/, /지름|선분/],
    [/반쪽|반현/, /돌려도|일정|바뀌지/],
  ],
] as const;
