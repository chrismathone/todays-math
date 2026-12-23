-- 최상위 계정 보호(2026-12-23). 마스터 키 파일을 가진 사람만 이 계정의 권한 · 상태를 바꾸거나 지울 수 있다.
-- DB 에는 키의 sha256 만 둔다. 등록된 줄이 없으면 아무것도 막지 않는다(시험 · 새 DB).
-- 본인이 앱에서 바꾸는 칸(이름 · 비밀번호 · eywa 연결 · 세션 판)은 막지 않는다 — 앱 라우트가 본인만 허용한다.
CREATE SCHEMA IF NOT EXISTS master_guard;
REVOKE ALL ON SCHEMA master_guard FROM PUBLIC;
CREATE TABLE master_guard.protected_account (
  user_id uuid PRIMARY KEY,
  key_sha256 text NOT NULL CHECK (key_sha256 ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON master_guard.protected_account FROM PUBLIC;
ALTER TABLE master_guard.protected_account ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION master_guard.key_matches(expected text) RETURNS boolean
LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
  SELECT COALESCE(encode(sha256(convert_to(NULLIF(current_setting('app.master_key', true), ''), 'UTF8')), 'hex') = expected, false)
$$;

CREATE FUNCTION master_guard.guard_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE expected text;
BEGIN
  SELECT key_sha256 INTO expected FROM master_guard.protected_account WHERE user_id = OLD.id;
  IF FOUND AND NOT master_guard.key_matches(expected) THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'master_account_protected' USING ERRCODE = '42501';
    END IF;
    IF (NEW.id, NEW.email, NEW.role, NEW.is_admin, NEW.is_super_admin, NEW.branch_id, NEW.branch_role,
        NEW.approval_status, NEW.disabled_menus, NEW.deleted_at, NEW.suspended_at, NEW.manual_suspended_at, NEW.auth_source)
       IS DISTINCT FROM
       (OLD.id, OLD.email, OLD.role, OLD.is_admin, OLD.is_super_admin, OLD.branch_id, OLD.branch_role,
        OLD.approval_status, OLD.disabled_menus, OLD.deleted_at, OLD.suspended_at, OLD.manual_suspended_at, OLD.auth_source) THEN
      RAISE EXCEPTION 'master_account_protected' USING ERRCODE = '42501';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;

-- 보호 목록 자체도 지금 키가 있어야 바꾸거나 지운다.
CREATE FUNCTION master_guard.guard_registry() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  IF NOT master_guard.key_matches(OLD.key_sha256) THEN
    RAISE EXCEPTION 'master_account_protected' USING ERRCODE = '42501';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION master_guard.key_matches(text), master_guard.guard_user(), master_guard.guard_registry() FROM PUBLIC;

-- 이름 차례로 돈다 — eywa_user_guard 가 정한 마지막 값을 본다.
CREATE TRIGGER zz_master_account_guard BEFORE UPDATE OR DELETE ON public."user"
  FOR EACH ROW EXECUTE FUNCTION master_guard.guard_user();
CREATE TRIGGER master_registry_guard BEFORE UPDATE OR DELETE ON master_guard.protected_account
  FOR EACH ROW EXECUTE FUNCTION master_guard.guard_registry();
