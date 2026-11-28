-- يمسح كل البيانات التجريبية (كل الحسابات اللي إيميلها @example.com وكل اللي مرتبط بيها).
-- شغّله قبل الإطلاق.

with test_users as (select id from auth.users where email like '%@example.com')
delete from reports where reporter_id in (select id from test_users) or reported_id in (select id from test_users);

with test_users as (select id from auth.users where email like '%@example.com')
delete from deals where client_id in (select id from test_users) or provider_id in (select id from test_users);

with test_users as (select id from auth.users where email like '%@example.com')
delete from messages where sender_id in (select id from test_users);

with test_users as (select id from auth.users where email like '%@example.com')
delete from jobs where client_id in (select id from test_users);

delete from auth.users where email like '%@example.com';

select 'تم مسح البيانات التجريبية' as result;
