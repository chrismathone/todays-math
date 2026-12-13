-- 운영 읽기 전용. 강의 확인 문제 적재 전·후 같은 문장으로 점검한다.
-- 자식, 풀린 행, 두 판 이상이 있는 강의는 각각 0이어야 한다.
-- 001·002는 변형 대표 선택(pickFamilyMain)과 같이 단원과 문항류 안에서 생성 시각·ID 순으로 잰다.
WITH lecture AS (
  SELECT id, pool, direct_use_allowed, external_id
  FROM problem
  WHERE external_id LIKE 'lecture:%' OR family_key LIKE 'lecture:%'
), editions AS (
  SELECT split_part(external_id, ':', 2) AS lecture_id
  FROM lecture
  WHERE external_id LIKE 'lecture:%'
  GROUP BY 1
  HAVING count(DISTINCT split_part(external_id, ':', 4)) > 1
), families AS (
  SELECT pool,
         row_number() OVER family AS position,
         lead(pool) OVER family AS next_pool
  FROM problem
  WHERE nullif(btrim(family_key), '') IS NOT NULL
  WINDOW family AS (PARTITION BY unit_id, family_key ORDER BY created_at, id)
)
SELECT
  (SELECT count(*) FROM lecture) AS lecture_rows,
  (SELECT count(*) FROM problem p JOIN lecture l ON l.id = p.origin_problem_id) AS lecture_children,
  (SELECT count(*) FROM lecture WHERE pool <> 'private' OR direct_use_allowed) AS unlocked_lecture_rows,
  (SELECT count(*) FROM editions) AS multi_edition_lectures,
  (SELECT count(*) FROM families WHERE position = 1 AND pool = 'private' AND next_pool = 'shared')
    AS private_main_shared_variant_families;
