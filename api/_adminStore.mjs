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

const LEGACY_MOCK_LESSON_IDS = new Set([
  'tech-1', 'tech-2', 'tech-3',
  'mus-1', 'mus-2', 'mus-3',
  'plas-1', 'plas-2', 'plas-3',
  'str-1', 'str-2', 'str-3',
  'exp-1', 'exp-2', 'exp-3',
  'imp-1', 'imp-2', 'imp-3',
  'bonus-warmup',
]);

const LEGACY_MOCK_SEED_ISO = '2026-12-20T00:00:00.000Z';

/**
 * Удаляет нетронутые сидовые (моковые) 18 уроков + bonus-warmup,
 * сохраняя любые реальные уроки или уроки, в которых уже прикреплено видео или сделаны правки.
 *
 * @param {unknown} lessons
 * @returns {{ cleaned: import('./_adminStore.d.ts').AdminLessonEntry[]; removed: boolean }}
 */
export function stripUntouchedMockLessons(lessons) {
  if (!Array.isArray(lessons)) {
    return { cleaned: [], removed: false };
  }
  const cleaned = lessons.filter((l) => {
    if (!l || typeof l !== 'object') return false;
    const isLegacyId = LEGACY_MOCK_LESSON_IDS.has(String(l.id || ''));
    const hasNoVideo =
      !String(l.kinescopeVideoId || '').trim() && !String(l.kinescopeEmbedUrl || '').trim();
    const isUntouchedSeedTime =
      l.updatedAtIso === LEGACY_MOCK_SEED_ISO || l.publishedAtIso === LEGACY_MOCK_SEED_ISO;
    return !(isLegacyId && hasNoVideo && isUntouchedSeedTime);
  });
  return { cleaned, removed: cleaned.length !== lessons.length };
}

const DEFAULT_CLUB_CHANNEL_URL = 'https://t.me/+TysMDnO3WbozOGMy';
const LEGACY_CLUB_CHANNEL_URL = 'https://t.me/highheelsclub_cohort1';

function migrateChannelUrl(raw) {
  const s = String(raw || '').trim();
  if (!s || s === LEGACY_CLUB_CHANNEL_URL) return DEFAULT_CLUB_CHANNEL_URL;
  return s;
}

function createDefaultChatSettings(curators = []) {
  const pool = (curators || []).map((c, idx) => ({
    id: `chat_${c.id || idx + 1}`,
    title: `Чат куратора · ${c.name}`,
    link: c.telegramChatLink || 'https://t.me/kkulakova_bot',
    curatorId: c.id,
  }));
  return {
    clubChannelLink: DEFAULT_CLUB_CHANNEL_URL,
    clubChannelChatId: '',
    autoManageChannelAccess: true,
    curatorChatPool: pool,
    autoDistributeEnabled: true,
  };
}

function resolveChatSettings(store) {
  const fallback = createDefaultChatSettings(store?.curators || []);
  const current = store?.chatSettings;
  if (!current || typeof current !== 'object') return fallback;
  return {
    clubChannelLink: migrateChannelUrl(current.clubChannelLink || fallback.clubChannelLink),
    clubChannelChatId: String(current.clubChannelChatId || '').trim(),
    autoManageChannelAccess:
      typeof current.autoManageChannelAccess === 'boolean'
        ? current.autoManageChannelAccess
        : true,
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
    lessons: [],
    chatSettings: {
      clubChannelLink: DEFAULT_CLUB_CHANNEL_URL,
      clubChannelChatId: '',
      autoManageChannelAccess: true,
      curatorChatPool: [],
      autoDistributeEnabled: true,
    },
    appSettings: {
      studentTestAccessEnabled: false,
    },
  };
}

export function normalizeStaffTgId(raw) {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/^(?:#|id:|tg_)/i, '')
    .toLowerCase();
}

export function normalizeStaffUsername(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/^https?:\/\/t\.me\//i, '')
    .replace(/^t\.me\//i, '')
    .replace(/^@+/, '')
    .toLowerCase();
  if (!cleaned || /^\d+$/.test(cleaned)) return '';
  return cleaned;
}

function isNumericTelegramId(raw) {
  const clean = normalizeStaffTgId(raw);
  return /^\d{4,}$/.test(clean);
}

function toCanonicalNumericTgId(raw) {
  const clean = normalizeStaffTgId(raw);
  return /^\d{4,}$/.test(clean) ? `tg_${clean}` : '';
}

function matchesStaffIdentity(entryTgId, entryUsername, normTg, normUser) {
  if (normTg && entryTgId && normalizeStaffTgId(entryTgId) === normTg) {
    return true;
  }
  if (normUser && entryUsername && normalizeStaffUsername(entryUsername) === normUser) {
    return true;
  }
  if (normUser && entryTgId && normalizeStaffUsername(entryTgId) === normUser) {
    return true;
  }
  return false;
}

function normalizeNameKey(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function hasValidAssignedCurator(member, curatorIdsSet) {
  return Boolean(member?.assignedCuratorId && curatorIdsSet.has(member.assignedCuratorId));
}

/**
 * Автоматически «дозаполняет» числовой Telegram ID (tg_<digits>) в staff и curators,
 * если сотрудник был добавлен по @username и впервые вошёл под реальным Telegram аккаунтом.
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {{ telegramId?: string; username?: string }} params
 */
export function reconcileStaffIdentity(store, { telegramId = '', username = '' } = {}) {
  const canonicalTg = toCanonicalNumericTgId(telegramId);
  const normUser = normalizeStaffUsername(username);
  if (!canonicalTg || !normUser) {
    return { store, changed: false };
  }
  const canonicalUser = `@${normUser}`;
  let changed = false;

  const nextStaff = (store.staff || []).map((s) => {
    const matchesByUser =
      normalizeStaffUsername(s.username) === normUser ||
      normalizeStaffUsername(s.telegramId) === normUser;
    if (!matchesByUser) return s;
    const needsTgUpgrade = !isNumericTelegramId(s.telegramId);
    const needsUsernameSync = normalizeStaffUsername(s.username) !== normUser;
    if (!needsTgUpgrade && !needsUsernameSync) return s;
    changed = true;
    return {
      ...s,
      telegramId: needsTgUpgrade ? canonicalTg : s.telegramId,
      username: canonicalUser,
      updatedAtIso: new Date().toISOString(),
    };
  });

  const nextCurators = (store.curators || []).map((c) => {
    const matchesByUser =
      normalizeStaffUsername(c.username) === normUser ||
      normalizeStaffUsername(c.telegramId) === normUser;
    if (!matchesByUser) return c;
    const needsTgUpgrade = !isNumericTelegramId(c.telegramId);
    const needsUsernameSync = normalizeStaffUsername(c.username) !== normUser;
    if (!needsTgUpgrade && !needsUsernameSync) return c;
    changed = true;
    return {
      ...c,
      telegramId: needsTgUpgrade ? canonicalTg : c.telegramId,
      username: canonicalUser,
    };
  });

  if (!changed) return { store, changed: false };
  return {
    store: {
      ...store,
      staff: nextStaff,
      curators: nextCurators,
    },
    changed: true,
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
 * @param {{ passcode?: string; telegramId?: string; username?: string; env?: Record<string, string | undefined> }} params
 * @returns {import('./_adminStore.d.ts').StaffActor | null}
 */
export function resolveStaffActor(
  store,
  { passcode = '', telegramId = '', username = '', env = process.env } = {}
) {
  const cleanCode = String(passcode || '').trim();
  const cleanTg = String(telegramId || '').trim();
  const normClean = normalizeStaffTgId(cleanTg);
  const normUser = normalizeStaffUsername(username || (normClean && !isNumericTelegramId(cleanTg) ? cleanTg : ''));

  const curatorCode = (env.CURATOR_ACCESS_CODE || '111111').trim();
  const adminCode = (env.ADMIN_ACCESS_CODE || '222222').trim();
  const ownerCode = (env.OWNER_ACCESS_CODE || '999999').trim();
  const techCode = (env.TECH_ACCESS_CODE || '777777').trim();

  if (cleanCode) {
    if (safeEqual(cleanCode, ownerCode)) {
      return {
        telegramId: cleanTg || 'owner_staff',
        name: 'Владелец клуба',
        role: 'owner',
        curatorId: 'cur_owner',
      };
    }
    if (safeEqual(cleanCode, techCode)) {
      return {
        telegramId: cleanTg || 'tech_staff',
        name: 'Технический специалист',
        role: 'tech',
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
      if (normClean || normUser) {
        const matchedCurator = (store.curators || []).find((c) =>
          matchesStaffIdentity(c.telegramId, c.username, normClean, normUser)
        );
        if (matchedCurator) {
          return {
            telegramId: cleanTg || matchedCurator.telegramId || 'curator_staff',
            name: matchedCurator.name || 'Куратор клуба',
            role: 'curator',
            curatorId: matchedCurator.id,
          };
        }
        const matchedStaff = (store.staff || []).find(
          (s) =>
            s.role === 'curator' &&
            matchesStaffIdentity(s.telegramId, s.username, normClean, normUser)
        );
        if (matchedStaff) {
          const staffNameKey = normalizeNameKey(matchedStaff.name);
          const linkedCurator = (store.curators || []).find(
            (c) =>
              c.id === matchedStaff.curatorId ||
              matchesStaffIdentity(c.telegramId, c.username, normClean, normUser) ||
              (staffNameKey && !c.telegramId && normalizeNameKey(c.name) === staffNameKey)
          );
          return {
            telegramId: cleanTg || matchedStaff.telegramId,
            name: linkedCurator?.name || matchedStaff.name || 'Куратор клуба',
            role: 'curator',
            curatorId: linkedCurator?.id || matchedStaff.curatorId || `cur_${normClean || normUser}`,
          };
        }
        return {
          telegramId: cleanTg || (normUser ? `@${normUser}` : 'curator_staff'),
          name: 'Куратор клуба',
          role: 'curator',
          curatorId: `cur_${normClean || normUser}`,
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

  if (normClean || normUser) {
    const entry = (store.staff || []).find((s) =>
      matchesStaffIdentity(s.telegramId, s.username, normClean, normUser)
    );
    if (
      entry &&
      (entry.role === 'owner' ||
        entry.role === 'admin' ||
        entry.role === 'curator' ||
        entry.role === 'tech')
    ) {
      let resolvedCuratorId = entry.curatorId;
      if (entry.role === 'curator') {
        const entryNameKey = normalizeNameKey(entry.name);
        const matchedCurator = (store.curators || []).find(
          (c) =>
            matchesStaffIdentity(c.telegramId, c.username, normClean, normUser) ||
            (entry.curatorId && c.id === entry.curatorId) ||
            (entryNameKey && normalizeNameKey(c.name) === entryNameKey)
        );
        if (matchedCurator) {
          resolvedCuratorId = matchedCurator.id;
        }
      }
      return {
        telegramId: isNumericTelegramId(cleanTg) ? cleanTg : entry.telegramId,
        name: entry.name,
        role: entry.role,
        curatorId: resolvedCuratorId,
      };
    }
    const matchedCurator = (store.curators || []).find((c) =>
      matchesStaffIdentity(c.telegramId, c.username, normClean, normUser)
    );
    if (matchedCurator) {
      return {
        telegramId: isNumericTelegramId(cleanTg)
          ? cleanTg
          : matchedCurator.telegramId || cleanTg,
        name: matchedCurator.name || 'Куратор клуба',
        role: 'curator',
        curatorId: matchedCurator.id,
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
  if (actor.role === 'owner' || actor.role === 'admin' || actor.role === 'tech') return true;
  if (actor.role !== 'curator') {
    const err = /** @type {Error & { statusCode?: number }} */ (new Error('Доступ запрещён.'));
    err.statusCode = 403;
    throw err;
  }
  const normMemberTg = normalizeStaffTgId(memberTelegramId);
  const member = (store.members || []).find(
    (m) => normalizeStaffTgId(m.telegramId) === normMemberTg
  );
  if (!member) {
    const err = /** @type {Error & { statusCode?: number }} */ (
      new Error('Участница не закреплена за этим куратором — доступ закрыт.')
    );
    err.statusCode = 403;
    throw err;
  }
  const curatorIds = new Set((store.curators || []).map((c) => c.id));
  const isUnassignedOrOrphan = !hasValidAssignedCurator(member, curatorIds);
  if (!isUnassignedOrOrphan && member.assignedCuratorId !== actor.curatorId) {
    const err = /** @type {Error & { statusCode?: number }} */ (
      new Error('Участница не закреплена за этим куратором — доступ закрыт.')
    );
    err.statusCode = 403;
    throw err;
  }
  return true;
}

/**
 * Назначение/отзыв ролей admin, curator и tech — владелец (owner) или тех. специалист (tech).
 * При назначении роли curator автоматически синхронизирует запись в curators, чтобы curatorId совпадал.
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {{ telegramId: string; name: string; username?: string; role: import('./_adminStore.d.ts').StaffRole; curatorId?: string; curatorChatLink?: string }} payload
 * @param {Date} [now]
 */
export function setStaffRole(store, actor, payload, now = new Date()) {
  assertRole(actor, ['owner', 'tech']);
  const cleanTg = String(payload.telegramId || '').trim();
  const normTg = normalizeStaffTgId(cleanTg);
  const inputAsUser = normalizeStaffUsername(cleanTg);
  const explicitUser = normalizeStaffUsername(payload.username);
  const normUser = explicitUser || inputAsUser;
  const resolvedUsername = normUser ? `@${normUser}` : undefined;
  const canonicalTg = toCanonicalNumericTgId(cleanTg) || cleanTg;

  if (!normTg && !normUser) {
    const err = /** @type {Error & { statusCode?: number }} */ (new Error('Укажите Telegram ID сотрудника.'));
    err.statusCode = 400;
    throw err;
  }

  const nextStaff = [...(store.staff || [])];
  const idx = nextStaff.findIndex((s) =>
    matchesStaffIdentity(s.telegramId, s.username, normTg, normUser)
  );
  const nowIso = now.toISOString();

  if (payload.role === 'member') {
    const filtered = nextStaff.filter(
      (s) => !matchesStaffIdentity(s.telegramId, s.username, normTg, normUser)
    );
    return {
      store: { ...store, staff: filtered },
      entry: null,
    };
  }

  const nextCurators = [...(store.curators || [])];
  let resolvedCuratorId = payload.curatorId?.trim() || undefined;
  const payloadNameKey = normalizeNameKey(payload.name);

  if (payload.role === 'curator') {
    const existingCurIdx = nextCurators.findIndex(
      (c) =>
        matchesStaffIdentity(c.telegramId, c.username, normTg, normUser) ||
        (resolvedCuratorId && c.id === resolvedCuratorId) ||
        (idx >= 0 && nextStaff[idx].curatorId && c.id === nextStaff[idx].curatorId) ||
        (payloadNameKey && !c.telegramId && !c.username && normalizeNameKey(c.name) === payloadNameKey)
    );
    if (existingCurIdx >= 0) {
      const cur = nextCurators[existingCurIdx];
      resolvedCuratorId = cur.id;
      nextCurators[existingCurIdx] = {
        ...cur,
        name: String(payload.name || cur.name || 'Куратор').trim(),
        telegramId: isNumericTelegramId(canonicalTg)
          ? canonicalTg
          : cur.telegramId || canonicalTg,
        username: resolvedUsername || cur.username,
        telegramChatLink: payload.curatorChatLink?.trim() || cur.telegramChatLink,
      };
    } else {
      resolvedCuratorId = resolvedCuratorId || `cur_${normTg || normUser}`;
      nextCurators.push({
        id: resolvedCuratorId,
        name: String(payload.name || 'Куратор').trim(),
        telegramId: canonicalTg,
        username: resolvedUsername,
        telegramChatLink: payload.curatorChatLink?.trim() || 'https://t.me/kkulakova_bot',
        createdAtIso: nowIso,
      });
    }
  }

  const entry = {
    telegramId:
      idx >= 0 && !isNumericTelegramId(canonicalTg) && isNumericTelegramId(nextStaff[idx].telegramId)
        ? nextStaff[idx].telegramId
        : canonicalTg,
    name: String(payload.name || (idx >= 0 ? nextStaff[idx].name : '') || 'Сотрудник').trim(),
    username: resolvedUsername || (idx >= 0 ? nextStaff[idx].username : undefined),
    role: payload.role,
    curatorId: payload.role === 'curator' ? resolvedCuratorId : undefined,
    curatorChatLink:
      payload.curatorChatLink?.trim() || (idx >= 0 ? nextStaff[idx].curatorChatLink : undefined),
    updatedAtIso: nowIso,
  };

  if (idx >= 0) {
    nextStaff[idx] = entry;
  } else {
    nextStaff.push(entry);
  }

  let nextMembers = store.members || [];
  if (payload.role === 'curator' && resolvedCuratorId) {
    const matchedCur = nextCurators.find((c) => c.id === resolvedCuratorId);
    const curatorIds = new Set(nextCurators.map((c) => c.id));
    nextMembers = nextMembers.map((m) => {
      if (hasValidAssignedCurator(m, curatorIds)) return m;
      return {
        ...m,
        assignedCuratorId: resolvedCuratorId,
        assignedCuratorName: matchedCur?.name || entry.name,
        curatorChatLink: m.curatorChatLink || matchedCur?.telegramChatLink,
        updatedAtIso: nowIso,
      };
    });
  }

  return {
    store: { ...store, staff: nextStaff, curators: nextCurators, members: nextMembers },
    entry,
  };
}

/**
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {{ id?: string; name: string; telegramId?: string; username?: string; telegramChatLink?: string }} payload
 * @param {Date} [now]
 */
export function addCurator(store, actor, payload, now = new Date()) {
  assertRole(actor, ['admin', 'owner', 'tech']);
  const name = String(payload.name || '').trim();
  if (!name) {
    const err = /** @type {Error & { statusCode?: number }} */ (new Error('Введите имя куратора.'));
    err.statusCode = 400;
    throw err;
  }
  const hasTgParam = payload.telegramId !== undefined;
  const rawTg = hasTgParam ? String(payload.telegramId || '').trim() : '';
  const normTg = rawTg ? normalizeStaffTgId(rawTg) : '';
  const inputAsUser = rawTg ? normalizeStaffUsername(rawTg) : '';
  const explicitUser = payload.username ? normalizeStaffUsername(payload.username) : '';
  const normUser = explicitUser || inputAsUser;
  const canonicalInputTg = rawTg ? (toCanonicalNumericTgId(rawTg) || rawTg) : '';
  const nowIso = now.toISOString();
  const nameKey = normalizeNameKey(name);

  const existingById = payload.id?.trim()
    ? (store.curators || []).find((c) => c.id === payload.id.trim())
    : undefined;
  const existingByIdentity =
    normTg || normUser
      ? (store.curators || []).find((c) =>
          matchesStaffIdentity(c.telegramId, c.username, normTg, normUser)
        )
      : undefined;
  const existingByName =
    nameKey
      ? (store.curators || []).find(
          (c) => !c.telegramId && !c.username && normalizeNameKey(c.name) === nameKey
        )
      : undefined;
  const existing = existingById || existingByIdentity || existingByName;

  const resolvedTg =
    hasTgParam && canonicalInputTg
      ? isNumericTelegramId(canonicalInputTg)
        ? canonicalInputTg
        : existing?.telegramId && isNumericTelegramId(existing.telegramId)
          ? existing.telegramId
          : canonicalInputTg
      : existing?.telegramId;
  const resolvedUsername =
    (normUser ? `@${normUser}` : undefined) || existing?.username;
  const resolvedNormTg = normalizeStaffTgId(resolvedTg);
  const resolvedNormUser = normalizeStaffUsername(resolvedUsername || resolvedTg);

  const id =
    payload.id?.trim() ||
    existing?.id ||
    (resolvedNormTg ? `cur_${resolvedNormTg}` : resolvedNormUser ? `cur_${resolvedNormUser}` : `cur_${Date.now()}`);
  const entry = {
    id,
    name,
    telegramId: resolvedTg || undefined,
    username: resolvedUsername || undefined,
    telegramChatLink:
      payload.telegramChatLink?.trim() || existing?.telegramChatLink || 'https://t.me/kkulakova_bot',
    telegramChatId:
      payload.telegramChatId !== undefined
        ? String(payload.telegramChatId || '').trim() || undefined
        : existing?.telegramChatId,
    createdAtIso: existing?.createdAtIso || nowIso,
  };
  const nextCurators = [...(store.curators || []).filter((c) => c.id !== id), entry];

  const nextStaff = [...(store.staff || [])];
  if (entry.telegramId || entry.username) {
    const staffIdx = nextStaff.findIndex((s) =>
      matchesStaffIdentity(s.telegramId, s.username, resolvedNormTg, resolvedNormUser) ||
      (s.role === 'curator' && s.curatorId === id)
    );
    const staffEntry = {
      telegramId:
        staffIdx >= 0 && !isNumericTelegramId(entry.telegramId) && isNumericTelegramId(nextStaff[staffIdx].telegramId)
          ? nextStaff[staffIdx].telegramId
          : entry.telegramId || entry.username || id,
      name,
      username: entry.username,
      role: /** @type {const} */ ('curator'),
      curatorId: id,
      curatorChatLink: entry.telegramChatLink,
      updatedAtIso: nowIso,
    };
    if (staffIdx >= 0) {
      if (nextStaff[staffIdx].role === 'curator' || nextStaff[staffIdx].role === 'member') {
        nextStaff[staffIdx] = { ...nextStaff[staffIdx], ...staffEntry };
      }
    } else {
      nextStaff.push(staffEntry);
    }
  }

  const curatorIds = new Set(nextCurators.map((c) => c.id));
  const nextMembers = (store.members || []).map((m) => {
    if (hasValidAssignedCurator(m, curatorIds)) return m;
    return {
      ...m,
      assignedCuratorId: id,
      assignedCuratorName: entry.name,
      curatorChatLink: m.curatorChatLink || entry.telegramChatLink,
      updatedAtIso: nowIso,
    };
  });

  return {
    store: { ...store, curators: nextCurators, staff: nextStaff, members: nextMembers },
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
  assertRole(actor, ['admin', 'owner', 'tech']);
  const curator = (store.curators || []).find((c) => c.id === payload.curatorId);
  if (!curator) {
    const err = /** @type {Error & { statusCode?: number }} */ (new Error('Куратор не найден.'));
    err.statusCode = 404;
    throw err;
  }

  const nextMembers = [...(store.members || [])];
  const normMemberTg = normalizeStaffTgId(payload.memberTelegramId);
  const idx = nextMembers.findIndex((m) => normalizeStaffTgId(m.telegramId) === normMemberTg);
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
  const normTg = normalizeStaffTgId(tgId);
  if (!tgId || !normTg) return { store, member: null };

  const nextMembers = [...(store.members || [])];
  const idx = nextMembers.findIndex((m) => normalizeStaffTgId(m.telegramId) === normTg);
  const defaultCurator = (store.curators || [])[0];
  const existing = idx >= 0 ? nextMembers[idx] : null;
  const chatSettings = resolveChatSettings(store);
  const autoSlot =
    !existing?.curatorChatLink && !payload.curatorChatLink && chatSettings.autoDistributeEnabled
      ? pickLeastLoadedChat(store, nextMembers)
      : null;

  const member = {
    telegramId: existing?.telegramId || tgId,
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
    calculatedLevel: payload.calculatedLevel ?? existing?.calculatedLevel,
    selectedLevel: payload.selectedLevel ?? existing?.selectedLevel,
    overrideLevel: payload.overrideLevel ?? existing?.overrideLevel,
    priorityOrder: payload.priorityOrder ?? existing?.priorityOrder,
    levelOverrides: payload.levelOverrides ?? existing?.levelOverrides,
    diagnosticUpdatedAtIso: payload.diagnosticUpdatedAtIso ?? existing?.diagnosticUpdatedAtIso,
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
  assertRole(actor, ['curator', 'admin', 'owner', 'tech']);
  const q = String(searchQuery || '').trim().toLowerCase();
  const curatorIds = new Set((store.curators || []).map((c) => c.id));
  return (store.members || []).filter((m) => {
    if (actor.role === 'curator') {
      const isUnassignedOrOrphan = !hasValidAssignedCurator(m, curatorIds);
      if (!isUnassignedOrOrphan && m.assignedCuratorId !== actor.curatorId) {
        return false;
      }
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
  assertRole(actor, ['admin', 'owner', 'tech']);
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
        : payload.accessType === 'choreography'
          ? 'choreography'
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
 * Удаление урока или черновика из каталога.
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {string} lessonId
 */
export function deleteLesson(store, actor, lessonId) {
  assertRole(actor, ['admin', 'owner', 'tech']);
  const cleanId = String(lessonId || '').trim();
  if (!cleanId) {
    const err = /** @type {Error & { statusCode?: number }} */ (new Error('Не указан ID урока.'));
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
    memberToCurator.set(normalizeStaffTgId(m.telegramId), m.assignedCuratorId || 'unassigned');
  }

  return (store.curators || []).map((cur) => {
    const assigned = membersByCurator.get(cur.id) || [];
    const curSubs = submissions.filter(
      (s) => memberToCurator.get(normalizeStaffTgId(s.memberTelegramId)) === cur.id
    );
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
      telegramId: cur.telegramId || '',
      username: cur.username || '',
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
  assertRole(actor, ['admin', 'owner', 'tech']);
  const current = resolveChatSettings(store);
  const nextSettings = {
    clubChannelLink:
      typeof payload.clubChannelLink === 'string' && payload.clubChannelLink.trim()
        ? payload.clubChannelLink.trim()
        : current.clubChannelLink,
    clubChannelChatId:
      typeof payload.clubChannelChatId === 'string'
        ? payload.clubChannelChatId.trim()
        : current.clubChannelChatId,
    autoManageChannelAccess:
      typeof payload.autoManageChannelAccess === 'boolean'
        ? payload.autoManageChannelAccess
        : current.autoManageChannelAccess,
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
  assertRole(actor, ['admin', 'owner', 'tech']);
  const tgId = String(payload.memberTelegramId || '').trim();
  const normTg = normalizeStaffTgId(tgId);
  if (!tgId || !normTg) {
    const err = /** @type {Error & { statusCode?: number }} */ (new Error('Не указан telegramId участницы.'));
    err.statusCode = 400;
    throw err;
  }
  const nextMembers = [...(store.members || [])];
  const idx = nextMembers.findIndex((m) => normalizeStaffTgId(m.telegramId) === normTg);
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
  assertRole(actor, ['admin', 'owner', 'tech']);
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

/**
 * Системные настройки приложения (включая временный тестовый доступ для участниц).
 *
 * @param {import('./_adminStore.d.ts').AdminStoreData} store
 * @param {import('./_adminStore.d.ts').StaffActor} actor
 * @param {Partial<import('./_adminStore.d.ts').AppSettings>} payload
 */
export function updateAppSettings(store, actor, payload = {}) {
  assertRole(actor, ['owner', 'tech']);
  const current = {
    studentTestAccessEnabled: Boolean(store?.appSettings?.studentTestAccessEnabled),
  };
  const nextSettings = {
    studentTestAccessEnabled:
      typeof payload.studentTestAccessEnabled === 'boolean'
        ? payload.studentTestAccessEnabled
        : current.studentTestAccessEnabled,
  };
  return {
    store: { ...store, appSettings: nextSettings },
    appSettings: nextSettings,
  };
}

async function normalizeLoadedAdminStore(parsed) {
  const { cleaned, removed } = stripUntouchedMockLessons(parsed?.lessons);
  let migratedChannel = false;
  const rawChannel = String(parsed?.chatSettings?.clubChannelLink || '').trim();
  if (rawChannel === LEGACY_CLUB_CHANNEL_URL) {
    migratedChannel = true;
  }
  const normalizedMembers = Array.isArray(parsed?.members)
    ? parsed.members.map((m) => {
        if (m && m.clubChannelLink === LEGACY_CLUB_CHANNEL_URL) {
          migratedChannel = true;
          return { ...m, clubChannelLink: DEFAULT_CLUB_CHANNEL_URL };
        }
        return m;
      })
    : [];
  const store = {
    staff: Array.isArray(parsed?.staff) ? parsed.staff : [],
    curators: Array.isArray(parsed?.curators) ? parsed.curators : [],
    members: normalizedMembers,
    lessons: cleaned,
    chatSettings: resolveChatSettings(parsed),
    appSettings: {
      studentTestAccessEnabled: Boolean(parsed?.appSettings?.studentTestAccessEnabled),
    },
  };
  if (removed || migratedChannel) {
    await saveAdminStore(store).catch(() => {});
  }
  return store;
}

export async function loadAdminStore() {
  if (hasPostgresConfig()) {
    const parsed = await loadPgJson('admin');
    if (!parsed) return createEmptyAdminStore();
    return normalizeLoadedAdminStore(parsed);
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
          return await normalizeLoadedAdminStore(parsed);
        } catch {
          return createEmptyAdminStore();
        }
      }
    }
  }

  try {
    const raw = await fs.readFile(resolveDataFilePath(ADMIN_FILENAME), 'utf8');
    const parsed = JSON.parse(raw);
    return await normalizeLoadedAdminStore(parsed);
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
