import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { PGlite } from '@electric-sql/pglite'

const migration = (name) =>
  readFile(
    new URL(`../../supabase/migrations/${name}.sql`, import.meta.url),
    'utf8',
  )
const userId = '11111111-1111-4111-8111-111111111111'
const otherId = '22222222-2222-4222-8222-222222222222'
const adminId = '33333333-3333-4333-8333-333333333333'
const eventId = '44444444-4444-4444-8444-444444444444'

async function asRole(db, role, uid, query, params = []) {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${role}`)
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [
      uid ?? '',
    ])
    return tx.query(query, params)
  })
}

test('demo import, scoring and repeated attempts use the saved question snapshot and admin permissions', async () => {
  const db = new PGlite()
  const admin = (query, params) =>
    asRole(db, 'authenticated', adminId, query, params)
  const visitor = (query, params) => asRole(db, 'anon', null, query, params)
  const importSql = 'select public.demo_import($1::jsonb, $2::jsonb)'
  const startSql =
    "select demo_start('finance','6-7','Москва','Москва') as session"
  const finishSql = 'select demo_finish($1, $2::jsonb) as result'
  const report = [
    { profile: 'finance', grades: '6-7', found: 30, uploaded: 30, issues: [] },
  ]
  const templates = [
    { kind: 'single', options: ['Первый', 'Второй'], solutions: ['2'] },
    {
      kind: 'multiple',
      options: ['Первый', 'Второй', 'Третий'],
      solutions: ['1', '3'],
    },
    {
      kind: 'matching',
      options: ['А', 'Б', 'В'],
      counterparts: ['Икс', 'Игрек', 'Зет'],
      solutions: [],
    },
    {
      kind: 'short',
      options: [],
      solutions: ['Счёт 1,5', 'допустимый ответ'],
    },
    { kind: 'sequence', options: ['Шаг А', 'Шаг Б', 'Шаг В'], solutions: [] },
  ]
  const rows = Array.from({ length: 30 }, (_, index) => ({
    profile: 'finance',
    grades: '6-7',
    number: index + 1,
    body: {
      prompt: `Вопрос ${index + 1}`,
      explanation: 'Пояснение',
      counterparts: [],
      points: 2,
      ...templates[index % 5],
    },
  }))
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema public, auth to anon, authenticated;
    `)
    await db.exec(
      (await migration('20260514000000_init_schema')).replace(
        'create extension if not exists pgcrypto;',
        '',
      ),
    )
    await db.exec(await migration('20261109130000_olympiads_and_profiles'))
    await db.exec(await migration('20261117000000_harden_olympiads'))
    await db.exec(await migration('20261121000000_question_banks'))
    await db.exec(await migration('20261122120000_demo_testing'))
    await db.query('insert into auth.users (id) values ($1), ($2)', [
      adminId,
      userId,
    ])
    await db.query("update profiles set role='admin' where id=$1", [adminId])

    await assert.rejects(visitor(startSql), /ещё не готов/)
    await assert.rejects(
      asRole(db, 'authenticated', userId, importSql, [
        JSON.stringify(rows),
        JSON.stringify(report),
      ]),
      /Недостаточно прав/,
    )
    await assert.rejects(
      admin(importSql, [
        JSON.stringify([
          ...rows.slice(0, 29),
          { ...rows[29], body: { ...rows[29].body, points: 0 } },
        ]),
        JSON.stringify(report),
      ]),
      /check constraint/,
    )
    assert.equal((await admin('select * from demo_questions')).rows.length, 0)
    await admin(importSql, [JSON.stringify(rows), JSON.stringify(report)])
    await assert.rejects(
      visitor('select body from demo_questions'),
      /permission denied/,
    )
    assert.equal(
      (
        await asRole(
          db,
          'authenticated',
          userId,
          'select body from demo_questions',
        )
      ).rows.length,
      0,
    )
    assert.equal(
      (await admin('select * from demo_import_reports')).rows[0].uploaded,
      30,
    )

    const {
      rows: [{ session }],
    } = await visitor(startSql)
    assert.equal(session.questions.length, 30)
    const answers = session.questions.map((question, index) => {
      assert.equal(question.number, index + 1)
      assert.equal('solutions' in question || 'explanation' in question, false)
      const body = rows[index].body
      switch (body.kind) {
        case 'short':
          return ['  СЧЕТ 1.5  ']
        case 'multiple':
          return [...body.solutions].reverse()
        case 'matching':
          return body.counterparts.map((value) =>
            String(question.counterparts.indexOf(value) + 1),
          )
        case 'sequence':
          return body.options.map((value) =>
            String(question.options.indexOf(value) + 1),
          )
        default:
          return body.solutions
      }
    })
    await assert.rejects(
      visitor(finishSql, [session.id, JSON.stringify(answers.slice(0, 29))]),
      /все 30/,
    )
    const incomplete = [...answers]
    incomplete[2] = ['1', '1', '3']
    await assert.rejects(
      visitor(finishSql, [session.id, JSON.stringify(incomplete)]),
      /вопрос №3/,
    )

    const edited = {
      ...rows[0].body,
      points: 5,
      solutions: ['1'],
      prompt: 'Новый текст',
    }
    await admin(
      "update demo_questions set body=$1 where profile='finance' and grades='6-7' and number=1",
      [JSON.stringify(edited)],
    )
    answers[1] = ['1']
    const {
      rows: [{ result }],
    } = await visitor(finishSql, [session.id, JSON.stringify(answers)])
    assert.equal(result.correctCount, 29)
    assert.equal(result.score, 58)
    assert.equal(result.maxScore, 60)
    assert.equal(result.mistakes[0].number, 2)
    assert.deepEqual(result.mistakes[0].solutions, ['1', '3'])
    assert.equal(result.mistakes[0].explanation, 'Пояснение')
    assert.deepEqual(
      (await visitor(finishSql, [session.id, '[]'])).rows[0].result,
      result,
    )

    const second = (await visitor(startSql)).rows[0].session
    assert.notEqual(second.id, session.id)
    assert.equal(second.questions[0].prompt, 'Новый текст')
    assert.equal(second.questions[0].points, 5)
    assert.deepEqual(
      (
        await admin(
          'select correct_count, incorrect_numbers from demo_attempts',
        )
      ).rows,
      [{ correct_count: 29, incorrect_numbers: [2] }],
    )
    assert.equal(
      (
        await asRole(
          db,
          'authenticated',
          userId,
          'select correct_count from demo_attempts',
        )
      ).rows.length,
      0,
    )
    await assert.rejects(
      visitor('select correct_count from demo_attempts'),
      /permission denied/,
    )
  } finally {
    await db.close()
  }
})

for (const existingFormat of [false, true]) {
  test(`upgrade preserves data and enforces permissions (${existingFormat ? 'format' : 'legacy stage'} schema)`, async () => {
    const db = new PGlite()
    try {
      await db.exec(`
        create role anon; create role authenticated; create role service_role bypassrls;
        create schema auth;
        create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
        create function auth.uid() returns uuid language sql stable as
          $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
        grant usage on schema public, auth to anon, authenticated, service_role;
        grant execute on function auth.uid() to anon, authenticated, service_role;
      `)
      // gen_random_uuid is built into Postgres. PGlite does not ship the pgcrypto extension.
      await db.exec(
        (await migration('20260514000000_init_schema')).replace(
          'create extension if not exists pgcrypto;',
          '',
        ),
      )
      await db.exec(await migration('20260515120000_profiles_username_login'))
      await db.exec(await migration('20260930120000_release_orphan_auth_users'))
      await db.exec(await migration('20261109130000_olympiads_and_profiles'))
      await db.exec(
        'grant select, insert, update, delete on all tables in schema public to authenticated, service_role',
      )
      for (const id of [userId, otherId, adminId]) {
        await db.query('insert into auth.users (id, email) values ($1, $2)', [
          id,
          `${id}@example.test`,
        ])
      }
      await db.query("update profiles set role='admin' where id=$1", [adminId])
      await db.query(
        `insert into olympiads (id, slug, title, year, stage, status, is_published, max_participants)
        values ($1, 'existing', 'Real title must survive', 2026, 'final', 'published', true, -1)`,
        [eventId],
      )
      if (existingFormat) {
        await db.exec(
          "alter table olympiads add column format text default 'online'; alter table olympiads add column registration_open boolean default true",
        )
      }
      // Reproduce the real privilege escalation before applying the fix.
      await asRole(
        db,
        'authenticated',
        userId,
        "update profiles set role='admin' where id=$1",
        [userId],
      )
      await db.query("update profiles set role='user' where id=$1", [userId])
      await db.exec(await migration('20261117000000_harden_olympiads'))
      await db.exec(await migration('20261121000000_question_banks'))
      await db.exec(await migration('20261123120000_olympiad_registration'))
      await db.exec(await migration('20261223190000_register_both_profiles'))
      await db.exec(
        await migration('20261123130000_restrict_legacy_public_rpcs'),
      )
      const importBank = (role, uid, bank) =>
        asRole(
          db,
          role,
          uid,
          "select upsert_question_bank($1, '8-9', $2::jsonb) as id",
          [eventId, JSON.stringify(bank)],
        )
      const bank = [
        {
          taskNumber: 1,
          questionType: 'single_choice',
          variants: [
            {
              rowNumber: 1,
              questionText: 'Вопрос',
              options: ['А', 'Б'],
              correctAnswer: 1,
              points: 1,
            },
          ],
        },
      ]
      await assert.rejects(
        () => importBank('anon', null, bank),
        /permission denied/,
      )
      await assert.rejects(
        () => importBank('authenticated', userId, bank),
        /Только администратор/,
      )
      assert.ok((await importBank('authenticated', adminId, bank)).rows[0].id)
      const ordinary = await asRole(
        db,
        'authenticated',
        userId,
        'select correct_answer from question_bank_variants',
      )
      assert.equal(ordinary.rows.length, 0)
      const initial = await asRole(
        db,
        'authenticated',
        adminId,
        'select id, current_version from question_bank_variants',
      )
      assert.equal(initial.rows[0].current_version, 1)
      await asRole(
        db,
        'authenticated',
        adminId,
        'update question_bank_variants set points=2 where id=$1',
        [initial.rows[0].id],
      )
      const versions = await asRole(
        db,
        'authenticated',
        adminId,
        'select version_number from question_variant_versions order by version_number',
      )
      assert.deepEqual(
        versions.rows.map((row) => row.version_number),
        [1, 2],
      )
      const orphanId = '66666666-6666-4666-8666-666666666666'
      await db.query(
        "insert into auth.users (id, email) values ($1, 'orphan@example.test')",
        [orphanId],
      )
      await db.query('delete from profiles where id=$1', [orphanId])
      const release = await asRole(
        db,
        'anon',
        null,
        "select release_orphan_auth_email('orphan@example.test') as released",
      )
      assert.equal(release.rows[0].released, false)
      assert.equal(
        (await db.query('select id from auth.users where id=$1', [orphanId]))
          .rows.length,
        1,
      )
      await db.query("update profiles set city='Saved City' where id=$1", [
        userId,
      ])
      const form = {
        first_name: 'Иван',
        last_name: 'Иванов',
        middle_name: 'Иванович',
        birth_date: '2010-01-01',
        country: 'Российская Федерация',
        federal_district: 'Центральный федеральный округ',
        region: 'Москва',
        postal_code: '123456',
        locality_type: 'город',
        city: 'Москва',
        address: 'Учебная улица',
        is_rural: false,
        phone: '+79990000000',
        class_course: '9',
        school: 'Школа',
        school_address: 'Учебная улица',
        school_phone: '+79990000000',
        school_email: 'school@example.test',
        is_orphan: false,
        has_disability: false,
        motivation: 'Учёба',
        finance_interest: 'Обучение',
        info_source: 'Сайт',
        parent_full_name: 'Иванова Анна',
        parent_email: 'parent@example.test',
        parent_phone: '+79990000000',
        organizations: 'Нет',
        teacher_full_name: 'Петров Иван',
        teacher_phone: '+79990000000',
        teacher_email: 'teacher@example.test',
        ignored_key: 'not persisted',
      }
      const register = (data = form, role = 'authenticated', uid = userId) =>
        asRole(
          db,
          role,
          uid,
          'select register_for_olympiad_profile($1, $2::jsonb) as id',
          [eventId, JSON.stringify(data)],
        )
      await assert.rejects(
        () => register({ last_name: 'Иванов', first_name: 'Иван' }),
        /form_incomplete/,
      )
      await assert.rejects(
        () => register({ ...form, birth_date: '2010-02-31' }),
        /form_incomplete/,
      )
      await assert.rejects(
        () => register(form, 'anon', null),
        /permission denied/,
      )
      assert.equal(
        (await db.query('select city from profiles where id=$1', [userId]))
          .rows[0].city,
        'Saved City',
      )
      const secondId = '88888888-8888-4888-8888-888888888888'
      const pair = (role = 'authenticated') =>
        asRole(
          db,
          role,
          role === 'anon' ? null : adminId,
          'select register_for_both_profiles($1,$2,$3::jsonb) as id',
          [secondId, eventId, JSON.stringify(form)],
        )
      await assert.rejects(() => pair('anon'), /permission denied/)
      await assert.rejects(() => pair(), /profile_closed/)
      assert.equal(
        (
          await db.query(
            'select count(*)::int as n from olympiad_registrations',
          )
        ).rows[0].n,
        0,
      )
      await db.query(
        `insert into olympiads(id,slug,title,year,status,is_published,registration_open)
        values ($1,'other-profile','Second profile',2026,'published',true,true)`,
        [secondId],
      )
      const paired = await pair()
      const registrations = (
        await db.query(
          'select id, profile_id from olympiad_registrations where user_id=$1',
          [adminId],
        )
      ).rows
      assert.equal(registrations.length, 2)
      assert.equal(
        registrations.find((item) => item.profile_id === secondId).id,
        paired.rows[0].id,
      )
      await assert.rejects(() => pair(), /already_registered/)
      await db.query('delete from olympiad_registrations where user_id=$1', [
        adminId,
      ])
      await db.query('delete from olympiads where id=$1', [secondId])
      assert.ok((await register()).rows[0].id)
      const own = await asRole(
        db,
        'authenticated',
        userId,
        'select form_data from olympiad_registrations',
      )
      assert.equal(own.rows[0].form_data.city, 'Москва')
      assert.equal(Object.hasOwn(own.rows[0].form_data, 'ignored_key'), false)
      assert.equal(
        (
          await asRole(
            db,
            'authenticated',
            otherId,
            'select id from olympiad_registrations',
          )
        ).rows.length,
        0,
      )
      await assert.rejects(
        () => asRole(db, 'anon', null, 'select id from olympiad_registrations'),
        /permission denied/,
      )
      await assert.rejects(() => register(), /already_registered/)
      const {
        rows: [existing],
      } = await db.query('select * from olympiads where id=$1', [eventId])
      assert.equal(existing.title, 'Real title must survive')
      assert.equal(existing.max_participants, -1) // no hidden destructive cleanup of historical data
      assert.equal(existing.format, existingFormat ? 'online' : 'offline')
      assert.equal(existing.registration_open, existingFormat ? true : null)
      await db.query('update olympiads set max_participants=1 where id=$1', [
        eventId,
      ])
      await assert.rejects(
        () => register(form, 'authenticated', otherId),
        /profile_full/,
      )

      await assert.rejects(
        asRole(
          db,
          'authenticated',
          userId,
          "update profiles set role='admin' where id=$1",
          [userId],
        ),
        /Only administrators/,
      )
      await db.query('delete from profiles where id=$1', [otherId])
      await assert.rejects(
        asRole(
          db,
          'authenticated',
          otherId,
          "insert into profiles (id,role) values ($1,'admin')",
          [otherId],
        ),
        /Only administrators/,
      )
      await asRole(
        db,
        'authenticated',
        otherId,
        'insert into profiles (id) values ($1)',
        [otherId],
      )
      await asRole(
        db,
        'authenticated',
        userId,
        "update profiles set first_name='Allowed' where id=$1",
        [userId],
      )
      await asRole(
        db,
        'authenticated',
        adminId,
        "update profiles set role='admin' where id=$1",
        [otherId],
      )
      await asRole(
        db,
        'service_role',
        null,
        "update profiles set role='user' where id=$1",
        [otherId],
      )
      // New sign-ups still create ordinary profiles after the role trigger is installed.
      await db.query(
        "insert into auth.users (id,email) values ('55555555-5555-4555-8555-555555555555','new@example.test')",
      )
      await asRole(
        db,
        'authenticated',
        adminId,
        'update olympiads set max_participants=100 where id=$1',
        [eventId],
      )
      for (const [slug, status, published] of [
        ['draft', 'draft', true],
        ['hidden', 'published', false],
      ]) {
        await asRole(
          db,
          'authenticated',
          adminId,
          'insert into olympiads (slug,title,year,status,is_published) values ($1,$1,2026,$2,$3)',
          [slug, status, published],
        )
      }
      const publicRows = await asRole(
        db,
        'anon',
        null,
        'select slug from olympiads',
      )
      assert.deepEqual(
        publicRows.rows.map((row) => row.slug),
        ['existing'],
      )
      await assert.rejects(
        asRole(
          db,
          'authenticated',
          userId,
          "insert into olympiads (slug,title,year) values ('bad','bad',2026)",
        ),
        /row-level security/,
      )
      await assert.rejects(
        asRole(
          db,
          'authenticated',
          adminId,
          'update olympiads set max_participants=0 where id=$1',
          [eventId],
        ),
        /olympiads_capacity_valid/,
      )
      await assert.rejects(
        asRole(
          db,
          'authenticated',
          adminId,
          "update olympiads set start_date='2026-11-18',end_date='2026-11-17' where id=$1",
          [eventId],
        ),
        /olympiads_dates_valid/,
      )
      await asRole(
        db,
        'authenticated',
        adminId,
        "update olympiads set start_date='2026-11-17',end_date='2026-11-17' where id=$1",
        [eventId],
      )
      await asRole(
        db,
        'authenticated',
        adminId,
        'insert into olympiad_profiles (user_id,olympiad_id,olympiad_year) values ($1,$2,2026)',
        [userId, eventId],
      )
      assert.equal(
        (
          await asRole(
            db,
            'authenticated',
            userId,
            'select * from olympiad_profiles',
          )
        ).rows.length,
        1,
      )
      assert.equal(
        (
          await asRole(
            db,
            'authenticated',
            otherId,
            'select * from olympiad_profiles',
          )
        ).rows.length,
        0,
      )
      await assert.rejects(
        asRole(
          db,
          'authenticated',
          userId,
          'update olympiad_profiles set score=100 returning *',
        ).then((res) => {
          if (res.rows.length === 0) throw new Error('write denied')
        }),
        /write denied|row-level security/,
      )
      await assert.rejects(
        asRole(
          db,
          'authenticated',
          adminId,
          'update olympiad_profiles set score=-1',
        ),
        /olympiad_profiles_score_valid/,
      )
      await assert.rejects(
        asRole(
          db,
          'authenticated',
          adminId,
          'insert into olympiad_profiles (user_id,olympiad_id,olympiad_year) values ($1,$2,2026)',
          [userId, eventId],
        ),
        /unique constraint/,
      )
    } finally {
      await db.close()
    }
  })
}

test('official qualifying tests pin versions, resume, score and close privately', async () => {
  const db = new PGlite()
  const secondProfile = '55555555-5555-4555-8555-555555555555'
  const firstBank = '66666666-6666-4666-8666-666666666666'
  const secondBank = '77777777-7777-4777-8777-777777777777'
  const action = async (profile, operation, number = null, answer = null) =>
    (
      await asRole(
        db,
        'authenticated',
        userId,
        'select qualifying_test($1, $2, $3, $4) result',
        [profile, operation, number, JSON.stringify(answer)],
      )
    ).rows[0].result
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema auth;
      create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema public, auth to anon, authenticated;
    `)
    await db.exec(
      (await migration('20260514000000_init_schema')).replace(
        'create extension if not exists pgcrypto;',
        '',
      ),
    )
    for (const name of [
      '20261109130000_olympiads_and_profiles',
      '20261117000000_harden_olympiads',
      '20261121000000_question_banks',
      '20261123120000_olympiad_registration',
      '20261217000000_qualifying_tests',
    ]) {
      await db.exec(await migration(name))
    }
    await db.exec(`
      insert into auth.users (id, email) values ('${userId}', 'test@example.test'), ('${otherId}', 'other@example.test');
      insert into olympiads (id, slug, title, year, status, is_published, qualifying_closes_at)
        values ('${eventId}', 'finance', 'Финансы', 2026, 'published', true, now() + interval '1 day'),
          ('${secondProfile}', 'other', 'Другой профиль', 2026, 'published', true, now() + interval '1 day');
      insert into olympiad_registrations (user_id, profile_id, email, first_name, last_name, form_data)
        values ('${userId}', '${eventId}', 'test@example.test', 'Имя', 'Фамилия', '{"class_course":"9"}'),
          ('${userId}', '${secondProfile}', 'test@example.test', 'Имя', 'Фамилия', '{"class_course":"11"}');
      insert into question_banks (id, olympiad_id, grade_category)
        values ('${firstBank}', '${eventId}', '8-9'), ('${secondBank}', '${secondProfile}', '10-11');
    `)
    const cases = [
      ['single_choice', ['А', 'Б'], 1, [1]],
      ['multiple_choice', ['А', 'Б', 'В'], [1, 3], [3, 1]],
      ['short_answer', [], ['Счёт 1,5'], 'Счёт 1,5'],
      [
        'matching',
        [
          { left: 'А', right: 'I' },
          { left: 'Б', right: 'II' },
        ],
        null,
      ],
      ['sequence', ['Первый', 'Второй'], null],
    ]
    for (const [index, [kind, options, correct]] of cases.entries()) {
      const { rows } = await db.query(
        'insert into question_bank_tasks (bank_id, task_number, question_type) values ($1,$2,$3) returning id',
        [firstBank, index + 1, kind],
      )
      await db.query(
        `insert into question_bank_variants (task_id, bank_id, row_number, question_text, options, correct_answer, points)
        values ($1,$2,$3,'Исходный вопрос',$4,$5,2)`,
        [
          rows[0].id,
          firstBank,
          index + 1,
          JSON.stringify(options),
          JSON.stringify(correct),
        ],
      )
    }
    await db.exec(`
      insert into question_bank_tasks (bank_id, task_number, question_type)
        values ('${secondBank}', 1, 'short_answer');
    `)
    assert.equal((await action(secondProfile, 'open')).status, 'unavailable')
    assert.equal(
      (await db.query('select count(*)::int as count from olympiad_attempts'))
        .rows[0].count,
      0,
    )
    await db.exec(`
      insert into question_bank_variants (task_id, bank_id, row_number, question_text, correct_answer, points)
        select id, bank_id, 1, 'Вопрос второго профиля', '["ответ"]', 3
        from question_bank_tasks where bank_id = '${secondBank}';
    `)
    await db.query("update olympiad_registrations set status = 'cancelled' where profile_id = $1", [eventId])
    assert.equal((await action(eventId, 'open')).status, 'unregistered')
    await db.query("update olympiad_registrations set status = 'registered' where profile_id = $1", [eventId])
    const opened = await action(eventId, 'open')
    assert.equal(opened.status, 'in_progress')
    assert.deepEqual(
      opened.questions.map((q) => q.number),
      [1, 2, 3, 4, 5],
    )
    assert.deepEqual(Object.keys(opened.questions[0]).sort(), [
      'answer',
      'kind',
      'number',
      'options',
      'prompt',
    ])
    assert.equal(
      (await action(secondProfile, 'open')).questions[0].prompt,
      'Вопрос второго профиля',
    )
    await db.exec(
      "update question_bank_variants set question_text = 'Новая версия', correct_answer = '2' where bank_id = '" +
        firstBank +
        "' and row_number = 1",
    )
    assert.deepEqual(
      (await action(eventId, 'open')).questions,
      opened.questions,
    )
    assert.equal(
      (await db.query('select count(*)::int as count from olympiad_attempts'))
        .rows[0].count,
      2,
    )
    assert.deepEqual(await action(eventId, 'finish'), {
      status: 'missing',
      numbers: [1, 2, 3, 4, 5],
    })
    await assert.rejects(action(eventId, 'save', 1, [3]), /invalid_test_answer/)
    await action(eventId, 'save', 4, [1, 0])
    assert.deepEqual(
      (await action(eventId, 'open')).questions[3].answer,
      [1, 0],
    )
    const match = opened.questions[3].options.map(
      (q) =>
        opened.questions[3].options.findIndex(
          (o) => o.right === (q.left === 'А' ? 'I' : 'II'),
        ) + 1,
    )
    const sequence = ['Первый', 'Второй'].map(
      (value) => opened.questions[4].options.indexOf(value) + 1,
    )
    for (const [index, answer] of [
      [1],
      [3, 1],
      'счёт 1,5',
      match,
      sequence,
    ].entries()) {
      assert.equal(
        (await action(eventId, 'save', index + 1, answer)).status,
        'saved',
      )
    }
    assert.deepEqual(await action(eventId, 'finish'), { status: 'completed' })
    assert.deepEqual(await action(eventId, 'save', 1, [2]), {
      status: 'completed',
    })
    assert.deepEqual(
      (
        await asRole(
          db,
          'authenticated',
          otherId,
          "select qualifying_test($1, 'open') result",
          [eventId],
        )
      ).rows[0].result,
      { status: 'unregistered' },
    )
    assert.equal(
      (
        await asRole(
          db,
          'authenticated',
          userId,
          'select * from olympiad_attempt_questions',
        )
      ).rows.length,
      0,
    )
    assert.equal(
      (
        await asRole(
          db,
          'authenticated',
          userId,
          'select * from qualifying_test_summaries()',
        )
      ).rows.find((r) => r.completed).score,
      null,
    )
    await db.query("update olympiad_registrations set status = 'cancelled' where profile_id = $1", [secondProfile])
    assert.equal((await action(secondProfile, 'save', 1, 'ответ')).status, 'unregistered')
    await db.query("update olympiad_registrations set status = 'registered' where profile_id = $1", [secondProfile])
    await action(secondProfile, 'save', 1, ' ответ')
    await db.exec(
      "update olympiads set qualifying_closes_at = now() - interval '1 second'",
    )
    const beforeReturn = await db.query(
      'select count(*)::int as count from olympiad_attempts where status = $1',
      ['in_progress'],
    )
    assert.equal(beforeReturn.rows[0].count, 1)
    const close = 'select public.close_expired_qualifying_tests() as count'
    await assert.rejects(
      asRole(db, 'authenticated', userId, close),
      /permission denied/,
    )
    assert.equal(
      (await asRole(db, 'service_role', null, close)).rows[0].count,
      1,
    )
    assert.equal(
      (await asRole(db, 'service_role', null, close)).rows[0].count,
      0,
    )

    assert.deepEqual(await action(secondProfile, 'open'), {
      status: 'completed',
    })
    const grades = await db.query(
      'select completion_reason, total_score::int, correct_count, answered_count from olympiad_attempts order by total_score desc',
    )
    assert.deepEqual(grades.rows, [
      {
        completion_reason: 'participant',
        total_score: 8,
        correct_count: 4,
        answered_count: 5,
      },
      {
        completion_reason: 'deadline',
        total_score: 0,
        correct_count: 0,
        answered_count: 1,
      },
    ])
    await db.exec(
      "update olympiads set qualifying_results_published = true where id = '" +
        eventId +
        "'",
    )
    const published = await asRole(
      db,
      'authenticated',
      userId,
      'select score::int from qualifying_test_summaries() order by score nulls last',
    )
    assert.deepEqual(published.rows, [{ score: 8 }, { score: null }])
  } finally {
    await db.close()
  }
})
