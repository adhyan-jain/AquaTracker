-- Private bucket for job photos. No public URLs — reads happen through
-- server-generated signed URLs (edge function using the service role,
-- which bypasses storage RLS), so there is no client-facing select
-- policy on storage.objects for this bucket.
insert into storage.buckets (id, name, public)
values ('job-photos', 'job-photos', false)
on conflict (id) do nothing;

create policy job_photos_bucket_authenticated_upload on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'job-photos');
