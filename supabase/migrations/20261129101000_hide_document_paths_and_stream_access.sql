-- Visitors do not read public_documents metadata or Storage objects directly.
-- The portfolio-document-download Edge Function checks social-provider claims
-- and streams only published PDFs using server-side credentials.
DROP POLICY IF EXISTS "Published visitors and owner read documents" ON public.public_documents;
CREATE POLICY "Portfolio owner reads documents"
ON public.public_documents FOR SELECT TO authenticated
USING (public.is_portfolio_owner());

ALTER POLICY "Portfolio owner only documents select"
ON public.public_documents
USING (public.is_portfolio_owner());

DROP POLICY IF EXISTS "Authenticated visitors read published portfolio documents" ON storage.objects;
DROP FUNCTION IF EXISTS public.has_supported_social_provider();
