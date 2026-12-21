-- Only replace known demo values. Never republish an editor's hidden entry.
update public.site_settings
set value = value || '{"email":"olimpiada@ifru.ru","phone":"+7 (495) 369-04-02","address":"107018, Москва, ул. Сущёвский Вал, 16, стр. 4"}'::jsonb,
    updated_at = now()
where key = 'contacts' and value->>'email' = 'finatlon@fin.ru'
  and value->>'phone' = '+7 (495) 123-45-67' and value->>'address' = 'Москва, ул. Профсоюзная, 65';

update public.faqs set answer = replace(answer, 'finatlon@fin.ru', 'olimpiada@ifru.ru')
where answer like '%finatlon@fin.ru%';

update public.faqs set answer = 'Откройте «Подготовка» в подвале сайта. В разделе «Задания прошлых лет» выберите сезон и этап.'
where answer = 'Архив заданий доступен в разделе «Документы» и в наших соцсетях.';

update public.programs
set description = 'Выберите финансовую грамотность или информатику и финтех. Можно участвовать в обоих профилях, подав отдельную заявку на каждый. Участие бесплатное.'
where slug = 'olympiad' and description = 'Олимпиада объединяет старшеклассников, увлечённых экономикой и финансами. Победители получают льготы при поступлении в вузы-партнёры и приглашаются в Финатлон-форум.';

update public.programs
set highlights = '["Школьники 6–11 классов и студенты СПО", "Два профиля на выбор", "Отбор онлайн", "Очный финал в регионах"]'::jsonb
where slug = 'olympiad' and highlights = '["Отборочный онлайн-этап","Очный финал в Москве","Льготы при поступлении","Научное руководство"]'::jsonb;

update public.programs set cta_label = 'Подробнее'
where slug in ('olympiad','quiz') and cta_href = '/events/' || slug and cta_label = 'Участвовать';

insert into public.programs (slug, title, summary, description, highlights, cta_label, cta_href, sort_order)
values ('meetup', 'Финатлон MeetUp', 'Проектная работа для победителей и призёров олимпиады.',
  'На очной встрече в центре «Полюс» команды выбирают задачу, распределяют роли и готовят план проекта. Затем участники продолжают работу дистанционно и обсуждают результаты с наставниками.',
  '["Командные деловые игры", "Работа с экспертами", "Защита проектов"]', 'Подробнее', '/events/meetup', 4)
on conflict (slug) do nothing;

-- Dates from the dated reports, without resolving conflicting future schedules.
update public.timeline_events set is_published = false
where (title, date_label, event_year) in (('Финатлон.Форум','23 апреля',2025),('Финатлон.Олимпиада','28 ноября',2026));

insert into public.timeline_events (title, date_label, event_year, accent, sort_order)
select entry.* from (values
  ('Начало отборочного этапа XXII олимпиады', '1 сентября', 2026, 'blue', 1),
  ('Финатлон MeetUp', '11–16 октября', 2026, 'red', 2),
  ('Финал IX форума «Профессионалы будущего»', '23 ноября — 3 декабря', 2026, 'blue', 3)
) as entry(title, date_label, event_year, accent, sort_order)
where not exists (select 1 from public.timeline_events t where t.title = entry.title and t.event_year = entry.event_year);

-- https://fin-olimp.ru/category/novosti-sobytiya/novosti/
update public.news n set cover_url = replacement.path
from (values
  ('https://i.yapx.ru/ea8kF.jpg', '/materials/economist.png'),
  ('https://i.yapx.ru/ea8o8.jpg', '/materials/teacher.webp'),
  ('https://i.yapx.ru/ea8q3.jpg', null),
  ('https://i.yapx.ru/ea8rN.jpg', null),
  ('https://i.yapx.ru/ea8rr.jpg', null),
  ('https://i.yapx.ru/ea8qV.jpg', '/materials/season-start.png'),
  ('https://fin-olimp.ru/wp-content/uploads/MeetUp-1-700x477.png', '/materials/meetup.png')
) as replacement(previous, path)
where n.cover_url = replacement.previous;

insert into public.news (slug, title, summary, content, cover_url, published_at)
select entry.* from (values
  ('finatlon-meetup-2026', '«Финатлон MeetUp» собрал талантливых школьников со всей страны',
   'Около ста учеников 8–11 классов учились управлять проектами и готовили решения по восьми направлениям.',
   'С 11 по 16 октября в центре «Полюс» Банка России школьники разбирали, как спланировать проект, распределить роли и оценить риски. Восемь команд обсудили планы с наставниками, доработали их и представили свои решения на итоговой защите.',
   '/materials/meetup.png', '2026-10-19 12:00+03'::timestamptz),
  ('olympiad-extension-2026', 'Отборочный этап продлили до 21 января 2027 года',
   'У школьников и студентов колледжей появилось больше времени на регистрацию и выполнение заданий.',
   '26 ноября оргкомитет объявил о продлении регистрации и онлайн-отбора до 21 января включительно. Решение приняли после обращений из регионов, где возникали перебои с электричеством и интернетом.

В XXII олимпиаде могут участвовать ученики 6–11 классов и студенты СПО. Для каждого из двух профилей нужна отдельная заявка. Участие бесплатное.',
   '/materials/season-extension.png', '2026-11-26 12:00+03'::timestamptz),
  ('forum-final-2026', 'Завершился IX форум «Профессионалы будущего»',
   'С 23 ноября по 3 декабря молодые исследователи представили работы в 42 научных секциях.',
   'В программу вошли конкурс исследований и международная научно-практическая конференция. Участники обсуждали устойчивое развитие, инвестиции и финансовые риски с экспертами из университетов и профессиональных объединений.

На конкурс поступила 1 471 работа. Финальные встречи прошли очно и онлайн.',
   '/materials/forum-close.png', '2026-12-04 12:00+03'::timestamptz),
  ('forum-results-2026', 'IX Финатлон форум «Профессионалы будущего». Итоги финала',
   'Из 685 финалистов 570 получили дипломы лауреатов.',
   'Дипломами первой степени отмечены 70 участников, второй степени — 137, третьей — 363. В работе форума участвовали 267 экспертов.

Научные секции объединили исследования экономики, финансов, права и технологий. Среди тем были применение искусственного интеллекта, инвестиции и устойчивое развитие.',
   '/materials/forum-final.png', '2026-12-15 12:00+03'::timestamptz),
  ('kuzbass-2023', 'Школьники Кузбасса об участии в олимпиаде', 'Участники из Кузбасса делятся опытом участия в «Финатлоне».',
   'Смотреть видео на Rutube: https://rutube.ru/play/embed/7ac5cf98d61d939317a143d3d26efdd4', null, '2023-03-17 12:00+03'::timestamptz),
  ('yaroslavl-2023', 'Региональный финал в Ярославле', 'Выпуск программы «Личные финансы» о финале олимпиады для старшеклассников.',
   'Смотреть видео на Rutube: https://rutube.ru/play/embed/b59037f6ad1e4b2a8538ace9e0c55a1a', null, '2023-03-16 12:00+03'::timestamptz),
  ('bashkortostan-2025', 'Финал «Финатлона» в Башкортостане', 'Репортаж с площадки заключительного этапа олимпиады.',
   'Смотреть видео на Rutube: https://rutube.ru/play/embed/f8fca9c59657128860a884d6f9d9c648/?t=336', null, '2025-03-13 12:00+03'::timestamptz)
) as entry(slug, title, summary, content, cover_url, published_at)
where not exists (select 1 from public.news n where n.title = entry.title)
on conflict (slug) do nothing;

-- The appeal rules and consent form both specify 2025/26. Keep the archive copies.
update public.documents d set is_published = false
from public.document_sections s
where d.section_id = s.id and s.slug = 'olympiad-2026-2027' and d.file_path is null
  and d.file_url in ('https://fin-olimp.ru/wp-content/uploads/appeal_2026.pdf',
                     'https://fin-olimp.ru/wp-content/uploads/soglasie_2026-.docx');

update public.documents d
set file_url = 'https://fin-olimp.ru/wp-content/uploads/KalendarnyiPlan_26-27.pdf',
    title = 'Предполагаемый календарный план на 2026/27 год'
from public.document_sections s
where d.section_id = s.id and s.slug = 'olympiad-2026-2027'
  and d.file_url = 'https://fin-olimp.ru/wp-content/uploads/kalendarnyi_plan2026.pdf'
  and d.file_path is null and d.title = 'Календарный план';

insert into public.documents (title, section_id, file_url, sort_order, source)
select entry.title, s.id, entry.url, entry.position, entry.source from (values
  ('olympiad-2026-2027', 'Организаторы олимпиады в регионах России', 'https://fin-olimp.ru/wp-content/uploads/organizatory_v_regionah.pdf', 8, 'olympiad'),
  ('olympiad-archive', 'Оргкомитет олимпиады 2025/26', 'https://fin-olimp.ru/o-proekte/oficial-documents/organizing_committee/', 7, 'olympiad'),
  ('olympiad-archive', 'Методическая комиссия 2025/26', 'https://fin-olimp.ru/o-proekte/oficial-documents/methodological_commission/', 8, 'olympiad'),
  ('olympiad-archive', 'Жюри олимпиады 2025/26', 'https://fin-olimp.ru/o-proekte/oficial-documents/jury/', 9, 'olympiad'),
  ('rsosh-archive', 'Приказ Минобрнауки России № 47н от 16 октября 2018 года', 'http://publication.pravo.gov.ru/document/0001201811080002', 31, 'rsosh')
) as entry(slug, title, url, position, source)
join public.document_sections s on s.slug = entry.slug
where not exists (select 1 from public.documents d where d.section_id = s.id and d.file_url = entry.url);

-- Reuse existing organization cards. A second role does not require another logo.
with directory(name, kind, logo_url, description, website_url, sort_order) as (values
  ('ФинПотребСоюз', 'organizer', '/partners/finpotreb.png', null, null, 10),
  ('Роспотребнадзор', 'organizer', '/partners/rospotrebnadzor.png', null, null, 11),
  ('Национальный институт финансовых рынков и управления', 'organizer', '/partners/nifru.png', null, null, 12),
  ('Институт фондового рынка и управления', 'organizer', '/partners/ifru.png', null, null, 13),
  ('Институт экономики РАН', 'organizer', '/partners/ier.png', null, null, 14),
  ('Московский Политех', 'organizer', '/partners/polytech.jpg', null, null, 15),
  ('Ассоциация развития финансовой грамотности', 'organizer', '/partners/arfg.png', null, null, 16),
  ('Сбербанк', 'partner', '/partners/sber.png', null, null, 17),
  ('Благотворительный фонд «Вклад в будущее»', 'partner', '/partners/vbudushee.png', null, null, 18),
  ('Московская биржа', 'partner', '/partners/moex.png', null, null, 19),
  ('Группа компаний «Финам»', 'partner', '/partners/finam.png', null, null, 20),
  ('Всероссийский союз страховщиков', 'partner', '/partners/vss.png', null, null, 21),
  ('Альянс пенсионных фондов', 'partner', '/partners/anpf.png', null, null, 22),
  ('PRO.FINANSY', 'partner', '/partners/profinansy.png', null, null, 23),
  ('Платёжная система «Мир»', 'partner', '/partners/mir.png', null, null, 24),
  ('Ассоциация юристов России', 'partner', '/partners/aur.png', null, null, 25),
  ('FinEx', 'partner', '/partners/finex.png', null, null, 26),
  ('ДОМ.РФ', 'partner', '/partners/domrf.png', null, null, 27),
  ('Новосибирский дом финансового просвещения', 'partner', '/partners/ndfp.png', null, null, 28),
  ('Адыгейский государственный университет', 'partner', '/partners/adygnet.png', null, null, 29),
  ('Алтайский государственный университет', 'partner', '/partners/altai.png', null, null, 30),
  ('Астраханский государственный университет имени В. Н. Татищева', 'partner', '/partners/astrakhan.png', null, null, 31),
  ('Байкальский государственный университет', 'partner', '/partners/baikal.jpg', null, null, 32),
  ('Белгородский государственный национальный исследовательский университет', 'partner', '/partners/belgu.png', null, null, 33),
  ('Благовещенский государственный педагогический университет', 'partner', '/partners/bgpu.jpg', null, null, 34),
  ('Брянский филиал РЭУ имени Г. В. Плеханова', 'partner', '/partners/breu.jpg', null, null, 35),
  ('Бурятский государственный университет имени Доржи Банзарова', 'partner', '/partners/buryat.png', null, null, 36),
  ('Владимирский государственный университет имени А. Г. и Н. Г. Столетовых', 'partner', '/partners/vlgu.png', null, null, 37),
  ('Волгоградский государственный университет', 'partner', '/partners/volgu.png', null, null, 38),
  ('Воронежский государственный университет', 'partner', '/partners/vsu.png', null, null, 39),
  ('Ивановский государственный университет', 'partner', '/partners/ivgu.png', null, null, 40),
  ('Ингушский государственный университет', 'partner', '/partners/inggu.jpg', null, null, 41),
  ('Образовательный центр «Антарес»', 'partner', '/partners/antares.png', null, null, 42),
  ('Калининградский институт управления', 'partner', '/partners/kiu.jpg', null, null, 43),
  ('Кемеровский государственный университет', 'partner', '/partners/kemsu.png', null, null, 44),
  ('Костромской областной институт развития образования', 'partner', '/partners/koiro.png', null, null, 45),
  ('Кубанский государственный технологический университет', 'partner', '/partners/kubgtu.jpg', null, null, 46),
  ('Курганский государственный университет', 'partner', '/partners/kgsu.jpg', null, null, 47),
  ('Курский государственный университет', 'partner', '/partners/kursk.png', null, null, 48),
  ('Марийский государственный университет', 'partner', '/partners/marsu.jpg', null, null, 49),
  ('Мордовский государственный университет имени Н. П. Огарёва', 'partner', '/partners/mordovia.png', null, null, 50),
  ('Нижегородский институт управления — филиал РАНХиГС', 'partner', '/partners/ranhigs.png', null, null, 51),
  ('Новгородский государственный университет имени Ярослава Мудрого', 'partner', '/partners/novgu.png', null, null, 52),
  ('Новосибирский государственный университет экономики и управления', 'partner', '/partners/nsuem.png', null, null, 53),
  ('Оренбургский государственный университет', 'partner', '/partners/osu.png', null, null, 54),
  ('Пензенский государственный университет', 'partner', '/partners/pgu.png', null, null, 55),
  ('Пермский государственный национальный исследовательский университет', 'partner', '/partners/psu.jpg', null, null, 56),
  ('Псковский государственный университет', 'partner', '/partners/pskov.png', null, null, 57),
  ('Самарский государственный экономический университет', 'partner', '/partners/sseu.png', null, null, 58),
  ('Санкт-Петербургский университет технологий управления и экономики', 'partner', '/partners/spbutuie.jpg', null, null, 59),
  ('Севастопольский государственный университет', 'partner', '/partners/sevgu.png', null, null, 60),
  ('Северо-Кавказская государственная академия', 'partner', '/partners/skga.jpg', null, null, 61),
  ('Смоленский государственный университет', 'partner', '/partners/smolgu.png', null, null, 62),
  ('Ставропольский государственный аграрный университет', 'partner', '/partners/stgau.png', null, null, 63),
  ('Тамбовский государственный университет имени Г. Р. Державина', 'partner', '/partners/tambov.jpg', null, null, 64),
  ('Тихоокеанский государственный университет', 'partner', '/partners/togu.png', null, null, 65),
  ('Томский государственный университет', 'partner', '/partners/tsu.png', null, null, 66),
  ('Тульский государственный университет', 'partner', '/partners/tulsu.jpg', null, null, 67),
  ('Уфимский государственный нефтяной технический университет', 'partner', '/partners/ugntu.png', null, null, 68),
  ('Чувашский государственный университет имени И. Н. Ульянова', 'partner', '/partners/chgu.png', null, null, 69),
  ('Ярославский государственный университет имени П. Г. Демидова', 'partner', '/partners/yar.jpg', null, null, 70),
  ('Телерадиокомпания «Мир»', 'partner', '/partners/mir-tv.jpg', 'Информационный партнёр проекта', null, 71),
  ('hh Students', 'partner', '/partners/hh.jpg', 'Информационный партнёр проекта', 'https://hh.ru/students', 72)
), updated as (
  update public.partners p set logo_url = d.logo_url
  from directory d where lower(btrim(p.name)) = lower(d.name) and nullif(p.logo_url, '') is null
  returning p.id
)
insert into public.partners (name, kind, logo_url, description, website_url, sort_order)
select d.* from directory d
where not exists (select 1 from public.partners p where lower(btrim(p.name)) = lower(d.name));

-- Keep official documents under a neutral catalogue heading.
update public.document_sections
set title = 'Нормативные документы'
where slug = 'rsosh-docs' and title = 'Нормативные документы РСОШ';
