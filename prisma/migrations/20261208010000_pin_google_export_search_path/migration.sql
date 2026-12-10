-- Preserve the trigger and queue; only make name resolution deterministic.
ALTER FUNCTION public.coolink_queue_google_export() SET search_path = public, pg_temp;
