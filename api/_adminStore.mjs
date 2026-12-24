import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { resolveDataFilePath, writeJsonAtomic } from './_atomicFile.mjs';
import { hasPostgresConfig, loadPgJson, savePgJson } from './_pgStore.mjs';

const ADMIN_FILENAME = 'admin-store.json';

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

const CORE_LESSON_IDS = new Set([
  'tech-1', 'tech-2', 'tech-3',
  'mus-1', 'mus-2', 'mus-3',
  'plas-1', 'plas-2', 'plas-3',
  'str-1', 'str-2', 'str-3',
  'exp-1', 'exp-2', 'exp-3',
  'imp-1', 'imp-2', 'imp-3',
]);

function createDefaultLessonCatalog() {
  const nowIso = '2026-12-20T00:00:00.000Z';
  const rows = [
    ['tech-1', 'technique', 1, 'Ось, стопа и уверенный шаг на каблуках', 28, 'Разбираем постановку стопы, распределение веса на шпильке и уверенный шаг без завала коленей.', 'Уверенная база и стабильный шаг с первой тренировки.', '', ''],
    ['tech-2', 'technique', 2, 'Повороты, переносы веса и чистые линии', 36, 'Контроль оси во вращениях, точные переносы веса и аккуратные линии ног.', 'Чистые вращения и стабильность на связках средней скорости.', '', ''],
    ['tech-3', 'technique', 3, 'Скоростная техника, партер и сложные переходы', 44, 'Продвинутая работа на высокой скорости, уверенные переходы в партер и обратно.', 'Контроль сложной коммерческой хореографии на каблуках.', '', ''],
    ['mus-1', 'musicality', 1, 'Счёт, бит и базовые акценты трека', 25, 'Учимся слышать структуру трека, сильные доли и ставить акценты точно в бит.', 'Движения становятся собранными и ложатся в музыку.', '', ''],
    ['mus-2', 'musicality', 2, 'Синкопы, замедления и игра со скоростью', 34, 'Работа с контрастом темпа, паузами и неожиданными акцентами в музыке.', 'Появляется выразительный грув и глубина в танце.', '', ''],
    ['mus-3', 'musicality', 3, 'Многослойная музыкальность и текст вокала', 40, 'Соединяем работу с битом, фоновыми текстурами и смыслом вокала.', 'Авторская музыкальность, которая цепляет зрителя и камеру.', '', ''],
    ['plas-1', 'plasticity', 1, 'Изоляции корпуса, волны и мягкость рук', 30, 'Базовые изоляции грудного отдела и бёдер, плавные волны и аккуратные кисти.', 'Тело двигается мягче, уходит скованность в плечах.', '', ''],
    ['plas-2', 'plasticity', 2, 'Амплитуда, прогибы и текучесть переходов', 38, 'Увеличиваем амплитуду корпуса и учимся бесшовно соединять движения.', 'Появляется тягучая, красивая пластика на каблуках.', '', ''],
    ['plas-3', 'plasticity', 3, 'Сценическая пластика и контроль в партере', 42, 'Глубокие линии, сложные спирали и контролируемая амплитуда в партере.', 'Выразительный и безопасный партер на уровне профи.', '', ''],
    ['str-1', 'strength', 1, 'Стабилизация кора и укрепление голеностопа', 26, 'Укрепляем стопу, голеностоп и мышцы кора для устойчивости на шпильке.', 'Меньше усталости и риска подворота стопы на классах.', '', ''],
    ['str-2', 'strength', 2, 'Силовые приседания, удержания и контроль оси', 35, 'Работаем над силой ног и спины, чтобы уверенно удерживать низкие уровни.', 'Чистые линии в глубоких позициях без дрожи в коленях.', '', ''],
    ['str-3', 'strength', 3, 'Выносливость в связке и силовые элементы', 42, 'Развиваем выносливость для непрерывной работы в полном треке на каблуках.', 'Лёгкость и энергия от первой до последней восьмёрки.', '', ''],
    ['exp-1', 'expression', 1, 'Взгляд, осанка и работа с камерой', 24, 'Убираем зажим перед камерой, учимся держать взгляд и уверенную осанку.', 'Кадр выглядит дорого и уверенно с первых секунд.', '', ''],
    ['exp-2', 'expression', 2, 'Контраст образов: дерзость и мягкость', 33, 'Тренируем переключение состояний и подачу через мимику и динамику тела.', 'Танец перестаёт быть однообразным и запоминается.', '', ''],
    ['exp-3', 'expression', 3, 'Сценический магнетизм и драматургия номера', 40, 'Строим арку выступления и работаем со вниманием зала и камеры.', 'Мощная сценическая подача для съёмок и кастингов.', '', ''],
    ['imp-1', 'improvisation', 1, 'Снятие зажимов и базовые паттерны фристайла', 27, 'Простые связки-опоры для свободного танца под любой незнакомый трек.', 'Исчезает ступор, когда выключается счёт и идёт фристайл.', '', ''],
    ['imp-2', 'improvisation', 2, 'Смена уровней и свободная реакция на музыку', 35, 'Учимся переходить между верхом, серединой и партером в импровизации.', 'Живой и разнообразный фристайл без однообразных повторов.', '', ''],
    ['imp-3', 'improvisation', 3, 'Авторский стиль и непрерывный фристайл 2 минуты', 42, 'Собираем свой узнаваемый словарь движений и держим форму 2 минуты подряд.', 'Уверенность на баттлах и съёмках с одного дубля.', '', ''],
  ];

  /** @type {import('./_adminStore.d.ts').AdminLessonEntry[]} */
  const lessons = rows.map(([id, skillId, level, title, duration, description, benefit, videoId, embedUrl]) => ({
    id: String(id),
    skillId: String(skillId),
    internalLevel: /** @type {1 | 2 | 3} */ (Number(level)),
    title: String(title),
    description: String(description),
    benefit: String(benefit),
    durationMinutes: Number(duration),
    instruction: 'Повторяй связку под счёт, затем под музыку. При желании сними короткий фрагмент для разбора куратора.',
    coverUrl: '',
    kinescopeVideoId: String(videoId),
    kinescopeEmbedUrl: String(embedUrl),
    publishStatus: 'published',
    accessType: 'route',
    publishedAtIso: nowIso,
    updatedAtIso: nowIso,
  }));

  lessons.push({
    id: 'bonus-warmup',
    skillId: 'strength',
    internalLevel: 1,
    title: 'Бонус: разминка стоп и коленей перед каблуками',
    description: 'Короткая подготовка суставов и стопы перед каждой тренировкой на шпильках.',
    benefit: 'Снижает нагрузку на голеностоп и повышает устойчивость.',
    durationMinutes: 6,
    instruction: 'Выполняй перед основным уроком 2–3 раза в неделю.',
    coverUrl: '',
    kinescopeVideoId: '',
    kinescopeEmbedUrl: '',
    publishStatus: 'published',
    accessType: 'bonus',
    publishedAtIso: nowIso,
    updatedAtIso: nowIso,
  });
  return lessons;
}

function createDefaultChatSettings(curators = []) {
  const pool = (curators || []).map((c, idx) => ({
    id: `chat_${c.id || idx + 1}`,
    title: `Чат куратора · ${c.name}`,
    link: c.telegramChatLink || 'https://t.me/highheelsclub_support',
    curatorId: c.id,
  }));
  return {
    clubChannelLink: 'https://t.me/highheelsclub_cohort1',
    curatorChatPool: pool,
    autoDistributeEnabled: true,
  };
}

function resolveChatSettings(store) {
  const fallback = createDefaultChatSettings(store?.curators || []);
  const current = store?.chatSettings;
  if (!current || typeof current !== 'object') return fallback;
  return {
    clubChannelLink: String(current.clubChannelLink || fallback.clubChannelLink).trim(),
    curatorChatPool: Array.isArray(current.curatorChatPool)
      ? current.curatorChatPool
          .filter((item) => item && typeof item.link === 'string' && item.link.trim())
          .map((item, idx) => ({
            id: String(item.id || `chat_${idx + 1}`).trim(),
            title: String(item.title || `Чат #${idx + 1}`).trim(),
            link: String(item.link).trim(),
            curatorId: item.curatorId ? String(item.curatorId).trim() : undefined,
          }))
      : fallback.curatorChatPool,
    autoDistributeEnabled:
      typeof current.autoDistributeEnabled === 'boolean'
        ? current.autoDistributeEnabled
        : fallback.autoDistributeEnabled,
  };
}

function pickLeastLoadedChat(store, membersList) {
  const settings = resolveChatSettings(store);
  const curators = Array.isArray(store?.curators) ? store.curators : [];
  const pool =
    settings.curatorChatPool.length > 0
      ? settings.curatorChatPool
      : curators.map((c) => ({
          id: `chat_${c.id}`,
          title: c.name,
          link: c.telegramChatLink,
          curatorId: c.id,
        }));
  if (pool.length === 0) return null;

  const counts = new Map();
  for (const item of pool) counts.set(item.link, 0);
  for (const m of membersList || []) {
    if (m.curatorChatLink && counts.has(m.curatorChatLink)) {
      counts.set(m.curatorChatLink, counts.get(m.curatorChatLink) + 1);
    }
  }
  let chosen = pool[0];
  let minCount = counts.get(chosen.link) ?? 0;
  for (const item of pool) {
    const c = counts.get(item.link) ?? 0;
    if (c < minCount) {
      minCount = c;
      chosen = item;
    }
  }
  const matchedCurator = chosen.curatorId
    ? curators.find((c) => c.id === chosen.curatorId)
    : curators.find((c) => c.telegramChatLink === chosen.link);
  return {
    link: chosen.link,
    curatorId: matchedCurator?.id ?? chosen.curatorId,
    curatorName: matchedCurator?.name ?? chosen.title,
    clubChannelLink: settings.clubChannelLink,
  };
}

/** @returns {import('./_adminStore.d.ts').AdminStoreData} */
export function createEmptyAdminStore() {
  return {
    staff: [],
    curators: [],
    members: [],
    lessons: createDefaultLessonCatalog(),
    chatSettings: {
      clubChannelLink: 'https://t.me/highheelsclub_cohort1',
      curatorChatPool: [],
      autoDistributeEnabled: true,
    },
  };
}

function normalizeStaffTgId(raw) {
  return String(raw || '').trim().replace(/^tg_/i, '').toLowerCase();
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
      const normClean = normalizeStaffTgId(cleanTg);
      if (normClean) {
        const matchedCurator = (store.curators || []).find(
          (c) => normalizeStaffTgId(c.telegramId) === normClean
        );
        if (matchedCurator) {
          return {
            telegramId: cleanTg,
            name: matchedCurator.name || 'Куратор клуба',
            role: 'curator',
            curatorId: matchedCurator.id,
          };
        }
        const matchedStaff = (store.staff || []).find(
          (s) => s.role === 'curator' && normalizeStaffTgId(s.telegramId) === normClean
        );
        if (matchedStaff) {
          return {
            telegramId: cleanTg,
            name: matchedStaff.name || 'Куратор клуба',
            role: 'curator',
            curatorId: matchedStaff.curatorId || `cur_${normClean}`,
          };
        }
        return {
          telegramId: cleanTg,
          name: 'Куратор клуба',
          role: 'curator',
          curatorId: `cur_${normClean}`,
        };
      }
      const firstCurator = (store.curators || [])[0];
      return {
        telegramId: firstCurator?.telegramId || 'curator_staff',
        name: firstCurator?.name || 'Куратор клуба',
        role: 'curator',
        curatorId: firstCurator?.id || 'cur_default',
      };
    }
    return null;
  }

  if (cleanTg) {
    const normClean = normalizeStaffTgId(cleanTg);
    const entry = (store.staff || []).find(
      (s) => normalizeStaffTgId(s.telegramId) === normClean
    );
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
  const chatSettings = resolveChatSettings(store);
  const autoSlot =
    !existing?.curatorChatLink && !payload.curatorChatLink && chatSettings.autoDistributeEnabled
      ? pickLeastLoadedChat(store, nextMembers)
      : null;

  const member = {
    telegramId: tgId,
    name: payload.name ?? existing?.name ?? 'Участница',
    username: payload.username ?? existing?.username,
    email: payload.email ?? existing?.email,
    goalLabel: payload.goalLabel ?? existing?.goalLabel,
    directionId: payload.directionId ?? existing?.directionId,
    supportPreference: payload.supportPreference ?? existing?.supportPreference,
    assignedCuratorId:
      existing?.assignedCuratorId ?? payload.assignedCuratorId ?? autoSlot?.curatorId ?? defaultCurator?.id,
    assignedCuratorName:
      existing?.assignedCuratorName ??
      payload.assignedCuratorName ??
      autoSlot?.curatorName ??
      defaultCurator?.name,
    curatorChatLink:
      existing?.curatorChatLink ??
      payload.curatorChatLink ??
      autoSlot?.link ??
      defaultCurator?.telegramChatLink,
    clubChannelLink:
      existing?.clubChannelLink ?? payload.clubChannelLink ?? chatSettings.clubChannelLink,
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
 * Редактирование описания, видео и всех полей доступно И ДО публикации (draft), И ПОСЛЕ публикации (published).
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {Partial<import('./_adminStore.d.ts').AdminLessonEntry> & { id?: string }} payload
 * @param {Date} [now]
 */
export function upsertLesson(store, actor, payload, now = new Date()) {
  assertRole(actor, ['admin', 'owner']);
  const id = String(payload.id || '').trim() || `custom_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`;

  const nextLessons = [...(store.lessons || [])];
  const idx = nextLessons.findIndex((l) => l.id === id);
  const existing = idx >= 0 ? nextLessons[idx] : null;
  const nowIso = now.toISOString();

  const nextStatus =
    payload.publishStatus === 'draft'
      ? 'draft'
      : payload.publishStatus === 'published'
        ? 'published'
        : existing?.publishStatus ?? 'draft';

  const publishedAtIso =
    nextStatus === 'published'
      ? existing?.publishedAtIso || nowIso
      : existing?.publishedAtIso;

  const entry = {
    id,
    skillId: payload.skillId ?? existing?.skillId ?? 'technique',
    internalLevel: /** @type {1 | 2 | 3} */ (payload.internalLevel ?? existing?.internalLevel ?? 1),
    title: payload.title !== undefined ? String(payload.title) : existing?.title ?? 'Новый урок',
    description: payload.description !== undefined ? String(payload.description) : existing?.description ?? '',
    benefit: payload.benefit !== undefined ? String(payload.benefit) : existing?.benefit ?? '',
    durationMinutes: Math.max(1, Number(payload.durationMinutes ?? existing?.durationMinutes ?? 8) || 8),
    instruction: payload.instruction !== undefined ? String(payload.instruction) : existing?.instruction ?? '',
    coverUrl: payload.coverUrl !== undefined ? String(payload.coverUrl) : existing?.coverUrl ?? '',
    kinescopeVideoId:
      payload.kinescopeVideoId !== undefined
        ? String(payload.kinescopeVideoId).trim()
        : existing?.kinescopeVideoId ?? '',
    kinescopeEmbedUrl:
      payload.kinescopeEmbedUrl !== undefined
        ? String(payload.kinescopeEmbedUrl).trim()
        : existing?.kinescopeEmbedUrl ?? '',
    publishStatus: nextStatus,
    accessType:
      payload.accessType === 'bonus'
        ? 'bonus'
        : payload.accessType === 'route'
          ? 'route'
          : existing?.accessType ?? 'route',
    publishedAtIso,
    updatedAtIso: nowIso,
  };

  if (idx >= 0) {
    nextLessons[idx] = entry;
  } else {
    nextLessons.unshift(entry);
  }

  return { store: { ...store, lessons: nextLessons }, lesson: entry };
}

/**
 * Удаление дополнительного/пользовательского урока или черновика.
 * 18 базовых уроков маршрута защищены от случайного удаления.
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {string} lessonId
 */
export function deleteLesson(store, actor, lessonId) {
  assertRole(actor, ['admin', 'owner']);
  const cleanId = String(lessonId || '').trim();
  if (!cleanId) {
    const err = /** @type {Error & { statusCode?: number }} */ (new Error('Не указан ID урока.'));
    err.statusCode = 400;
    throw err;
  }
  if (CORE_LESSON_IDS.has(cleanId)) {
    const err = /** @type {Error & { statusCode?: number }} */ (
      new Error('Базовый урок маршрута нельзя удалить — переведите его в «Черновик», чтобы скрыть от участниц.')
    );
    err.statusCode = 400;
    throw err;
  }
  const nextLessons = (store.lessons || []).filter((l) => l.id !== cleanId);
  return { store: { ...store, lessons: nextLessons }, deletedId: cleanId };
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

/**
 * Обновление общих настроек ссылок на чаты (администратор и владелец).
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {Partial<import('./_adminStore.d.ts').ChatSettings>} payload
 */
export function updateChatSettings(store, actor, payload) {
  assertRole(actor, ['admin', 'owner']);
  const current = resolveChatSettings(store);
  const nextSettings = {
    clubChannelLink:
      typeof payload.clubChannelLink === 'string' && payload.clubChannelLink.trim()
        ? payload.clubChannelLink.trim()
        : current.clubChannelLink,
    curatorChatPool: Array.isArray(payload.curatorChatPool)
      ? payload.curatorChatPool
          .filter((item) => item && typeof item.link === 'string' && item.link.trim())
          .map((item, idx) => ({
            id: String(item.id || `chat_${Date.now()}_${idx}`).trim(),
            title: String(item.title || `Чат #${idx + 1}`).trim(),
            link: String(item.link).trim(),
            curatorId: item.curatorId ? String(item.curatorId).trim() : undefined,
          }))
      : current.curatorChatPool,
    autoDistributeEnabled:
      typeof payload.autoDistributeEnabled === 'boolean'
        ? payload.autoDistributeEnabled
        : current.autoDistributeEnabled,
  };
  return {
    store: { ...store, chatSettings: nextSettings },
    chatSettings: nextSettings,
  };
}

/**
 * Ручное назначение ссылок на чаты конкретной участнице (администратор и владелец).
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {{ memberTelegramId: string; curatorChatLink?: string; clubChannelLink?: string }} payload
 * @param {Date} [now]
 */
export function assignMemberChatLinks(store, actor, payload, now = new Date()) {
  assertRole(actor, ['admin', 'owner']);
  const tgId = String(payload.memberTelegramId || '').trim();
  if (!tgId) {
    const err = /** @type {Error & { statusCode?: number }} */ (new Error('Не указан telegramId участницы.'));
    err.statusCode = 400;
    throw err;
  }
  const nextMembers = [...(store.members || [])];
  const idx = nextMembers.findIndex((m) => m.telegramId === tgId);
  const nowIso = now.toISOString();
  const chatSettings = resolveChatSettings(store);

  if (idx >= 0) {
    nextMembers[idx] = {
      ...nextMembers[idx],
      curatorChatLink:
        payload.curatorChatLink !== undefined
          ? payload.curatorChatLink.trim() || nextMembers[idx].curatorChatLink
          : nextMembers[idx].curatorChatLink,
      clubChannelLink:
        payload.clubChannelLink !== undefined
          ? payload.clubChannelLink.trim() || chatSettings.clubChannelLink
          : nextMembers[idx].clubChannelLink,
      updatedAtIso: nowIso,
    };
  } else {
    nextMembers.unshift({
      telegramId: tgId,
      name: 'Участница',
      curatorChatLink: payload.curatorChatLink?.trim() || undefined,
      clubChannelLink: payload.clubChannelLink?.trim() || chatSettings.clubChannelLink,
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
 * Автоматическое равномерное распределение участниц по чатам кураторов.
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {{ onlyUnassigned?: boolean }} [payload]
 * @param {Date} [now]
 */
export function autoDistributeMemberChats(store, actor, payload = {}, now = new Date()) {
  assertRole(actor, ['admin', 'owner']);
  const onlyUnassigned = Boolean(payload?.onlyUnassigned);
  const chatSettings = resolveChatSettings(store);
  const nextMembers = (store.members || []).map((m) => ({ ...m }));
  const nowIso = now.toISOString();
  let updatedCount = 0;

  if (onlyUnassigned) {
    for (let i = 0; i < nextMembers.length; i += 1) {
      if (!nextMembers[i].curatorChatLink) {
        const slot = pickLeastLoadedChat(store, nextMembers);
        if (slot) {
          nextMembers[i] = {
            ...nextMembers[i],
            assignedCuratorId: slot.curatorId ?? nextMembers[i].assignedCuratorId,
            assignedCuratorName: slot.curatorName ?? nextMembers[i].assignedCuratorName,
            curatorChatLink: slot.link,
            clubChannelLink: nextMembers[i].clubChannelLink || slot.clubChannelLink,
            updatedAtIso: nowIso,
          };
          updatedCount += 1;
        }
      } else if (!nextMembers[i].clubChannelLink) {
        nextMembers[i].clubChannelLink = chatSettings.clubChannelLink;
        nextMembers[i].updatedAtIso = nowIso;
        updatedCount += 1;
      }
    }
  } else {
    // Полное равномерное перераспределение по пулу
    const pool =
      chatSettings.curatorChatPool.length > 0
        ? chatSettings.curatorChatPool
        : (store.curators || []).map((c) => ({
            id: `chat_${c.id}`,
            title: c.name,
            link: c.telegramChatLink,
            curatorId: c.id,
          }));
    if (pool.length > 0) {
      for (let i = 0; i < nextMembers.length; i += 1) {
        const slot = pool[i % pool.length];
        const matchedCurator = slot.curatorId
          ? (store.curators || []).find((c) => c.id === slot.curatorId)
          : (store.curators || []).find((c) => c.telegramChatLink === slot.link);
        nextMembers[i] = {
          ...nextMembers[i],
          assignedCuratorId: matchedCurator?.id ?? slot.curatorId ?? nextMembers[i].assignedCuratorId,
          assignedCuratorName: matchedCurator?.name ?? slot.title ?? nextMembers[i].assignedCuratorName,
          curatorChatLink: slot.link,
          clubChannelLink: chatSettings.clubChannelLink,
          updatedAtIso: nowIso,
        };
        updatedCount += 1;
      }
    }
  }

  return {
    store: { ...store, members: nextMembers, chatSettings },
    updatedCount,
  };
}

function hasUpstashConfig() {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

export async function loadAdminStore() {
  if (hasPostgresConfig()) {
    const parsed = await loadPgJson('admin');
    if (!parsed) return createEmptyAdminStore();
    return {
      staff: Array.isArray(parsed?.staff) ? parsed.staff : createEmptyAdminStore().staff,
      curators: Array.isArray(parsed?.curators) ? parsed.curators : createEmptyAdminStore().curators,
      members: Array.isArray(parsed?.members) ? parsed.members : [],
      lessons: Array.isArray(parsed?.lessons) && parsed.lessons.length > 0 ? parsed.lessons : createDefaultLessonCatalog(),
      chatSettings: resolveChatSettings(parsed),
    };
  }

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
            chatSettings: resolveChatSettings(parsed),
          };
        } catch {
          return createEmptyAdminStore();
        }
      }
    }
  }

  try {
    const raw = await fs.readFile(resolveDataFilePath(ADMIN_FILENAME), 'utf8');
    const parsed = JSON.parse(raw);
    return {
      staff: Array.isArray(parsed?.staff) ? parsed.staff : createEmptyAdminStore().staff,
      curators: Array.isArray(parsed?.curators) ? parsed.curators : createEmptyAdminStore().curators,
      members: Array.isArray(parsed?.members) ? parsed.members : [],
      lessons: Array.isArray(parsed?.lessons) && parsed.lessons.length > 0 ? parsed.lessons : createDefaultLessonCatalog(),
      chatSettings: resolveChatSettings(parsed),
    };
  } catch {
    return createEmptyAdminStore();
  }
}

export async function saveAdminStore(store) {
  if (hasPostgresConfig()) {
    await savePgJson('admin', store);
    return;
  }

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

  await writeJsonAtomic(resolveDataFilePath(ADMIN_FILENAME), store);
}
