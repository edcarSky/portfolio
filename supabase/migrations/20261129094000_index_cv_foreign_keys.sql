CREATE INDEX IF NOT EXISTS cv_profiles_original_document_id_idx
ON public.cv_profiles (original_document_id);

CREATE INDEX IF NOT EXISTS cv_versions_profile_id_idx
ON public.cv_versions (profile_id);
