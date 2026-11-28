-- Links shown on profiles must be web links (blocks javascript: and similar schemes).
alter table creator_details drop constraint if exists intro_url_http;
alter table creator_details add constraint intro_url_http
  check (intro_video_url is null or intro_video_url ~* '^https?://');

alter table portfolio_items drop constraint if exists portfolio_url_http;
alter table portfolio_items add constraint portfolio_url_http
  check (url ~* '^https?://');

alter table profiles drop constraint if exists social_links_http;
alter table profiles add constraint social_links_http
  check (array_to_string(social_links, ' ') = '' or array_to_string(social_links, ' ') ~* '^https?://\S+( https?://\S+)*$');
