-- صور ووصف للطلبات التجريبية (صور عامة من picsum، للتجربة بس). محتاج 0007 يكون اتشغل.

update jobs set
  images = array['https://picsum.photos/seed/serum1/1600/900', 'https://picsum.photos/seed/serum2/900/900', 'https://picsum.photos/seed/serum3/900/900'],
  description = E'عايزين 3 فيديوهات طبيعية كأنك بتكلمي صاحبتك عن السيروم.\nلازم يبان قوام السيروم وهو بيتحط، ولقطة قبل وبعد بعد أسبوعين.\nالجمهور: بنات من 20 لـ 30 سنة.',
  reference_links = array['https://www.tiktok.com/@reference.test/video/1']
where id = '30000000-0000-0000-0000-000000000001';

update jobs set
  images = array['https://picsum.photos/seed/products1/1600/900', 'https://picsum.photos/seed/products2/900/900'],
  description = E'6 منتجات عناية، محتاجين صور على خلفية فاتحة + فيديو قصير للمنتجات مع بعض.'
where id = '30000000-0000-0000-0000-000000000002';

update jobs set
  images = array['https://picsum.photos/seed/kids1/1600/900'],
  description = E'إعلان شامبو أطفال، الطفل بيستحمى ومبسوط. حضور ولي الأمر إجباري.'
where id = '30000000-0000-0000-0000-000000000004';

update jobs set
  images = array['https://picsum.photos/seed/protein1/1600/900', 'https://picsum.photos/seed/protein2/900/900', 'https://picsum.photos/seed/protein3/900/900', 'https://picsum.photos/seed/protein4/900/900'],
  description = E'فيديوهين في الجيم أو برا: تحضير الشيك بعد التمرين وكلام عن الطعم والنتيجة.\nستايل طاقة عالية.'
where id = '30000000-0000-0000-0000-000000000011';

update jobs set
  images = array['https://picsum.photos/seed/plates1/1600/900', 'https://picsum.photos/seed/plates2/900/900'],
  description = E'Unboxing هادي لطقم الأطباق، وبعدين ترابيزة سفرة متجهزة. محتاجين فيديو + 10 صور.'
where id = '30000000-0000-0000-0000-000000000012';

select 'تم: صور ووصف للطلبات التجريبية' as result;
