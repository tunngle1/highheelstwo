import {
  CLUB_GOALS,
  CLUB_WISHES,
  KRISTINA_LESSONS,
  normalizeDirectionId,
  SKILL_MAP,
  SKILLS,
} from '../data/lessons.ts';
import type {
  CuratorRouteOverride,
  DifficultyLevel,
  DirectionId,
  ExpertSkillScores,
  Lesson,
  PersonalRoute,
  RouteWeekPlan,
  SkillId,
} from '../types/club.ts';

/**
 * Модульная модель месячного маршрута (ТЗ ред. 4):
 * - Рабочая формула приоритета РМ: P = W * (1 + (10 - S) / 10) + B, B = 0.5 (не суммируется)
 * - 6 уникальных дисциплин на месяц: первые 3 недели по 2 урока в понедельник, 4-я неделя — контроль (Точка Б)
 * - Сложность урока определяется индивидуально по самооценке/оценке каждого навыка и скрыта от участницы
 */
export interface RouteEngineConfig {
  version: string;
  levelThresholds: {
    level1Max: number;
    level2Max: number;
  };
  wishBonusValue: number;
}

export const DEFAULT_ROUTE_ENGINE_CONFIG: RouteEngineConfig = {
  version: 'hhc-monthly-v4',
  levelThresholds: {
    level1Max: 3,
    level2Max: 6,
  },
  wishBonusValue: 0.5,
};

const MONTHLY_CALENDAR: Record<
  number,
  { date: string; checkpoint?: string }
> = {
  1: { date: 'Пн 11.01' },
  2: { date: 'Пн 18.01' },
  3: { date: 'Пн 25.01' },
  4: { date: '01.02 — 05.02', checkpoint: 'Смотрим твой прогресс · Точка Б' },
};

export function scoreToDifficultyLevel(
  score: number,
  config: RouteEngineConfig = DEFAULT_ROUTE_ENGINE_CONFIG
): DifficultyLevel {
  if (score <= config.levelThresholds.level1Max) return 1;
  if (score <= config.levelThresholds.level2Max) return 2;
  return 3;
}

export function clampLevel(level: number): DifficultyLevel {
  if (level <= 1) return 1;
  if (level >= 3) return 3;
  return 2;
}

export const SKILL_SLOT_PREFIX: Record<SkillId, string> = {
  technique: 'tech',
  musicality: 'mus',
  plasticity: 'plas',
  strength: 'str',
  expression: 'exp',
  improvisation: 'imp',
};

const PREFIX_TO_SKILL_ID: Record<string, SkillId> = {
  tech: 'technique',
  mus: 'musicality',
  plas: 'plasticity',
  str: 'strength',
  exp: 'expression',
  imp: 'improvisation',
};

export function parseLessonSlotId(
  id: string
): { skillId: SkillId; level: DifficultyLevel } | null {
  const m = /^(tech|mus|plas|str|exp|imp)-([123])$/.exec(String(id || '').trim());
  if (!m) return null;
  const skillId = PREFIX_TO_SKILL_ID[m[1]];
  if (!skillId) return null;
  return { skillId, level: Number(m[2]) as DifficultyLevel };
}

export function resolveCatalogLesson(
  lessonId: string,
  catalogLessons?: Lesson[]
): Lesson | null {
  if (!lessonId || !Array.isArray(catalogLessons) || catalogLessons.length === 0) {
    return null;
  }
  const exact = catalogLessons.find((l) => l.id === lessonId);
  if (exact) return exact;
  const slot = parseLessonSlotId(lessonId);
  if (!slot) return null;
  const match = catalogLessons.find(
    (l) => l.skillId === slot.skillId && l.level === slot.level && l.issueCode !== 'BONUS'
  );
  return match ?? null;
}

export function findLessonBySkillAndLevel(skillId: SkillId, level: DifficultyLevel): string {
  return `${SKILL_SLOT_PREFIX[skillId]}-${level}`;
}

/**
 * Сильные стороны по самооценке (верхние N навыков по баллу S)
 */
export function getStrongestSkills(scores: Record<SkillId, number>, count = 2): SkillId[] {
  const ranked = [...SKILLS].sort((a, b) => {
    const scoreA = scores[a.id] ?? 0;
    const scoreB = scores[b.id] ?? 0;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return SKILLS.indexOf(a) - SKILLS.indexOf(b);
  });
  return ranked.slice(0, count).map((s) => s.id);
}

/**
 * Расчёт приоритетов по формуле P = W × (1 + (10 − S) / 10) + B
 * Бонус B = 0.5 начисляется один раз при наличии хотя бы одного выбранного пожелания по навыку.
 */
export function calculatePriorityScores(params: {
  primaryGoalIdOrLabel?: string;
  scores: Record<SkillId, number>;
  selectedWishes?: string[];
  customWeights?: Partial<Record<SkillId, number>>;
  wishBonus?: number;
}): { orderedSkills: SkillId[]; scoresBySkill: Record<SkillId, number> } {
  const {
    primaryGoalIdOrLabel,
    scores,
    selectedWishes = [],
    customWeights,
    wishBonus = DEFAULT_ROUTE_ENGINE_CONFIG.wishBonusValue,
  } = params;

  const matchedGoal =
    CLUB_GOALS.find(
      (g) =>
        g.isRoutable &&
        (g.id === primaryGoalIdOrLabel ||
          g.label.toLowerCase() === (primaryGoalIdOrLabel ?? '').trim().toLowerCase())
    ) ?? CLUB_GOALS[0];

  const wishSet = new Set(selectedWishes.map((w) => w.trim().toLowerCase()));
  const scoresBySkill = {} as Record<SkillId, number>;

  const rows = SKILLS.map((skill, idx) => {
    const W = customWeights?.[skill.id] ?? matchedGoal.skillWeights[skill.id] ?? 1;
    const S = Math.max(0, Math.min(10, scores[skill.id] ?? 0));
    const hasWishLink = CLUB_WISHES.some(
      (w) =>
        (wishSet.has(w.id.toLowerCase()) || wishSet.has(w.label.toLowerCase())) &&
        w.skillIds.includes(skill.id)
    );
    const B = hasWishLink ? wishBonus : 0;
    const P = Number((W * (1 + (10 - S) / 10) + B).toFixed(4));
    scoresBySkill[skill.id] = P;
    return { skillId: skill.id, P, S, idx };
  });

  rows.sort((a, b) => {
    if (b.P !== a.P) return b.P - a.P;
    if (a.S !== b.S) return a.S - b.S;
    return a.idx - b.idx;
  });

  return {
    orderedSkills: rows.map((r) => r.skillId),
    scoresBySkill,
  };
}

/**
 * Обратно совместимая обёртка для сортировки 6 навыков по направлению/цели
 */
export function calculateSkillPriorities(
  directionId: DirectionId | string,
  scores: Record<SkillId, number>,
  _selectedLevel?: DifficultyLevel,
  config: RouteEngineConfig = DEFAULT_ROUTE_ENGINE_CONFIG,
  primaryGoalIdOrLabel?: string,
  selectedWishes?: string[]
): SkillId[] {
  const normalizedDir = normalizeDirectionId(directionId);
  const fallbackGoal =
    CLUB_GOALS.find((g) => g.isRoutable && g.recommendedDirections.includes(normalizedDir)) ??
    CLUB_GOALS[0];

  const { orderedSkills } = calculatePriorityScores({
    primaryGoalIdOrLabel: primaryGoalIdOrLabel ?? fallbackGoal.id,
    scores,
    selectedWishes,
    wishBonus: config.wishBonusValue,
  });
  return orderedSkills;
}

function buildWeeklyMission(
  weekNumber: number,
  focusSkill: SkillId,
  secondarySkill: SkillId,
  isCheckpointWeek: boolean
): string {
  const focusName = SKILL_MAP[focusSkill].name.toLowerCase();
  const secondaryName = SKILL_MAP[secondarySkill].name.toLowerCase();

  if (isCheckpointWeek || weekNumber === 4) {
    return `Смотрим твой прогресс: запиши контрольное видео до пятницы, чтобы сравнить Точку Б со стартовой Точкой А.`;
  }
  if (weekNumber === 1) {
    return `Открываются 2 первых урока в понедельник: фокус на «${SKILL_MAP[focusSkill].name}» и «${SKILL_MAP[secondarySkill].name}».`;
  }
  if (weekNumber === 2) {
    return `В понедельник открываются следующие 2 дисциплины месяца: ${focusName} и ${secondaryName}.`;
  }
  return `Завершаем все 6 дисциплин месяца: ${focusName} и ${secondaryName} перед контрольной неделей.`;
}

/**
 * Источник балла S для расчёта маршрута (ROUTE-01, 03, 07–11):
 * - До проверки Точки А используется самооценка initialScores.
 * - После проверки Точки А используются экспертные оценки куратора.
 * - Неоценённый навык (null / undefined) НИКОГДА не подменяется 0 — используется initialScores[skillId].
 */
export function resolveEffectiveSkillScores(
  initialScores: Record<SkillId, number>,
  expertScores?: ExpertSkillScores | null
): { scores: Record<SkillId, number>; source: 'self_assessment' | 'expert_point_a' } {
  const hasAnyExpertScore = Boolean(
    expertScores &&
      SKILLS.some((s) => {
        const val = expertScores[s.id];
        return typeof val === 'number' && Number.isFinite(val);
      })
  );

  if (!hasAnyExpertScore || !expertScores) {
    return {
      scores: { ...initialScores },
      source: 'self_assessment',
    };
  }

  const effective = {} as Record<SkillId, number>;
  SKILLS.forEach((s) => {
    const rawExpert = expertScores[s.id];
    if (typeof rawExpert === 'number' && Number.isFinite(rawExpert)) {
      effective[s.id] = Math.max(1, Math.min(10, Math.round(rawExpert)));
    } else {
      effective[s.id] = initialScores[s.id];
    }
  });

  return {
    scores: effective,
    source: 'expert_point_a',
  };
}

export function generatePersonalRoute(params: {
  directionId: DirectionId | string;
  primaryGoalId?: string;
  primaryGoal?: string;
  selectedWishes?: string[];
  scores: Record<SkillId, number>;
  selectedLevel?: DifficultyLevel;
  cycleNumber?: number;
  startedAt?: string;
  currentWeek?: number;
  isPreliminary?: boolean;
  expertDiagnosticScores?: ExpertSkillScores | null;
  curatorDiagnosticScores?: Record<SkillId, number>;
  pointBScores?: Record<SkillId, number>;
  curatorOverride?: CuratorRouteOverride;
  adjustedOnInitialReview?: boolean;
  adjustmentReasons?: string[];
  config?: RouteEngineConfig;
}): PersonalRoute {
  const {
    directionId,
    primaryGoalId,
    primaryGoal,
    selectedWishes = [],
    scores,
    selectedLevel,
    cycleNumber = 1,
    startedAt = '11 января 2027',
    currentWeek = 1,
    isPreliminary,
    expertDiagnosticScores,
    curatorDiagnosticScores,
    pointBScores,
    curatorOverride,
    adjustedOnInitialReview,
    adjustmentReasons,
    config = DEFAULT_ROUTE_ENGINE_CONFIG,
  } = params;

  const { scores: effectiveScores, source: scoreSource } = resolveEffectiveSkillScores(
    scores,
    expertDiagnosticScores ?? curatorDiagnosticScores ?? curatorOverride?.diagnosticScores
  );

  const normalizedDir = normalizeDirectionId(directionId);
  const avgRaw =
    SKILLS.reduce((acc, s) => acc + (effectiveScores[s.id] ?? 0), 0) / SKILLS.length;
  const derivedBaseLevel: DifficultyLevel =
    selectedLevel ?? (avgRaw < 4 ? 1 : avgRaw < 8 ? 2 : 3);

  const defaultGoal =
    CLUB_GOALS.find((g) => g.isRoutable && g.recommendedDirections.includes(normalizedDir)) ??
    CLUB_GOALS[0];

  const { orderedSkills: computedPriorities, scoresBySkill } = calculatePriorityScores({
    primaryGoalIdOrLabel: primaryGoalId ?? primaryGoal ?? defaultGoal.id,
    scores: effectiveScores,
    selectedWishes,
    wishBonus: config.wishBonusValue,
  });

  const prioritySkills =
    curatorOverride && curatorOverride.priorityOrder.length === 6
      ? curatorOverride.priorityOrder
      : computedPriorities;

  const strongestSkills = getStrongestSkills(effectiveScores, 2);

  // Сложность каждого навыка считается отдельно по баллу самооценки/оценки (ROUTE-03, LIB-06)
  const recommendedLevels = {} as Record<SkillId, DifficultyLevel>;
  const gapCompensatedSkills: SkillId[] = [];

  SKILLS.forEach((skill) => {
    const score = effectiveScores[skill.id] ?? 0;
    const autoLevel = scoreToDifficultyLevel(score, config);
    if (score <= config.levelThresholds.level1Max) {
      gapCompensatedSkills.push(skill.id);
    }
    const overridden = curatorOverride?.levelOverrides?.[skill.id];
    recommendedLevels[skill.id] = overridden ?? autoLevel;
  });

  // Месячный маршрут: 6 уникальных дисциплин за 3 недели (по 2 в ПН), 4-я неделя — контроль (Точка Б)
  const weekPairs: [number, number][] = [
    [0, 1], // Неделя 1: 2 наивысших приоритета
    [2, 3], // Неделя 2: следующие 2 навыка
    [4, 5], // Неделя 3: оставшиеся 2 навыка
    [0, 1], // Неделя 4: контрольное задание (0 уроков)
  ];

  const clampedCurrentWeek = Math.min(4, Math.max(1, currentWeek));

  const weeks: RouteWeekPlan[] = weekPairs.map(([idxA, idxB], idx) => {
    const weekNumber = idx + 1;
    const isCheckpointWeek = weekNumber === 4;
    const cal = MONTHLY_CALENDAR[weekNumber];
    const focusSkillId = prioritySkills[idxA];
    const secondarySkillId = prioritySkills[idxB];

    const focusLevel = clampLevel(recommendedLevels[focusSkillId]);
    const secondaryLevel = clampLevel(recommendedLevels[secondarySkillId]);

    const primaryLessonId = findLessonBySkillAndLevel(focusSkillId, focusLevel);
    const secondaryLessonId = findLessonBySkillAndLevel(secondarySkillId, secondaryLevel);

    const assignedLessonIds = isCheckpointWeek ? [] : [primaryLessonId, secondaryLessonId];

    const criteria = isCheckpointWeek
      ? [
          `Снять контрольное видеозадание до пятницы (${cal.date})`,
          'Показать прогресс по ключевым дисциплинам месяца',
          'Получить разбор куратора и сравнение Точки А → Точки Б',
        ]
      : [
          'Посмотреть оба урока недели в удобном порядке',
          'Закрепить материал до контрольной недели',
        ];

    return {
      weekNumber,
      blockNumber: 1,
      isCheckpointWeek,
      unlockDateLabel: cal.date,
      checkpointTitle: cal.checkpoint,
      phase: weekNumber === 1 ? 'Фундамент' : weekNumber <= 3 ? 'Развитие и связки' : 'Сцена и реализация',
      focusSkillId,
      secondarySkillId,
      assignedLessonIds,
      weeklyMission: buildWeeklyMission(weekNumber, focusSkillId, secondarySkillId, isCheckpointWeek),
      criteria,
      adjustedByCurator: Boolean(curatorOverride && weekNumber >= clampedCurrentWeek),
    };
  });

  const preliminaryFlag = isPreliminary ?? !curatorOverride;

  const normalizedExpertScores: ExpertSkillScores | undefined = expertDiagnosticScores
    ? { ...expertDiagnosticScores }
    : undefined;

  return {
    cycleNumber,
    startedAt,
    targetEndDate: '05 февраля 2027',
    currentWeek: clampedCurrentWeek,
    baseLevel: derivedBaseLevel,
    isPreliminary: preliminaryFlag,
    methodologyStatus: preliminaryFlag ? 'preliminary_demo' : 'curator_confirmed',
    scoreSource,
    expertDiagnosticScores: normalizedExpertScores,
    curatorDiagnosticScores:
      curatorDiagnosticScores ??
      curatorOverride?.diagnosticScores ??
      (scoreSource === 'expert_point_a' ? effectiveScores : undefined),
    pointBScores: pointBScores ?? curatorOverride?.pointBScores,
    adjustedOnInitialReview,
    adjustmentReasons,
    gapCompensatedSkills,
    strongestSkills,
    priorityScores: scoresBySkill,
    prioritySkills,
    recommendedLevels,
    weeks,
    curatorOverride,
    algorithmVersion: config.version,
  };
}

/** Базовые уроки Level 1, доступные участнице сразу в ожидании видео-диагностики */
export function getBaseStarterLessons() {
  return KRISTINA_LESSONS.filter((lesson) => lesson.level === 1);
}

export function getAssignedLessonWeekMap(route: PersonalRoute | null): Record<string, number[]> {
  if (!route) return {};
  const map: Record<string, number[]> = {};
  route.weeks.forEach((week) => {
    week.assignedLessonIds.forEach((lessonId) => {
      if (!map[lessonId]) map[lessonId] = [];
      map[lessonId].push(week.weekNumber);
    });
  });
  return map;
}
