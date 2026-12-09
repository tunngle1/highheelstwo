import {
  DIRECTIONS,
  KRISTINA_LESSONS,
  normalizeDirectionId,
  SKILL_MAP,
  SKILLS,
} from '../data/lessons.ts';
import type {
  CuratorRouteOverride,
  DifficultyLevel,
  DirectionId,
  PersonalRoute,
  RouteWeekPlan,
  SkillId,
} from '../types/club.ts';

/**
 * Предварительная модульная модель построения маршрута по схеме «3 учебные недели + 1 контрольная».
 * Финальная методологическая формула расчёта утверждается отдельно и может быть заменена без переделки интерфейса.
 */
export interface RouteEngineConfig {
  version: string;
  levelThresholds: {
    level1Max: number;
    level2Max: number;
  };
  directionBonusWeight: number;
  severeGapScoreMax: number;
  progressionStepAtWeek: {
    phase2Start: number;
    phase3Start: number;
  };
}

export const DEFAULT_ROUTE_ENGINE_CONFIG: RouteEngineConfig = {
  version: 'hhc-preliminary-3plus1',
  levelThresholds: {
    level1Max: 3,
    level2Max: 6,
  },
  directionBonusWeight: 1.35,
  severeGapScoreMax: 3,
  progressionStepAtWeek: {
    phase2Start: 5,
    phase3Start: 9,
  },
};

const COHORT_1_CALENDAR: Record<
  number,
  { block: 1 | 2 | 3; date: string; checkpoint?: string }
> = {
  1: { block: 1, date: 'Пн 21.12' },
  2: { block: 1, date: 'Пн 28.12' },
  3: { block: 1, date: 'Пн 04.01' },
  4: { block: 1, date: '11.01 — 15.01', checkpoint: 'Контрольное задание · Блок 1 (Фундамент)' },
  5: { block: 2, date: 'Пн 18.01' },
  6: { block: 2, date: 'Пн 25.01' },
  7: { block: 2, date: 'Пн 01.02' },
  8: { block: 2, date: '08.02 — 12.02', checkpoint: 'Контрольное задание · Блок 2 (Развитие)' },
  9: { block: 3, date: 'Пн 15.02' },
  10: { block: 3, date: 'Пн 22.02' },
  11: { block: 3, date: 'Пн 01.03' },
  12: { block: 3, date: '08.03 — 12.03', checkpoint: 'Финальная диагностика · Точка Б' },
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

export function findLessonBySkillAndLevel(skillId: SkillId, level: DifficultyLevel): string {
  const match = KRISTINA_LESSONS.find((l) => l.skillId === skillId && l.level === level);
  if (match) return match.id;
  const fallback = KRISTINA_LESSONS.find((l) => l.skillId === skillId);
  return fallback ? fallback.id : KRISTINA_LESSONS[0].id;
}

export function calculateSkillPriorities(
  directionId: DirectionId | string,
  scores: Record<SkillId, number>,
  selectedLevel?: DifficultyLevel,
  config: RouteEngineConfig = DEFAULT_ROUTE_ENGINE_CONFIG
): SkillId[] {
  const normalizedDir = normalizeDirectionId(directionId);
  const direction = DIRECTIONS.find((d) => d.id === normalizedDir) ?? DIRECTIONS[0];
  const targetBaseline = selectedLevel === 3 ? 9 : selectedLevel === 2 ? 7.5 : 6;

  const weighted = SKILLS.map((skill) => {
    const current = Math.max(0, Math.min(10, scores[skill.id] ?? 3));
    const target = Math.max(direction.targetProfile[skill.id] ?? 8, targetBaseline);
    const rawGap = Math.max(0, target - current);
    const isDirectionCore = direction.primarySkills.includes(skill.id);

    const gapBoost =
      selectedLevel === 3 && current <= config.severeGapScoreMax
        ? 4.0
        : selectedLevel === 2 && current <= config.severeGapScoreMax
        ? 2.2
        : 0;

    const priorityScore =
      rawGap * (isDirectionCore ? config.directionBonusWeight : 1) +
      (10 - current) * 0.25 +
      gapBoost;

    return { skillId: skill.id, priorityScore };
  });

  weighted.sort((a, b) => b.priorityScore - a.priorityScore);
  return weighted.map((item) => item.skillId);
}

function resolveSkillStartingLevel(
  skillScore: number,
  selectedLevel: DifficultyLevel,
  config: RouteEngineConfig
): { level: DifficultyLevel; isGapCompensated: boolean } {
  const scoreBased = scoreToDifficultyLevel(skillScore, config);

  if (selectedLevel === 1) {
    return {
      level: scoreBased >= 3 ? 2 : 1,
      isGapCompensated: false,
    };
  }

  if (selectedLevel === 2) {
    if (skillScore <= config.severeGapScoreMax) {
      return { level: 1, isGapCompensated: true };
    }
    return { level: 2, isGapCompensated: false };
  }

  if (skillScore <= config.severeGapScoreMax) {
    return { level: 1, isGapCompensated: true };
  }
  if (skillScore <= 5) {
    return { level: 2, isGapCompensated: true };
  }
  return { level: 3, isGapCompensated: false };
}

function getPhaseForWeek(weekNumber: number): RouteWeekPlan['phase'] {
  if (weekNumber <= 4) return 'Фундамент';
  if (weekNumber <= 8) return 'Развитие и связки';
  return 'Сцена и реализация';
}

function buildWeeklyMission(
  weekNumber: number,
  focusSkill: SkillId,
  secondarySkill: SkillId,
  phase: RouteWeekPlan['phase'],
  baseLevel: DifficultyLevel,
  isFocusGap: boolean,
  isCheckpointWeek: boolean
): string {
  const focusName = SKILL_MAP[focusSkill].name.toLowerCase();
  const secondaryName = SKILL_MAP[secondarySkill].name.toLowerCase();

  if (weekNumber === 12) {
    return `Финальная диагностика по дисциплинам (Точка Б): сними контрольное видео для сравнения с Точкой А и итоговой оценки куратора.`;
  }
  if (isCheckpointWeek) {
    return `Контрольная неделя без новых уроков: запиши специальное видеозадание по навыкам блока (${focusName} и ${secondaryName}) до пятницы.`;
  }
  if (weekNumber === 1) {
    if (isFocusGap && baseLevel >= 2) {
      return `Открываются 2 урока в понедельник: закрываем базовый пробел в навыке «${SKILL_MAP[focusSkill].name}» и готовим видео Точки А.`;
    }
    return `Старт цикла (понедельник, 2 урока): фокус на «${SKILL_MAP[focusSkill].name}» и фиксация Точки А по дисциплинам.`;
  }
  if (phase === 'Фундамент') {
    return `В понедельник открываются 2 урока: укрепляем ${focusName} и подключаем ${secondaryName}.`;
  }
  if (phase === 'Развитие и связки') {
    return `Учебная неделя блока 2 (2 урока в ПН): связываем ${focusName} и ${secondaryName} под трек.`;
  }
  return `Сценическая сборка (2 урока в ПН): готовим финальную подачу в навыках «${SKILL_MAP[focusSkill].name}» и «${SKILL_MAP[secondarySkill].name}».`;
}

export function generatePersonalRoute(params: {
  directionId: DirectionId | string;
  scores: Record<SkillId, number>;
  selectedLevel?: DifficultyLevel;
  cycleNumber?: number;
  startedAt?: string;
  currentWeek?: number;
  isPreliminary?: boolean;
  curatorDiagnosticScores?: Record<SkillId, number>;
  pointBScores?: Record<SkillId, number>;
  curatorOverride?: CuratorRouteOverride;
  config?: RouteEngineConfig;
}): PersonalRoute {
  const {
    directionId,
    scores,
    selectedLevel,
    cycleNumber = 1,
    startedAt = '20 декабря 2026',
    currentWeek = 2,
    isPreliminary,
    curatorDiagnosticScores,
    pointBScores,
    curatorOverride,
    config = DEFAULT_ROUTE_ENGINE_CONFIG,
  } = params;

  const normalizedDir = normalizeDirectionId(directionId);
  const avgRaw =
    SKILLS.reduce((acc, s) => acc + (scores[s.id] ?? 0), 0) / SKILLS.length;
  const derivedBaseLevel: DifficultyLevel =
    selectedLevel ?? (avgRaw < 4 ? 1 : avgRaw < 8 ? 2 : 3);

  const computedPriorities = calculateSkillPriorities(
    normalizedDir,
    scores,
    derivedBaseLevel,
    config
  );
  const prioritySkills =
    curatorOverride && curatorOverride.priorityOrder.length === 6
      ? curatorOverride.priorityOrder
      : computedPriorities;

  const recommendedLevels = {} as Record<SkillId, DifficultyLevel>;
  const gapCompensatedSkills: SkillId[] = [];

  SKILLS.forEach((skill) => {
    const { level: autoLevel, isGapCompensated } = resolveSkillStartingLevel(
      scores[skill.id] ?? 3,
      derivedBaseLevel,
      config
    );
    if (isGapCompensated) {
      gapCompensatedSkills.push(skill.id);
    }
    const overridden = curatorOverride?.levelOverrides?.[skill.id];
    recommendedLevels[skill.id] = overridden ?? autoLevel;
  });

  // Схема 3+1: первые 3 недели каждого блока — по 2 урока в ПН (6 за месяц), 4-я неделя — контрольное задание (0 уроков)
  const weekFocusSequence: [number, number][] = [
    [0, 1], // W1 (Block 1 Study 1: 2 урока)
    [1, 2], // W2 (Block 1 Study 2: 2 урока)
    [2, 0], // W3 (Block 1 Study 3: 2 урока)
    [0, 2], // W4 (Block 1 Checkpoint: 0 уроков)
    [1, 3], // W5 (Block 2 Study 1: 2 урока)
    [3, 4], // W6 (Block 2 Study 2: 2 урока)
    [4, 1], // W7 (Block 2 Study 3: 2 урока)
    [1, 4], // W8 (Block 2 Checkpoint: 0 уроков)
    [0, 5], // W9 (Block 3 Study 1: 2 урока)
    [5, 2], // W10 (Block 3 Study 2: 2 урока)
    [2, 4], // W11 (Block 3 Study 3: 2 урока)
    [0, 4], // W12 (Block 3 Final Point B: 0 уроков)
  ];

  const weeks: RouteWeekPlan[] = weekFocusSequence.map(([primaryIdx, secondaryIdx], idx) => {
    const weekNumber = idx + 1;
    const isCheckpointWeek = weekNumber % 4 === 0;
    const cal = COHORT_1_CALENDAR[weekNumber];
    const phase = getPhaseForWeek(weekNumber);
    const focusSkillId = prioritySkills[primaryIdx % 6];
    let secondarySkillId = prioritySkills[secondaryIdx % 6];
    if (secondarySkillId === focusSkillId) {
      secondarySkillId = prioritySkills[(primaryIdx + 1) % 6];
    }

    const baseFocusLevel = recommendedLevels[focusSkillId];
    const baseSecondaryLevel = recommendedLevels[secondarySkillId];

    const levelBoost =
      weekNumber >= config.progressionStepAtWeek.phase3Start
        ? 1
        : weekNumber >= config.progressionStepAtWeek.phase2Start &&
          (baseFocusLevel === 1 || derivedBaseLevel === 3)
        ? 1
        : 0;

    const focusLevel = clampLevel(baseFocusLevel + levelBoost);
    const secondaryLevel = clampLevel(
      baseSecondaryLevel + (weekNumber >= config.progressionStepAtWeek.phase3Start ? 1 : 0)
    );

    const primaryLessonId = findLessonBySkillAndLevel(focusSkillId, focusLevel);
    let secondaryLessonId = findLessonBySkillAndLevel(secondarySkillId, secondaryLevel);
    if (secondaryLessonId === primaryLessonId) {
      const alt = KRISTINA_LESSONS.find((l) => l.id !== primaryLessonId);
      if (alt) secondaryLessonId = alt.id;
    }

    const assignedLessonIds = isCheckpointWeek ? [] : [primaryLessonId, secondaryLessonId];
    const primaryLesson = KRISTINA_LESSONS.find((l) => l.id === primaryLessonId);

    const criteria = isCheckpointWeek
      ? [
          `Снять контрольное видеозадание до пятницы (${cal.date})`,
          'Сохранить баланс, чистоту линий и музыкальность блока',
          'Получить разбор куратора и оценку прогресса (Точка А → Точка Б)',
        ]
      : primaryLesson
      ? [
          ...primaryLesson.criteria.slice(0, 2),
          'Досмотреть оба урока недели и при необходимости отправить практику',
        ]
      : ['Изучить 2 урока понедельника', 'Закрепить материал к контрольной неделе'];

    return {
      weekNumber,
      blockNumber: cal.block,
      isCheckpointWeek,
      unlockDateLabel: cal.date,
      checkpointTitle: cal.checkpoint,
      phase,
      focusSkillId,
      secondarySkillId,
      assignedLessonIds,
      weeklyMission: buildWeeklyMission(
        weekNumber,
        focusSkillId,
        secondarySkillId,
        phase,
        derivedBaseLevel,
        gapCompensatedSkills.includes(focusSkillId),
        isCheckpointWeek
      ),
      criteria,
      adjustedByCurator: Boolean(curatorOverride && weekNumber >= currentWeek),
    };
  });

  const preliminaryFlag = isPreliminary ?? !curatorOverride;

  return {
    cycleNumber,
    startedAt,
    targetEndDate: cycleNumber === 1 ? '14 марта 2027' : '15 июня 2027',
    currentWeek,
    baseLevel: derivedBaseLevel,
    isPreliminary: preliminaryFlag,
    methodologyStatus: preliminaryFlag ? 'preliminary_demo' : 'curator_confirmed',
    curatorDiagnosticScores: curatorDiagnosticScores ?? curatorOverride?.diagnosticScores,
    pointBScores: pointBScores ?? curatorOverride?.pointBScores,
    gapCompensatedSkills,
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
