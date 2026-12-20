import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_ADMIN_PATH = process.env.HHC_DATA_DIR
  ? path.resolve(process.env.HHC_DATA_DIR, 'admin-store.json')
  : process.env.VERCEL
    ? path.resolve('/tmp', 'high-heels-club-data', 'admin-store.json')
    : path.resolve(process.cwd(), 'data', 'admin-store.json');

const SKILL_IDS = [
  'technique',
  'musicality',
  'plasticity',
  'strength',
  'expression',
  'improvisation',
];

const SKILL_LABELS = {
  technique: 'Техника',
  musicality: 'Музыкальность',
  plasticity: 'Пластика',
  strength: 'Сила и баланс',
  expression: 'Эмоциональность',
  improvisation: 'Импровизация',
};

const LEVEL_LABELS = {
  1: 'Новичок',
  2: 'Средний',
  3: 'Профи',
};

function createDefaultLessonCatalog() {
  const nowIso = '2026-12-20T00:00:00.000Z';
  /** @type {import('./_adminStore.d.ts').AdminLessonEntry[]} */
  const lessons = [];
  for (const skillId of SKILL_IDS) {
    for (const level of [1, 2, 3]) {
      lessons.push({
        id: `lesson_${skillId}_${level}`,
        skillId,
        internalLevel: /** @type {1 | 2 | 3} */ (level),
        title: `${SKILL_LABELS[skillId]} · ${LEVEL_LABELS[level]}`,
        description: `Фокусный урок по направлению «${SKILL_LABELS[skillId]}» (уровень ${level}).`,
        benefit: `Укрепляет навык «${SKILL_LABELS[skillId]}» в танце на каблуках.`,
        durationMinutes: level === 1 ? 7 : level === 2 ? 9 : 10,
        instruction: 'Повторяй связку под счёт, затем под музыку. При желании сними фрагмент для разбора.',
        coverUrl: '',
        kinescopeVideoId: skillId === 'technique' && level === 1 ? 'auto-first-slot' : '',
        publishStatus: 'published',
        accessType: 'route',
        updatedAtIso: nowIso,
      });
    }
  }
  lessons.push({
    id: 'bonus_warmup_heels',
    skillId: 'strength',
    internalLevel: 1,
    title: 'Бонус: разминка стоп и коленей перед каблуками',
    description: 'Короткая подготовка суставов перед каждой тренировкой.',
    benefit: 'Снижает нагрузку на голеностоп и повышает устойчивость.',
    durationMinutes: 6,
    instruction: 'Делай перед основным уроком 2–3 раза в неделю.',
    coverUrl: '',
    kinescopeVideoId: '',
    publishStatus: 'published',
    accessType: 'bonus',
    updatedAtIso: nowIso,
  });
  return lessons;
}

/** @returns {import('./_adminStore.d.ts').AdminStoreData} */
export function createEmptyAdminStore() {
  return {
    staff: [
      {
        telegramId: 'owner_staff',
        name: 'Кристина (владелец)',
        username: 'kristina_owner',
        role: 'owner',
        curatorId: 'cur_owner',
        curatorChatLink: 'https://t.me/kristina_heels_club',
        updatedAtIso: '2026-12-20T00:00:00.000Z',
      },
      {
        telegramId: 'curator_alina',
        name: 'Алина Соколова',
        username: 'alina_hhc',
        role: 'curator',
        curatorId: 'cur_alina',
        curatorChatLink: 'https://t.me/alina_hhc',
        updatedAtIso: '2026-12-20T00:00:00.000Z',
      },
    ],
    curators: [
      {
        id: 'cur_alina',
        name: 'Алина Соколова',
        telegramId: 'curator_alina',
        telegramChatLink: 'https://t.me/alina_hhc',
        createdAtIso: '2026-12-20T00:00:00.000Z',
      },
      {
        id: 'cur_kate',
        name: 'Катя Волкова',
        telegramId: 'curator_kate',
        telegramChatLink: 'https://t.me/kate_hhc',
        createdAtIso: '2026-12-20T00:00:00.000Z',
      },
    ],
    members: [],
    lessons: createDefaultLessonCatalog(),
  };
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Определяет роль сотрудника по коду доступа или записи в реестре staff.
 * Коды задаются через env (по умолчанию для демо: 111111 curator, 222222 admin, 999999 owner).
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {{ passcode?: string; telegramId?: string; env?: Record<string, string | undefined> }} params
 * @returns {import('./_adminStore.d.ts').StaffActor | null}
 */
export function resolveStaffActor(store, { passcode = '', telegramId = '', env = process.env } = {}) {
  const cleanCode = String(passcode || '').trim();
  const cleanTg = String(telegramId || '').trim();

  const curatorCode = (env.CURATOR_ACCESS_CODE || '111111').trim();
  const adminCode = (env.ADMIN_ACCESS_CODE || '222222').trim();
  const ownerCode = (env.OWNER_ACCESS_CODE || '999999').trim();

  if (cleanCode) {
    if (safeEqual(cleanCode, ownerCode)) {
      return {
        telegramId: cleanTg || 'owner_staff',
        name: 'Владелец клуба',
        role: 'owner',
        curatorId: 'cur_owner',
      };
    }
    if (safeEqual(cleanCode, adminCode)) {
      return {
        telegramId: cleanTg || 'admin_staff',
        name: 'Администратор клуба',
        role: 'admin',
      };
    }
    if (safeEqual(cleanCode, curatorCode)) {
      const matched = (store.curators || []).find((c) => c.telegramId === cleanTg);
      return {
        telegramId: cleanTg || 'curator_alina',
        name: matched?.name || 'Алина Соколова',
        role: 'curator',
        curatorId: matched?.id || 'cur_alina',
      };
    }
    return null;
  }

  if (cleanTg) {
    const entry = (store.staff || []).find((s) => s.telegramId === cleanTg);
    if (entry && (entry.role === 'owner' || entry.role === 'admin' || entry.role === 'curator')) {
      return {
        telegramId: entry.telegramId,
        name: entry.name,
        role: entry.role,
        curatorId: entry.curatorId,
      };
    }
  }

  return null;
}

/**
 * @param {import('./_adminStore.d.ts').StaffActor | null | undefined} actor
 * @param {Array<import('./_adminStore.d.ts').StaffRole>} allowedRoles
 */
export function assertRole(actor, allowedRoles) {
  if (!actor || !allowedRoles.includes(actor.role)) {
    const err = /** @type {Error & { statusCode?: number }} */ (
      new Error('Недостаточно прав для выполнения этого действия.')
    );
    err.statusCode = 403;
    throw err;
  }
}

/**
 * Проверяет, что куратор имеет доступ только к закреплённым за ним участницам (CUR-01, ADM-03).
 * При перераспределении старый куратор немедленно теряет доступ.
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {string} memberTelegramId
 */
export function assertCuratorMemberAccess(store, actor, memberTelegramId) {
  if (actor.role === 'owner' || actor.role === 'admin') return true;
  if (actor.role !== 'curator') {
    const err = /** @type {Error & { statusCode?: number }} */ (new Error('Доступ запрещён.'));
    err.statusCode = 403;
    throw err;
  }
  const member = (store.members || []).find((m) => m.telegramId === memberTelegramId);
  if (!member || member.assignedCuratorId !== actor.curatorId) {
    const err = /** @type {Error & { statusCode?: number }} */ (
      new Error('Участница не закреплена за этим куратором — доступ закрыт.')
    );
    err.statusCode = 403;
    throw err;
  }
  return true;
}

/**
 * Назначение/отзыв ролей admin и curator — ТОЛЬКО владелец (owner, ADM-10).
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {{ telegramId: string; name: string; username?: string; role: import('./_adminStore.d.ts').StaffRole; curatorId?: string; curatorChatLink?: string }} payload
 * @param {Date} [now]
 */
export function setStaffRole(store, actor, payload, now = new Date()) {
  assertRole(actor, ['owner']);
  const cleanTg = String(payload.telegramId || '').trim();
  if (!cleanTg) {
    const err = /** @type {Error & { statusCode?: number }} */ (new Error('Укажите Telegram ID сотрудника.'));
    err.statusCode = 400;
    throw err;
  }

  const nextStaff = [...(store.staff || [])];
  const idx = nextStaff.findIndex((s) => s.telegramId === cleanTg);
  const nowIso = now.toISOString();

  if (payload.role === 'member') {
    const filtered = nextStaff.filter((s) => s.telegramId !== cleanTg);
    return {
      store: { ...store, staff: filtered },
      entry: null,
    };
  }

  const entry = {
    telegramId: cleanTg,
    name: String(payload.name || 'Сотрудник').trim(),
    username: payload.username?.trim() || undefined,
    role: payload.role,
    curatorId: payload.curatorId || (payload.role === 'curator' ? `cur_${cleanTg}` : undefined),
    curatorChatLink: payload.curatorChatLink?.trim() || undefined,
    updatedAtIso: nowIso,
  };

  if (idx >= 0) {
    nextStaff[idx] = entry;
  } else {
    nextStaff.push(entry);
  }

  return {
    store: { ...store, staff: nextStaff },
    entry,
  };
}

/**
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {{ id?: string; name: string; telegramId?: string; telegramChatLink?: string }} payload
 * @param {Date} [now]
 */
export function addCurator(store, actor, payload, now = new Date()) {
  assertRole(actor, ['admin', 'owner']);
  const name = String(payload.name || '').trim();
  if (!name) {
    const err = /** @type {Error & { statusCode?: number }} */ (new Error('Введите имя куратора.'));
    err.statusCode = 400;
    throw err;
  }
  const id = payload.id?.trim() || `cur_${Date.now()}`;
  const entry = {
    id,
    name,
    telegramId: payload.telegramId?.trim() || undefined,
    telegramChatLink: payload.telegramChatLink?.trim() || 'https://t.me/highheelsclub_curator',
    createdAtIso: now.toISOString(),
  };
  const nextCurators = [...(store.curators || []).filter((c) => c.id !== id), entry];
  return {
    store: { ...store, curators: nextCurators },
    curator: entry,
  };
}

/**
 * Закрепление/перераспределение участницы за куратором (ADM-03, ADM-08).
 * Предыдущий куратор сразу теряет доступ; история A/B сохраняется.
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {{ memberTelegramId: string; curatorId: string; curatorChatLink?: string }} payload
 * @param {Date} [now]
 */
export function assignMemberToCurator(store, actor, payload, now = new Date()) {
  assertRole(actor, ['admin', 'owner']);
  const curator = (store.curators || []).find((c) => c.id === payload.curatorId);
  if (!curator) {
    const err = /** @type {Error & { statusCode?: number }} */ (new Error('Куратор не найден.'));
    err.statusCode = 404;
    throw err;
  }

  const nextMembers = [...(store.members || [])];
  const idx = nextMembers.findIndex((m) => m.telegramId === payload.memberTelegramId);
  const nowIso = now.toISOString();

  if (idx >= 0) {
    nextMembers[idx] = {
      ...nextMembers[idx],
      assignedCuratorId: curator.id,
      assignedCuratorName: curator.name,
      curatorChatLink: payload.curatorChatLink?.trim() || curator.telegramChatLink,
      updatedAtIso: nowIso,
    };
  } else {
    nextMembers.unshift({
      telegramId: payload.memberTelegramId,
      name: 'Участница',
      assignedCuratorId: curator.id,
      assignedCuratorName: curator.name,
      curatorChatLink: payload.curatorChatLink?.trim() || curator.telegramChatLink,
      pointAStatus: 'not_submitted',
      pointBStatus: 'not_submitted',
      updatedAtIso: nowIso,
    });
  }

  return {
    store: { ...store, members: nextMembers },
    member: nextMembers[idx >= 0 ? idx : 0],
  };
}

/**
 * Синхронизация карточки участницы (включая формат поддержки ONB-16 и статусы A/B).
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {Partial<import('./_adminStore.d.ts').AdminMemberRecord> & { telegramId: string }} payload
 * @param {Date} [now]
 */
export function upsertMemberProfile(store, payload, now = new Date()) {
  const tgId = String(payload.telegramId || '').trim();
  if (!tgId) return { store, member: null };

  const nextMembers = [...(store.members || [])];
  const idx = nextMembers.findIndex((m) => m.telegramId === tgId);
  const defaultCurator = (store.curators || [])[0];
  const existing = idx >= 0 ? nextMembers[idx] : null;

  const member = {
    telegramId: tgId,
    name: payload.name ?? existing?.name ?? 'Участница',
    username: payload.username ?? existing?.username,
    email: payload.email ?? existing?.email,
    goalLabel: payload.goalLabel ?? existing?.goalLabel,
    directionId: payload.directionId ?? existing?.directionId,
    supportPreference: payload.supportPreference ?? existing?.supportPreference,
    assignedCuratorId: existing?.assignedCuratorId ?? payload.assignedCuratorId ?? defaultCurator?.id,
    assignedCuratorName:
      existing?.assignedCuratorName ?? payload.assignedCuratorName ?? defaultCurator?.name,
    curatorChatLink:
      existing?.curatorChatLink ?? payload.curatorChatLink ?? defaultCurator?.telegramChatLink,
    pointAStatus: payload.pointAStatus ?? existing?.pointAStatus ?? 'not_submitted',
    pointBStatus: payload.pointBStatus ?? existing?.pointBStatus ?? 'not_submitted',
    routeStatus: payload.routeStatus ?? existing?.routeStatus ?? 'preliminary_demo',
    routeSummary: payload.routeSummary ?? existing?.routeSummary,
    initialScores: payload.initialScores ?? existing?.initialScores,
    expertScores: payload.expertScores ?? existing?.expertScores,
    pointBScores: payload.pointBScores ?? existing?.pointBScores,
    updatedAtIso: now.toISOString(),
  };

  if (idx >= 0) {
    nextMembers[idx] = member;
  } else {
    nextMembers.unshift(member);
  }

  return { store: { ...store, members: nextMembers }, member };
}

/**
 * Список участниц с жёсткой фильтрацией по роли (куратор видит ТОЛЬКО своих).
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {string} [searchQuery]
 */
export function listMembersForActor(store, actor, searchQuery = '') {
  assertRole(actor, ['curator', 'admin', 'owner']);
  const q = String(searchQuery || '').trim().toLowerCase();
  return (store.members || []).filter((m) => {
    if (actor.role === 'curator' && m.assignedCuratorId !== actor.curatorId) {
      return false;
    }
    if (!q) return true;
    return (
      m.telegramId.toLowerCase().includes(q) ||
      (m.name || '').toLowerCase().includes(q) ||
      (m.username || '').toLowerCase().includes(q) ||
      (m.email || '').toLowerCase().includes(q)
    );
  });
}

/**
 * Добавление или обновление урока в каталоге (ADM-04–05, LIB-02).
 * Сохраняются 18 базовых комбинаций (6 навыков × 3 уровня) + бонусные материалы.
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {Partial<import('./_adminStore.d.ts').AdminLessonEntry> & { id: string }} payload
 * @param {Date} [now]
 */
export function upsertLesson(store, actor, payload, now = new Date()) {
  assertRole(actor, ['admin', 'owner']);
  const id = String(payload.id || '').trim();
  if (!id) {
    const err = /** @type {Error & { statusCode?: number }} */ (new Error('Не указан ID урока.'));
    err.statusCode = 400;
    throw err;
  }

  const nextLessons = [...(store.lessons || [])];
  const idx = nextLessons.findIndex((l) => l.id === id);
  const existing = idx >= 0 ? nextLessons[idx] : null;

  const entry = {
    id,
    skillId: payload.skillId ?? existing?.skillId ?? 'technique',
    internalLevel: /** @type {1 | 2 | 3} */ (payload.internalLevel ?? existing?.internalLevel ?? 1),
    title: payload.title ?? existing?.title ?? 'Новый урок',
    description: payload.description ?? existing?.description ?? '',
    benefit: payload.benefit ?? existing?.benefit ?? '',
    durationMinutes: Number(payload.durationMinutes ?? existing?.durationMinutes ?? 8),
    instruction: payload.instruction ?? existing?.instruction ?? '',
    coverUrl: payload.coverUrl ?? existing?.coverUrl ?? '',
    kinescopeVideoId: payload.kinescopeVideoId ?? existing?.kinescopeVideoId ?? '',
    publishStatus: payload.publishStatus === 'draft' ? 'draft' : payload.publishStatus === 'published' ? 'published' : existing?.publishStatus ?? 'draft',
    accessType: payload.accessType === 'bonus' ? 'bonus' : payload.accessType === 'route' ? 'route' : existing?.accessType ?? 'route',
    updatedAtIso: now.toISOString(),
  };

  if (idx >= 0) {
    nextLessons[idx] = entry;
  } else {
    nextLessons.push(entry);
  }

  return { store: { ...store, lessons: nextLessons }, lesson: entry };
}

/**
 * Нагрузка и очередь по каждому куратору (ADM-08).
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {Array<{ memberTelegramId: string; type: string; status: string }>} submissions
 */
export function getCuratorWorkload(store, submissions = []) {
  const membersByCurator = new Map();
  for (const m of store.members || []) {
    const cid = m.assignedCuratorId || 'unassigned';
    if (!membersByCurator.has(cid)) membersByCurator.set(cid, []);
    membersByCurator.get(cid).push(m);
  }

  const memberToCurator = new Map();
  for (const m of store.members || []) {
    memberToCurator.set(m.telegramId, m.assignedCuratorId || 'unassigned');
  }

  return (store.curators || []).map((cur) => {
    const assigned = membersByCurator.get(cur.id) || [];
    const curSubs = submissions.filter((s) => memberToCurator.get(s.memberTelegramId) === cur.id);
    const pendingTotal = curSubs.filter((s) => s.status === 'submitted' || s.status === 'in_review').length;
    const pendingPointA = curSubs.filter(
      (s) => s.type === 'diagnostic' && (s.status === 'submitted' || s.status === 'in_review')
    ).length;
    const pendingPointB = curSubs.filter(
      (s) => s.type === 'point_b' && (s.status === 'submitted' || s.status === 'in_review')
    ).length;

    return {
      curatorId: cur.id,
      name: cur.name,
      telegramChatLink: cur.telegramChatLink,
      assignedMembersCount: assigned.length,
      incomingWorksCount: curSubs.length,
      pendingQueueCount: pendingTotal,
      pendingPointACount: pendingPointA,
      pendingPointBCount: pendingPointB,
    };
  });
}

function hasUpstashConfig() {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

export async function loadAdminStore() {
  if (hasUpstashConfig()) {
    const base = process.env.UPSTASH_REDIS_REST_URL.trim().replace(/\/$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
    const res = await fetch(`${base}/get/hhc:admin:v1`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const body = await res.json();
      if (body?.result) {
        try {
          const parsed = JSON.parse(body.result);
          return {
            staff: Array.isArray(parsed?.staff) ? parsed.staff : createEmptyAdminStore().staff,
            curators: Array.isArray(parsed?.curators) ? parsed.curators : createEmptyAdminStore().curators,
            members: Array.isArray(parsed?.members) ? parsed.members : [],
            lessons: Array.isArray(parsed?.lessons) && parsed.lessons.length > 0 ? parsed.lessons : createDefaultLessonCatalog(),
          };
        } catch {
          return createEmptyAdminStore();
        }
      }
    }
  }

  try {
    const raw = await fs.readFile(DEFAULT_ADMIN_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      staff: Array.isArray(parsed?.staff) ? parsed.staff : createEmptyAdminStore().staff,
      curators: Array.isArray(parsed?.curators) ? parsed.curators : createEmptyAdminStore().curators,
      members: Array.isArray(parsed?.members) ? parsed.members : [],
      lessons: Array.isArray(parsed?.lessons) && parsed.lessons.length > 0 ? parsed.lessons : createDefaultLessonCatalog(),
    };
  } catch {
    return createEmptyAdminStore();
  }
}

export async function saveAdminStore(store) {
  if (hasUpstashConfig()) {
    const base = process.env.UPSTASH_REDIS_REST_URL.trim().replace(/\/$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
    await fetch(`${base}/set/hhc:admin:v1`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(store)),
    });
    return;
  }

  await fs.mkdir(path.dirname(DEFAULT_ADMIN_PATH), { recursive: true });
  await fs.writeFile(DEFAULT_ADMIN_PATH, JSON.stringify(store, null, 2), 'utf8');
}
