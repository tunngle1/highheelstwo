import assert from 'node:assert/strict';
import {
  buildDancerLevelAssessment,
  classifyAverageToLevel,
  DEFAULT_LEVEL_THRESHOLDS,
  evaluateDancerLevel,
} from '../src/engine/levelEngine.ts';
import {
  calculatePriorityScores,
  generatePersonalRoute,
  getBaseStarterLessons,
} from '../src/engine/routeEngine.ts';
import {
  CLUB_GOALS,
  CLUB_WISHES,
  DIRECTIONS,
  getGoalsForDirections,
} from '../src/data/lessons.ts';
import { formatDurationSec, MAX_HOMEWORK_VIDEO_SECONDS } from '../src/utils/videoValidation.ts';

function runTest(name: string, fn: () => void) {
  fn();
  console.log(`PASS: ${name}`);
}

// 1. Граничные значения классификации (3.99, 4.00, 7.99, 8.00, 0, 10)
runTest('Граница 0.00 -> Уровень 1 (Новичок)', () => {
  assert.equal(classifyAverageToLevel(0), 1);
});

runTest('Граница 3.99 -> Уровень 1 (Новичок), без округления вверх', () => {
  assert.equal(classifyAverageToLevel(3.99), 1);
  assert.equal(classifyAverageToLevel(3.9999), 1);
});

runTest('Граница 4.00 -> Уровень 2 (Средний)', () => {
  assert.equal(classifyAverageToLevel(4.0), 2);
});

runTest('Граница 7.99 -> Уровень 2 (Средний), без округления вверх', () => {
  assert.equal(classifyAverageToLevel(7.99), 2);
  assert.equal(classifyAverageToLevel(7.9999), 2);
});

runTest('Граница 8.00 -> Уровень 3 (Профи)', () => {
  assert.equal(classifyAverageToLevel(8.0), 3);
});

runTest('Максимум 10.00 -> Уровень 3 (Профи)', () => {
  assert.equal(classifyAverageToLevel(10), 3);
});

// 2. Проверка формулы AVERAGE = (s1+s2+s3+s4+s5+s6) / 6 на дробных границах
runTest('Точная дробная граница 23.94 / 6 = 3.99 -> Новичок (1)', () => {
  const res = evaluateDancerLevel({
    skill_technique: 3.99,
    skill_musicality: 3.99,
    skill_plasticity: 3.99,
    skill_strength: 3.99,
    skill_emotions: 3.99,
    skill_improvisation: 3.99,
  });
  assert.equal(res.valid, true);
  if (res.valid) {
    assert.equal(res.calculated_level, 1);
    assert.equal(res.average_skill_score, 3.99);
  }
});

runTest('Целочисленная граница 24 / 6 = 4.00 -> Средний (2)', () => {
  const res = evaluateDancerLevel({
    skill_technique: 4,
    skill_musicality: 4,
    skill_plasticity: 4,
    skill_strength: 4,
    skill_emotions: 4,
    skill_improvisation: 4,
  });
  assert.equal(res.valid, true);
  if (res.valid) {
    assert.equal(res.calculated_level, 2);
    assert.equal(res.average_skill_score, 4);
  }
});

runTest('Точная дробная граница 47.94 / 6 = 7.99 -> Средний (2)', () => {
  const res = evaluateDancerLevel({
    skill_technique: 7.99,
    skill_musicality: 7.99,
    skill_plasticity: 7.99,
    skill_strength: 7.99,
    skill_emotions: 7.99,
    skill_improvisation: 7.99,
  });
  assert.equal(res.valid, true);
  if (res.valid) {
    assert.equal(res.calculated_level, 2);
    assert.equal(res.average_skill_score, 7.99);
  }
});

runTest('Целочисленная граница 48 / 6 = 8.00 -> Профи (3)', () => {
  const res = evaluateDancerLevel({
    skill_technique: 8,
    skill_musicality: 8,
    skill_plasticity: 8,
    skill_strength: 8,
    skill_emotions: 8,
    skill_improvisation: 8,
  });
  assert.equal(res.valid, true);
  if (res.valid) {
    assert.equal(res.calculated_level, 3);
    assert.equal(res.average_skill_score, 8);
  }
});

// 3. Не присваивать уровень до заполнения всех 6 навыков
runTest('Отказ при неполном заполнении 6 навыков', () => {
  const res = evaluateDancerLevel({
    skill_technique: 6,
    skill_musicality: 5,
    skill_plasticity: null,
    skill_strength: 7,
    skill_emotions: 8,
    skill_improvisation: undefined,
  });
  assert.equal(res.valid, false);
  if (!res.valid) {
    assert.deepEqual(res.missingFields, ['skill_plasticity', 'skill_improvisation']);
  }
});

runTest('Отказ при выходе значения за пределы 0..10', () => {
  const res = evaluateDancerLevel({
    skill_technique: 11,
    skill_musicality: 5,
    skill_plasticity: 5,
    skill_strength: 5,
    skill_emotions: 5,
    skill_improvisation: 5,
  });
  assert.equal(res.valid, false);
});

// 4. Разделение calculated_level и selected_level при ручном изменении
runTest('Ручной выбор уровня НЕ перезаписывает calculated_level и ставит level_was_changed=true', () => {
  const evalRes = evaluateDancerLevel({
    skill_technique: 5,
    skill_musicality: 5,
    skill_plasticity: 5,
    skill_strength: 5,
    skill_emotions: 5,
    skill_improvisation: 5,
  });
  assert.equal(evalRes.valid, true);
  if (evalRes.valid) {
    const assessment = buildDancerLevelAssessment(evalRes, 3);
    assert.equal(assessment.calculated_level, 2);
    assert.equal(assessment.selected_level, 3);
    assert.equal(assessment.level_was_changed, true);
  }
});

// 5. Конфигурируемость порогов без переписывания алгоритма
runTest('Изменение порогов через конфигурацию работает без изменения логики', () => {
  const customConfig = { ...DEFAULT_LEVEL_THRESHOLDS, intermediateMin: 5, proMin: 9 };
  assert.equal(classifyAverageToLevel(4.5, customConfig), 1);
  assert.equal(classifyAverageToLevel(8.5, customConfig), 2);
  assert.equal(classifyAverageToLevel(9.0, customConfig), 3);
});

// 6. Проверка рабочей формулы приоритетов РМ (актуальная матрица весов из Excel «1 Цели и бонусы»):
// P = W * (1 + (10 - S) / 10) + B, где B = 0.5 один раз при связи хотя бы с одним пожеланием
runTest('Рабочая формула приоритета P = W*(1+(10-S)/10)+B совпадает с Excel и B не суммируется', () => {
  const scores = {
    technique: 6,
    musicality: 3,
    plasticity: 5,
    strength: 4,
    expression: 8,
    improvisation: 2,
  };

  // casting weights из Excel: tech=3, mus=2, plas=2, str=2, exp=3, imp=1
  // clean_choreo -> [technique, strength], clean_lines -> [technique, plasticity, strength, expression], stage_presence -> [expression]
  // Два пожелания связаны с Техникой и два с Физухой -> B остаётся 0.5, не 1.0!
  const res = calculatePriorityScores({
    primaryGoalIdOrLabel: 'casting',
    scores,
    selectedWishes: ['clean_choreo', 'clean_lines', 'stage_presence'],
  });

  assert.equal(res.scoresBySkill.technique, 4.7); // 3 * 1.4 + 0.5
  assert.equal(res.scoresBySkill.expression, 4.1); // 3 * 1.2 + 0.5
  assert.equal(res.scoresBySkill.strength, 3.7); // 2 * 1.6 + 0.5
  assert.equal(res.scoresBySkill.plasticity, 3.5); // 2 * 1.5 + 0.5
  assert.equal(res.scoresBySkill.musicality, 3.4); // 2 * 1.7 + 0
  assert.equal(res.scoresBySkill.improvisation, 1.8); // 1 * 1.8 + 0

  assert.deepEqual(res.orderedSkills, [
    'technique',
    'expression',
    'strength',
    'plasticity',
    'musicality',
    'improvisation',
  ]);
});

// 7. Месячный маршрут 2+2+1+1: 4 урока на топ-2 приоритета по P + по 1 уроку на 2 самых слабых по S из оставшихся 4
runTest('Месячный маршрут 2+2+1+1: 2x top1 + 2x top2 + 1x weakest1 + 1x weakest2 + контроль на 4-й неделе', () => {
  const route = generatePersonalRoute({
    directionId: 'artist',
    primaryGoalId: 'casting',
    selectedWishes: ['clean_choreo', 'stage_presence'],
    scores: {
      technique: 6,
      musicality: 7,
      plasticity: 6,
      strength: 3, // самый слабый из оставшихся 4
      expression: 8,
      improvisation: 2, // самый слабый из оставшихся 4
    },
  });

  assert.equal(route.weeks.length, 4);
  assert.equal(route.weeks[0].isCheckpointWeek, false);
  assert.equal(route.weeks[0].assignedLessonIds.length, 2);
  assert.equal(route.weeks[1].isCheckpointWeek, false);
  assert.equal(route.weeks[1].assignedLessonIds.length, 2);
  assert.equal(route.weeks[2].isCheckpointWeek, false);
  assert.equal(route.weeks[2].assignedLessonIds.length, 2);
  assert.equal(route.weeks[3].isCheckpointWeek, true);
  assert.equal(route.weeks[3].assignedLessonIds.length, 0);

  // Пример: кастинг -> топ-2 по P это technique (4.7) и expression (4.1)
  // из оставшихся 4 (strength=3, improvisation=2, musicality=7, plasticity=6) самые слабые по S: improvisation(2) и strength(3)
  const counts = new Map<string, number>();
  for (const w of route.weeks.slice(0, 3)) {
    counts.set(w.focusSkillId, (counts.get(w.focusSkillId) ?? 0) + 1);
    counts.set(w.secondarySkillId, (counts.get(w.secondarySkillId) ?? 0) + 1);
  }
  assert.equal(counts.get('technique'), 2);
  assert.equal(counts.get('expression'), 2);
  assert.equal(counts.get('improvisation'), 1);
  assert.equal(counts.get('strength'), 1);
  assert.equal(route.weeks[1].assignedLessonIds[0].endsWith('#2'), true);
  assert.equal(route.weeks[2].assignedLessonIds[0].endsWith('#2'), true);
  assert.equal(route.recommendedLevels.strength, 1); // S=3 -> Уровень 1
  assert.equal(route.recommendedLevels.technique, 2); // S=6 -> Уровень 2
  assert.equal(route.recommendedLevels.expression, 3); // S=8 -> Уровень 3
  assert.equal(route.isPreliminary, true);

  const starter = getBaseStarterLessons();
  assert.equal(starter.length, 0);
});

// 8. Справочники ТЗ ред. 4: 5 направлений (без организатора), 9 целей (7 маршрутных + 2 немаршрутных), 11 пожеланий
runTest('Справочники ТЗ ред. 4: 5 направлений, 9 целей (2 немаршрутные), 11 пожеланий', () => {
  assert.equal(DIRECTIONS.length, 5);
  assert.equal(
    DIRECTIONS.some((d) => (d.id as string) === 'organizer'),
    false
  );
  assert.equal(CLUB_GOALS.length, 9);
  assert.equal(CLUB_GOALS.filter((g) => g.isRoutable).length, 7);
  assert.equal(CLUB_GOALS.filter((g) => !g.isRoutable).length, 2);
  assert.equal(CLUB_WISHES.length, 11);

  const artistGoals = getGoalsForDirections(['artist']);
  assert.equal(artistGoals.length, 9);
});

// 9. Форматирование и лимит длительности видео ДЗ
runTest('Лимит видео ДЗ 120 секунд и корректное форматирование длительности', () => {
  assert.equal(MAX_HOMEWORK_VIDEO_SECONDS, 120);
  assert.equal(formatDurationSec(75), '01:15');
  assert.equal(formatDurationSec(120), '02:00');
});

console.log('ALL LEVEL ENGINE & ROUTE INTEGRATION TESTS PASSED');
