-- Which part of the cover photo shows in the profile banner: 0 = top, 50 = middle, 100 = bottom. Safe to rerun.
alter table profiles add column if not exists cover_position smallint not null default 50;
alter table profiles drop constraint if exists profiles_cover_position_range;
alter table profiles add constraint profiles_cover_position_range check (cover_position between 0 and 100);
