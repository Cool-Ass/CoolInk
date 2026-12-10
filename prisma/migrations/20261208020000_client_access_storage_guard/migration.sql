-- Immediate app logout/blocking also applies to still-valid Storage JWTs.
-- Preserve the existing Auth/erasure checks and restrict only this private bucket.
CREATE OR REPLACE FUNCTION public.coolink_storage_identity_active()
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users u WHERE u.id = auth.uid()
      AND (u.banned_until IS NULL OR u.banned_until <= now())
  ) AND NOT EXISTS (
    SELECT 1 FROM public."Client" c JOIN public."AccountDeletionRequest" r ON r."clientId" = c.id
    WHERE c."supabaseUserId" = auth.uid()::text
      AND r.status IN ('executing', 'execution_failed', 'completed', 'completed_retained', 'retention_review', 'awaiting_retention_execution', 'retention_retained')
  ) AND NOT EXISTS (
    SELECT 1 FROM public."Client" c JOIN public."SiteSetting" s ON s.key = 'internal.clientBlock:' || c.id
    WHERE c."supabaseUserId" = auth.uid()::text
  ) AND NOT EXISTS (
    SELECT 1 FROM public."SiteSetting" s
    WHERE s.key = 'auth_revoked_session:' || encode(sha256(convert_to(auth.uid()::text || ':' || (auth.jwt()->>'session_id'), 'UTF8')), 'hex')
  );
$$;
REVOKE ALL ON FUNCTION public.coolink_storage_identity_active() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.coolink_storage_identity_active() TO authenticated;
