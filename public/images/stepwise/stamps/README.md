# 참 잘했어요 도장 시안

| 파일 | 시안 | 글꼴 | SVG 용량 |
| --- | --- | --- | ---: |
| `stamp-a.svg` | 호를 따라 쓴 글자와 큰 웃는 얼굴 | Jua | 23,931 B |
| `stamp-b.svg` | 꽃잎 테두리와 굵은 한 줄 | Jua | 25,804 B |
| `stamp-c.svg` | 오른쪽 열부터 읽는 세로 붓글씨 낙관 | Nanum Brush Script | 29753 B |
| `stamp-d.svg` | 장식 없는 굵은 원과 거친 인주 결 | Black Han Sans | 25,439 B |
| `stamp-e.svg` | 직접 그린 고양이 칭찬 도장 | Jua | 26,423 B |

각 SVG는 240 × 240 viewBox와 투명 배경을 사용한다. fontTools의 SVGPathPen으로 한글 윤곽을 추출했다. 도장마다 한 가지 인주색을 사용했고, 잉크 마스크와 변위 필터로 종이에 찍힌 결을 만들었다. 기존 `well-done.svg`와 `well-done-alt.svg`도 이 폴더에 있다.

[비교 미리보기](http://localhost:3002/images/stepwise/stamps/preview.html)는 칠판에서 220px, 화이트보드에서 160px로 표시한다.

## 글꼴 출처와 라이선스

- Jua Regular · Copyright 2018 The Jua Project Authors. [원본과 SIL Open Font License 1.1](https://github.com/google/fonts/tree/main/ofl/jua)
- Nanum Brush Script · Copyright © 2010 NHN Corporation. [원본과 SIL Open Font License 1.1](https://github.com/google/fonts/tree/main/ofl/nanumbrushscript)
- Black Han Sans · Copyright 2015 The Black Han Sans Project Authors. [원본과 SIL Open Font License 1.1](https://github.com/google/fonts/tree/main/ofl/blackhansans)


## 고른 안 (2026-11-26)

원장님이 **D · 굵은 한 줄 원형**을 고르셨다. 글자가 원 테두리에 걸쳐 있어 글자 패스만 가운데 기준 0.87배로 줄였고(`stamp-d.svg`), 화면이 쓰는 `well-done.svg` 는 이 D 의 사본이다.
