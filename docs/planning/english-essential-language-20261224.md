# 중고등 필수 단어 · 숙어 · 문법 자료 (2026-12-24 · 번호 없는 문서)

원장님 2026-12-24 «중고등학생이 알아야하는 필수 영단어나 숙어 문법 이런 자료가 있는지도 찾아봐» · «그걸 바탕으로 지문을 만들면 더 완벽할테니까».

지문에 어떻게 심는지는 [지문 문항 은행의 메타데이터](english-reading-bank-metadata-20261224.md) §2.9.

## 1. 결론

| | 있나 | 무엇을 쓰나 |
| --- | --- | --- |
| **단어** | **공식 목록이 있다** — 그리고 이미 우리 코드에 들어 있다 | 교육부 고시 별표 3, 3,000개. 초등 800 · 중고 공통 1,200 · 그 밖 1,000 |
| **문법** | **공식 목록이 있다** — 이번에 원문을 받았다 | 교육부 고시 별표 4, 40범주 예문 350개. 예문마다 초 · 중 · 고 어디서 시작하는지 표시 |
| **숙어** | **공식 목록이 없다** | 수능 · 모의평가 39부에 실제로 나온 것을 세어 만들었다(345개) |

## 2. 단어

- 교육과정의 3,000개는 `src/lib/english/text/basicWords.ts` 에 있다(12-22, 듣기 은행을 지을 때 넣었다). 지문 난이도를 잴 때 이미 쓴다.
- 교육부의 권장은 학교급마다 익히는 낱말 수와 «**기본 어휘에서 90% 이상**»(중학교 · 공통영어 · 영어Ⅰ·Ⅱ)이다. 중학교는 3년 동안 1,500개, 공통영어까지 1,800개, 영어Ⅱ 까지 2,500개 안이다.
- 재 보니 이 목록이 **수능 · 모의평가 읽기 글의 약 96%를 덮는다**(2015 ~ 2027학년도 39부, 낱말 15만 7천 개, 파생어 포함 · 이름 제외).
- 나머지 4%에서 네 부 이상 나온 낱말을 읽고 **105개**를 골랐다 — capacity · consequence · cue · ecosystem · cognitive · subsequent · dilemma · trait · spatial · attain · violate · ancestor · obstacle · autonomy · entity · nuance · paradox · vulnerable …. 고2 · 고3 지문의 보충 낱말로 쓴다.

## 3. 문법

| | 범주 40 가운데 예문 |
| --- | --- |
| 초등에서 시작 | 73 |
| 중학교에서 시작 | 193 |
| 고등학교에서 시작 | 83 |

- 고등학교에서 시작하라고 한 것: 미래완료 · 완료부정사 · 가정법 과거완료와 도치 · 조동사 + have p.p. · 전치사 + 관계대명사 · 관계부사 · 앞 문장을 받는 which · 복합관계사 · 독립분사구문 · 완료분사구문 · with + 분사 · 부정어 도치 · It ~ that 강조 · 관계대명사 what 의 강조 · 동격의 that · 완료 수동 · 사역 · 지각동사의 수동.
- 이것은 «권장»이고, 학교 교과서가 중3 에서 먼저 가르치기도 한다. 그래서 학년은 우리 «기출분석»의 학년별 문법 단원표(중1 ~ 고3)로 정하고, 이 표는 **아직 이른 문법을 막는 자**로 쓴다.
- 표시가 없는 예문이 하나 있다(«I'd rather we had dinner now.» — 원문에도 없다).

## 4. 숙어

공식 목록이 없어서 **실제로 나온 것을 셌다.** 평가원이 로그인 없이 공개하는 2015 ~ 2027학년도 수능 · 6월 · 9월 모의평가 39부의 읽기 글에서, 위키낱말사전의 숙어 표제어 1만 6천여 개가 몇 부에 나왔는지 세고, 두 부 이상 나온 786개를 읽어 골랐다. 떨어져 있는 짝 표현(not only ~ but)은 따로 셌다. **모두 345개, 그 가운데 다섯 부 이상 나온 것이 162개다.**

| 갈래 | 수 | 많이 나온 차례(뒤의 수는 39부 가운데 나온 부수) |
| --- | --- | --- |
| 연결 · 전환 | 37 | for example 39 · in fact 26 · in addition 21 · for instance 20 · as a result 19 · in other words 15 · at the same time 14 · on the other hand 14 · in turn 12 · of course 12 |
| 전치사 · 접속사 노릇 | 63 | such as 37 · based on 33 · out of 31 · rather than 31 · kind of 27 · according to 25 · as well as 25 · because of 24 · in order to 22 · due to 18 |
| 동사 + 전치사 · 부사 | 134 | lead to 34 · think of 24 · engage in 19 · look for 17 · look forward to 17 · search for 17 · arrive at 16 · deal with 16 · end up 15 · give up 15 |
| 동사 + 명사 | 19 | take place 16 · make sense 9 · take advantage of 9 · take into account 7 · feel free 5 · take a deep breath 5 · come true 4 · have a hard time 4 · make a mistake 4 · pay attention to 4 |
| 짝 표현 | 20 | from A to B 37 · both A and B 35 · between A and B 34 · allow / enable A to 33 · It ~ that 강조 · 가주어 33 · help A (to) 23 · not only A but (also) B 23 · either A or B 21 · regard / view / see A as B 21 · so + 형용사 + that 21 |
| 부사구 | 58 | at least 23 · at all 20 · over time 18 · of one's own 17 · in time 10 · on one's own 10 · no more 9 · a great deal 8 · at a time 7 · in advance 7 |
| 그 밖 | 14 | used to 19 · each other 18 · point of view 11 · work of art 8 · ought to 6 · way of thinking 4 · vast majority 3 · big picture 2 · comfort zone 2 · fine line 2 |

짝 표현의 부수는 글자 꼴로 센 어림이다(«so + 형용사 + that» 같은 것은 조금 넉넉하게 잡힌다).

## 5. 쓰지 않는 것

| 자료 | 까닭 |
| --- | --- |
| PHRASE List(숙어 505) · PHaVE List(구동사 150) | 영어교육 연구에서 가장 많이 쓰는 목록이지만 **이용 조건이 적혀 있지 않다.** 저장소에 옮기지 않는다 |
| 시중 단어장 · 숙어장(능률 · 메가 등)의 목록 | 고르고 늘어놓은 것이 저작물이다. 베끼지 않는다 |
| 영국 English Vocabulary Profile | 따로 정한 이용 조건이 있다. 확인하기 전에는 쓰지 않는다 |

CEFR-J 단어 7,798개와 문법 항목은 상업 이용이 허락돼 받아 두었다. 일본 학습자 기준이라 지금은 견주어 보는 데만 쓴다.

## 6. 한계

- 수능 · 모의평가는 **고3 시험**이다. 중학교 숙어는 이 목록만으로 정하지 않고, 교과서 단원과 교육과정 예문을 먼저 본다.
- 낱말 덮는 몫은 접사를 떼는 규칙으로 센 어림이다. 파생어를 빼고 엄격하게 세면 93%다.
- 숙어는 후보 목록에 있는 것만 셌다. 후보에 없는 표현은 놓친다. 고른 사람은 리드 하나다 — 원장님이 빼거나 더하실 수 있다.

## 7. 어디에 있나

자료는 저장소 밖 `/Users/bagsoseon/todays-math-data/wordlists/` 에 있다. 받은 곳과 이용 조건은 그 안 `source/README.txt`. 시험지 원문은 세고 나서 지운다.

- 교육과정 원문: [교육부 고시 제2022-33호](https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=141&boardSeq=93458&lev=0&m=0404) 붙임2 의 별책 14
- 어휘 지침: [경기도교육청 자료](https://www.goe.go.kr/resource/old/BBSMSTR_000000030136/BBS_202307111028067791.pdf)
- 수능 · 모의평가: [평가원 기출문제](https://www.suneung.re.kr/boardCnts/list.do?boardID=1500234&m=0403&s=suneung)
- 숙어 후보: [위키낱말사전 구동사](https://en.wiktionary.org/wiki/Category:English_phrasal_verbs) · [관용구](https://en.wiktionary.org/wiki/Category:English_idioms) (CC BY-SA 4.0)
- [CEFR-J 자료](https://github.com/openlanguageprofiles/olp-en-cefrj) · [NGSL](https://www.newgeneralservicelist.com/new-general-service-list)
- 쓰지 않기로 한 목록: [Schmitt 자료실](https://norbertschmitt.co.uk/vocabulary-resources)
