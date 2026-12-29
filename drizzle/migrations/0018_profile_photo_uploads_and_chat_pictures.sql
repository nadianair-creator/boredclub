ALTER TABLE public.players
  ADD COLUMN avatar_photo text
  CHECK (avatar_photo IS NULL OR avatar_photo ~ '^[0-9a-fA-F-]{36}/avatar-[0-9a-fA-F-]{36}[.](jpg|png|webp)$');

ALTER TABLE public.chat_messages
  ADD COLUMN sender_id uuid;

CREATE POLICY "Users read their own profile photos"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users upload their own profile photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'profile-pictures' AND (storage.foldername(name))[1] = auth.uid()::text);