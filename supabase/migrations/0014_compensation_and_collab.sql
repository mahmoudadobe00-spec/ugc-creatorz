-- What the creator gets (cash, gift, free service, or cash + product) and whether the job is one-off or monthly.
-- For gift/service jobs the budget fields hold the approximate value. Safe to rerun.

alter table jobs add column if not exists compensation text not null default 'cash';
alter table jobs add column if not exists collab_type text not null default 'one_time';

alter table jobs drop constraint if exists job_compensation_known;
alter table jobs add constraint job_compensation_known check (compensation in ('cash', 'gift', 'service', 'cash_gift'));
alter table jobs drop constraint if exists job_collab_known;
alter table jobs add constraint job_collab_known check (collab_type in ('one_time', 'monthly'));

-- Gift or free-service jobs can't take paid-ads rights.
alter table jobs drop constraint if exists job_gift_organic_only;
alter table jobs add constraint job_gift_organic_only check (compensation in ('cash', 'cash_gift') or usage = 'organic');
