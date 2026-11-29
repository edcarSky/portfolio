-- Consolidate permissive policies and remove anonymous CV metadata access.
-- Visitors may submit only consented inquiries. Only the portfolio owner may read/manage them.
DROP POLICY IF EXISTS "Portfolio owner manages inquiries" ON public.inquiries;
CREATE POLICY "Portfolio owner reads inquiries"
ON public.inquiries FOR SELECT TO authenticated
USING (public.is_portfolio_owner());
CREATE POLICY "Portfolio owner updates inquiries"
ON public.inquiries FOR UPDATE TO authenticated
USING (public.is_portfolio_owner())
WITH CHECK (public.is_portfolio_owner());
CREATE POLICY "Portfolio owner deletes inquiries"
ON public.inquiries FOR DELETE TO authenticated
USING (public.is_portfolio_owner());

-- CV and cover-letter metadata is not public. Authenticated visitors may read
-- published metadata only after the supported social sign-in flow.
DROP POLICY IF EXISTS "Public reads published documents" ON public.public_documents;
DROP POLICY IF EXISTS "Public visitors read published CV metadata" ON public.public_documents;
DROP POLICY IF EXISTS "Authenticated visitors read published documents" ON public.public_documents;
DROP POLICY IF EXISTS "Owner manages documents" ON public.public_documents;
CREATE POLICY "Published visitors and owner read documents"
ON public.public_documents FOR SELECT TO authenticated
USING (is_published = true OR public.is_portfolio_owner());
CREATE POLICY "Portfolio owner inserts documents"
ON public.public_documents FOR INSERT TO authenticated
WITH CHECK (public.is_portfolio_owner());
CREATE POLICY "Portfolio owner updates documents"
ON public.public_documents FOR UPDATE TO authenticated
USING (public.is_portfolio_owner())
WITH CHECK (public.is_portfolio_owner());
CREATE POLICY "Portfolio owner deletes documents"
ON public.public_documents FOR DELETE TO authenticated
USING (public.is_portfolio_owner());

-- The Job Center is an owner-only workspace, not a self-service feature for visitors.
DROP POLICY IF EXISTS "Owners manage their job applications" ON public.job_applications;
CREATE POLICY "Portfolio owner manages job applications"
ON public.job_applications FOR ALL TO authenticated
USING (owner_id = (SELECT auth.uid()) AND public.is_portfolio_owner())
WITH CHECK (owner_id = (SELECT auth.uid()) AND public.is_portfolio_owner());
DROP POLICY IF EXISTS "Owners manage their job documents" ON public.job_documents;
CREATE POLICY "Portfolio owner manages job documents"
ON public.job_documents FOR ALL TO authenticated
USING (owner_id = (SELECT auth.uid()) AND public.is_portfolio_owner())
WITH CHECK (owner_id = (SELECT auth.uid()) AND public.is_portfolio_owner());
