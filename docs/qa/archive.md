# 검증 자료 열기

2026년 12월 14일에 과거 검증 화면 559개와 결과 파일 11개를 비공개 Supabase Storage로 옮겼다. 새로 받은 저장소에서 예전 보고서의 그림과 첨부 파일을 열려면 아래 명령 중 하나를 저장소 루트에서 실행한 뒤 보고서를 다시 연다. 앱 실행과 배포에는 복원이 필요 없다.

## Git 기록에서 복원

기준 커밋 `50334dae4`가 있는 작업 공간에서는 네트워크나 인증 키 없이 복원할 수 있다.

```sh
node scripts/storage/restore-qa.mjs
```

## 비공개 저장소에서 복원

이전 커밋이 없는 경우 프로젝트 관리자 환경에서 실행한다. 로컬 `.env`에 `SUPABASE_URL`과 `SUPABASE_SECRET_KEY`가 필요하다. 키는 브라우저나 문서에 넣지 않는다.

```sh
node --env-file=.env scripts/storage/restore-qa.mjs --storage
```

두 방법 모두 [원본 경로와 SHA-256 목록](archive-20261214.json)을 사용한다. 기존 파일이 원본과 다르면 덮어쓰지 않고 중지한다. 새로 촬영한 결과를 유지하려면 별도 작업 공간에서 복원한다. 복원한 경로 570개는 Git에서 제외한다. 새 증거를 커밋하려면 새 경로에 저장한다.

## 확인

```sh
node scripts/storage/restore-qa.mjs --check
```

검사 명령은 네트워크 요청이나 파일 쓰기 없이 경로와 내용을 확인한다. 비공개 버킷 `todays-math-qa-private`에는 내용이 같은 파일을 한 번만 보관한다. `sha256/<파일 지문>`에 원본 547개가 있고 `manifests/<목록 지문>.json`에 복원 목록이 있다. 목록의 SHA-256은 `92e33b5f0585d43aba9416952f8e14e875fc4a122673de982ee917491872636c`다.
