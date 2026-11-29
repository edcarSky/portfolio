-- Restrict visitor reads to published portfolio documents only.
-- The portfolio-documents bucket stays private. Visitors must authenticate before
-- requesting a signed URL. Owners retain access through the separate owner policy.

DROP POLICY IF EXISTS "Authenticated visitors read portfolio documents" ON storage.objects;
DROP POLICY IF EXISTS "Public visitors create links for published CV only" ON storage.objects;

CREATE POLICY "Authenticated visitors read published portfolio documents"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'portfolio-documents'
  AND EXISTS (
    SELECT 1
    FROM public.public_documents AS d
    WHERE d.storage_path = objects.name
      AND d.is_published = true
  )
);
