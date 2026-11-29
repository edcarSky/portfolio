-- Owner authorization uses a server-controlled Auth app_metadata claim.
-- Assign app_metadata.role = "portfolio_owner" to the authorized Auth user through
-- the Supabase Auth Admin API before requiring owner-only access in the client.
-- Do not use user_metadata for authorization and do not store owner email in source.

CREATE OR REPLACE FUNCTION public.is_portfolio_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $function$
  SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_owner', false);
$function$;

REVOKE ALL ON FUNCTION public.is_portfolio_owner() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_portfolio_owner() TO authenticated;

ALTER POLICY "Portfolio owner manages ATS CV profile" ON public.cv_profiles
USING ((SELECT auth.uid()) = owner_id AND (SELECT public.is_portfolio_owner()))
WITH CHECK ((SELECT auth.uid()) = owner_id AND (SELECT public.is_portfolio_owner()));

ALTER POLICY "Portfolio owner manages ATS CV versions" ON public.cv_versions
USING ((SELECT auth.uid()) = owner_id AND (SELECT public.is_portfolio_owner()))
WITH CHECK ((SELECT auth.uid()) = owner_id AND (SELECT public.is_portfolio_owner()));

ALTER POLICY "Portfolio owner manages inquiries" ON public.inquiries
USING ((SELECT public.is_portfolio_owner()))
WITH CHECK ((SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only inquiries delete" ON public.inquiries
USING ((SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only inquiries select" ON public.inquiries
USING ((SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only inquiries update" ON public.inquiries
USING ((SELECT public.is_portfolio_owner()))
WITH CHECK ((SELECT public.is_portfolio_owner()));

ALTER POLICY "Portfolio owner only job applications" ON public.job_applications
USING (owner_id = (SELECT auth.uid()) AND (SELECT public.is_portfolio_owner()))
WITH CHECK (owner_id = (SELECT auth.uid()) AND (SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only job documents" ON public.job_documents
USING (owner_id = (SELECT auth.uid()) AND (SELECT public.is_portfolio_owner()))
WITH CHECK (owner_id = (SELECT auth.uid()) AND (SELECT public.is_portfolio_owner()));

ALTER POLICY "Owner manages documents" ON public.public_documents
USING ((SELECT public.is_portfolio_owner()))
WITH CHECK ((SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only documents delete" ON public.public_documents
USING ((SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only documents insert" ON public.public_documents
WITH CHECK ((SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only documents select" ON public.public_documents
USING (is_published = true OR (SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only documents update" ON public.public_documents
USING ((SELECT public.is_portfolio_owner()))
WITH CHECK ((SELECT public.is_portfolio_owner()));

ALTER POLICY "Owner manages site content" ON public.site_content
USING ((SELECT public.is_portfolio_owner()))
WITH CHECK ((SELECT public.is_portfolio_owner()));
ALTER POLICY "Owner manages site settings" ON public.site_settings
USING ((SELECT public.is_portfolio_owner()))
WITH CHECK ((SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only site settings delete" ON public.site_settings
USING ((SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only site settings insert" ON public.site_settings
WITH CHECK ((SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only site settings select" ON public.site_settings
USING (
  key = ANY (ARRAY['profile_photo','asset_team_logo','asset_hero_background','asset_watermark','asset_video_thumbnail'])
  OR (SELECT public.is_portfolio_owner())
);
ALTER POLICY "Portfolio owner only site settings update" ON public.site_settings
USING ((SELECT public.is_portfolio_owner()))
WITH CHECK ((SELECT public.is_portfolio_owner()));

ALTER POLICY "Owner manages testimonials" ON public.testimonials
USING ((SELECT public.is_portfolio_owner()))
WITH CHECK ((SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only testimonials delete" ON public.testimonials
USING ((SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only testimonials insert" ON public.testimonials
WITH CHECK ((SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only testimonials select" ON public.testimonials
USING ((status = 'approved' AND publication_consent = true) OR (SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only testimonials update" ON public.testimonials
USING ((SELECT public.is_portfolio_owner()))
WITH CHECK ((SELECT public.is_portfolio_owner()));

ALTER POLICY "Owner reads visitor events" ON public.visitor_events
USING ((SELECT public.is_portfolio_owner()));

ALTER POLICY "Portfolio owner manages portfolio storage" ON storage.objects
USING (
  bucket_id = ANY (ARRAY['portfolio-documents','portfolio-assets'])
  AND (SELECT public.is_portfolio_owner())
)
WITH CHECK (
  bucket_id = ANY (ARRAY['portfolio-documents','portfolio-assets'])
  AND (SELECT public.is_portfolio_owner())
);
ALTER POLICY "Portfolio owner only portfolio assets" ON storage.objects
USING (bucket_id <> 'portfolio-assets' OR (SELECT public.is_portfolio_owner()))
WITH CHECK (bucket_id <> 'portfolio-assets' OR (SELECT public.is_portfolio_owner()));
ALTER POLICY "Portfolio owner only private job storage" ON storage.objects
USING (
  bucket_id <> 'job-application-private'
  OR ((SELECT public.is_portfolio_owner()) AND (storage.foldername(name))[1] = (SELECT auth.uid())::text)
)
WITH CHECK (
  bucket_id <> 'job-application-private'
  OR ((SELECT public.is_portfolio_owner()) AND (storage.foldername(name))[1] = (SELECT auth.uid())::text)
);
