-- Jobs get product/reference photos, a free-text description and reference links. Safe to rerun.

alter table jobs add column if not exists images text[] not null default '{}';
alter table jobs add column if not exists description text;
alter table jobs add column if not exists reference_links text[] not null default '{}';

alter table jobs drop constraint if exists job_images_https;
alter table jobs add constraint job_images_https
  check (array_length(images, 1) is null or (array_length(images, 1) <= 6
         and array_to_string(images, ' ') ~* '^https://\S+( https://\S+)*$'));

alter table jobs drop constraint if exists job_links_http;
alter table jobs add constraint job_links_http
  check (array_length(reference_links, 1) is null
         or array_to_string(reference_links, ' ') ~* '^https?://\S+( https?://\S+)*$');
