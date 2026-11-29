CREATE OR REPLACE FUNCTION public.has_supported_social_provider()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT
    COALESCE(auth.jwt() -> 'app_metadata' ->> 'provider', '') = ANY (
      ARRAY['google','facebook','linkedin_oidc','twitter']
    )
    OR COALESCE(auth.jwt() -> 'app_metadata' -> 'providers', '[]'::jsonb) ?|
      ARRAY['google','facebook','linkedin_oidc','twitter'];
$$;

REVOKE ALL ON FUNCTION public.has_supported_social_provider() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_supported_social_provider() TO authenticated;

DROP POLICY IF EXISTS "Published visitors and owner read documents" ON public.public_documents;
CREATE POLICY "Published visitors and owner read documents"
ON public.public_documents FOR SELECT TO authenticated
USING (
  public.is_portfolio_owner()
  OR (is_published = true AND public.has_supported_social_provider())
);

ALTER POLICY "Portfolio owner only documents select"
ON public.public_documents
USING (
  public.is_portfolio_owner()
  OR (is_published = true AND public.has_supported_social_provider())
);
