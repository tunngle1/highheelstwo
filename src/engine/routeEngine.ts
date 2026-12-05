import { DIRECTIONS, KRISTINA_LESSONS, SKILL_MAP, SKILLS } from '../data/lessons.ts';
import type {
  CuratorRouteOverride,
  DifficultyLevel,
  DirectionId,
  PersonalRoute,
  RouteWeekPlan,
  SkillId,
} from '../types/club.ts';

/**
 * Конфигурируемая математическая модель расчёта 12-недельного маршрута.
 * Уровень участницы (selected_level: 1 Новичок, 2 Средний, 3 Профи) определяет
 * стартовую сложность программы, а 6 индивидуальных оценок навыков задают
 * приоритеты развития и компенсацию пробелов.
 */
export interface RouteEngineConfig {
  version: string;
  levelThresholds: {
    level1Max: number; // 0..3 -> Уровень 1
    level2Max: number; // 4..6 -> Уровень 2, 7..10 -> Уровень 3
  };
  directionBonusWeight: number;
  severeGapScoreMax: number; // <= 3 балла считается выраженным пробелом для Среднего/Профи
  progressionStepAtWeek: {
    phase2Start: number; // неделя 5
    phase3Start: number; // неделя 9
  };
}

export const DEFAULT_ROUTE_ENGINE_CONFIG: RouteEngineConfig = {
  version: 'hhc-math-2.0',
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
  directionId: DirectionId,
  scores: Record<SkillId, number>,
  selectedLevel?: DifficultyLevel,
  config: RouteEngineConfig = DEFAULT_ROUTE_ENGINE_CONFIG
): SkillId[] {
  const direction = DIRECTIONS.find((d) => d.id === directionId) ?? DIRECTIONS[0];
  const targetBaseline = selectedLevel === 3 ? 9 : selectedLevel === 2 ? 7.5 : 6;

  const weighted = SKILLS.map((skill) => {
    const current = Math.max(0, Math.min(10, scores[skill.id] ?? 3));
    const target = Math.max(direction.targetProfile[skill.id] ?? 8, targetBaseline);
    const rawGap = Math.max(0, target - current);
    const isDirectionCore = direction.primarySkills.includes(skill.id);

    // Если выбран уровень Средний (2) или Профи (3), а конкретный навык <= 3 баллов,
    // усиливаем приоритет этого навыка, чтобы закрыть пробел в первую очередь.
    const gapBoost =
      (selectedLevel === 3 && current <= config.severeGapScoreMax)
        ? 4.0
        : (selectedLevel === 2 && current <= config.severeGapScoreMax)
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

/**
 * Определяет стартовую сложность урока для каждого навыка с учётом:
 * 1. Итогового уровня участницы (selected_level: 1 Новичок, 2 Средний, 3 Профи)
 * 2. Индивидуальной оценки конкретного навыка (компенсация пробелов)
 */
function resolveSkillStartingLevel(
  skillScore: number,
  selectedLevel: DifficultyLevel,
  config: RouteEngineConfig
): { level: DifficultyLevel; isGapCompensated: boolean } {
  const scoreBased = scoreToDifficultyLevel(skillScore, config);

  if (selectedLevel === 1) {
    // НОВИЧОК: начальные уроки, базовая техника, мягкое наращивание (даже если отдельный навык 7+, не прыгаем выше Ур. 2 на старте)
    return {
      level: scoreBased >= 3 ? 2 : 1,
      isGapCompensated: false,
    };
  }

  if (selectedLevel === 2) {
    // СРЕДНИЙ: уроки среднего уровня, но при серьёзном пробеле (0–3) стартуем с Ур. 1 по этому навыку
    if (skillScore <= config.severeGapScoreMax) {
      return { level: 1, isGapCompensated: true };
    }
    return { level: 2, isGapCompensated: false };
  }

  // ПРОФИ (3): продвинутые уроки (Ур. 3), сложная хореография и стиль.
  // Но если конкретный навык проседает (например, музыкальность 3 балла),
  // система компенсирует пробел и включает закрывающий урок (Ур. 1 или Ур. 2).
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
  isFocusGap: boolean
): string {
  const focusName = SKILL_MAP[focusSkill].name.toLowerCase();
  const secondaryName = SKILL_MAP[secondarySkill].name.toLowerCase();

  if (weekNumber === 1) {
    if (isFocusGap && baseLevel >= 2) {
      return `Точечно закрываем пробел в навыке «${SKILL_MAP[focusSkill].name}» под твой уровень, сохраняя высокий темп по сильным сторонам.`;
    }
    if (baseLevel === 3) {
      return `Стартуем на уровне Профи: сложная связка с акцентом на «${SKILL_MAP[focusSkill].name}» и стартовая фиксация на видео.`;
    }
    if (baseLevel === 2) {
      return `Уверенный старт (Средний уровень): оттачиваем «${SKILL_MAP[focusSkill].name}» и добавляем чистоту в детали.`;
    }
    return `Закладываем базу новичка: фокус на «${SKILL_MAP[focusSkill].name}», постановку стопы и уверенность на каблуках.`;
  }
  if (weekNumber === 12) {
    return `Финальная аттестация цикла: объединяем ${focusName} и ${secondaryName} в цельное сольное видео и подводим итоги 12 недель.`;
  }
  if (phase === 'Фундамент') {
    return `Укрепляем фокусный навык (${focusName}) и подключаем элементы «${SKILL_MAP[secondarySkill].name}».`;
  }
  if (phase === 'Развитие и связки') {
    return `Переходим к связкам под трек: усиливаем ${focusName} и добавляем выразительность в ${secondaryName}.`;
  }
  return `Сценическая сборка: соединяем ${focusName} с авторской подачей (${secondaryName}) в темпе оригинального трека.`;
}

export function generatePersonalRoute(params: {
  directionId: DirectionId;
  scores: Record<SkillId, number>;
  selectedLevel?: DifficultyLevel;
  cycleNumber?: number;
  startedAt?: string;
  currentWeek?: number;
  isPreliminary?: boolean;
  curatorDiagnosticScores?: Record<SkillId, number>;
  curatorOverride?: CuratorRouteOverride;
  config?: RouteEngineConfig;
}): PersonalRoute {
  const {
    directionId,
    scores,
    selectedLevel,
    cycleNumber = 1,
    startedAt = '20 декабря 2026',
    currentWeek = 1,
    isPreliminary,
    curatorDiagnosticScores,
    curatorOverride,
    config = DEFAULT_ROUTE_ENGINE_CONFIG,
  } = params;

  const avgRaw =
    SKILLS.reduce((acc, s) => acc + (scores[s.id] ?? 0), 0) / SKILLS.length;
  const derivedBaseLevel: DifficultyLevel =
    selectedLevel ?? (avgRaw < 4 ? 1 : avgRaw < 8 ? 2 : 3);

  const computedPriorities = calculateSkillPriorities(
    directionId,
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

  const weekFocusSequence: [number, number][] = [
    [0, 1], // W1
    [1, 2], // W2
    [2, 0], // W3
    [0, 3], // W4
    [1, 4], // W5
    [3, 0], // W6
    [2, 5], // W7
    [4, 1], // W8
    [0, 2], // W9
    [5, 4], // W10
    [1, 3], // W11
    [0, 4], // W12
  ];

  const weeks: RouteWeekPlan[] = weekFocusSequence.map(([primaryIdx, secondaryIdx], idx) => {
    const weekNumber = idx + 1;
    const phase = getPhaseForWeek(weekNumber);
    const focusSkillId = prioritySkills[primaryIdx % 6];
    const secondarySkillId = prioritySkills[secondaryIdx % 6];

    const baseFocusLevel = recommendedLevels[focusSkillId];
    const baseSecondaryLevel = recommendedLevels[secondarySkillId];

    // Постепенный рост сложности к фазам 2 и 3 (особенно для Новичка и компенсируемых пробелов)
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
    const secondaryLessonId = findLessonBySkillAndLevel(secondarySkillId, secondaryLevel);

    const primaryLesson = KRISTINA_LESSONS.find((l) => l.id === primaryLessonId);
    // Ориентир ТЗ — 6 рекомендованных уроков в месяц (нечётные недели: 2 урока, чётные: 1 урок + закрепление)
    const assignedLessonIds =
      weekNumber % 2 === 1 && primaryLessonId !== secondaryLessonId
        ? [primaryLessonId, secondaryLessonId]
        : [primaryLessonId];

    const criteria = primaryLesson
      ? [
          ...primaryLesson.criteria.slice(0, 3),
          'Видео-практика отправлена и зачтена куратором',
        ]
      : ['Просмотреть назначенные уроки', 'Сдать практическое видео куратору'];

    return {
      weekNumber,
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
        gapCompensatedSkills.includes(focusSkillId)
      ),
      criteria,
      adjustedByCurator: Boolean(curatorOverride && weekNumber >= currentWeek),
    };
  });

  return {
    cycleNumber,
    startedAt,
    targetEndDate: cycleNumber === 1 ? '14 марта 2027' : '15 июня 2027',
    currentWeek,
    baseLevel: derivedBaseLevel,
    isPreliminary: isPreliminary ?? !curatorOverride,
    curatorDiagnosticScores: curatorDiagnosticScores ?? curatorOverride?.diagnosticScores,
    gapCompensatedSkills,
    prioritySkills,
    recommendedLevels,
    weeks,
    curatorOverride,
    algorithmVersion: config.version,
  };
}

/** Базовые уроки Level 1, доступные участнице сразу, пока она ждёт видео-диагностику куратора */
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
