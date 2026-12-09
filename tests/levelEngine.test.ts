import assert from 'node:assert/strict';
import {
  buildDancerLevelAssessment,
  classifyAverageToLevel,
  DEFAULT_LEVEL_THRESHOLDS,
  evaluateDancerLevel,
} from '../src/engine/levelEngine.ts';
import { generatePersonalRoute, getBaseStarterLessons } from '../src/engine/routeEngine.ts';
import { getGoalsForDirections } from '../src/data/lessons.ts';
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

// 6. Влияние выбранного уровня ПРОФИ (3) + пробела по музыкальности (3 балла) на 12-недельный маршрут
runTest('Уровень ПРОФИ (3) при музыкальности 3 балла компенсирует пробел и включает уроки музыкальности в приоритет', () => {
  const route = generatePersonalRoute({
    directionId: 'artist',
    selectedLevel: 3,
    scores: {
      technique: 9,
      musicality: 3,
      plasticity: 8,
      strength: 8,
      expression: 9,
      improvisation: 8,
    },
  });

  assert.equal(route.baseLevel, 3);
  assert.equal(route.prioritySkills[0], 'musicality');
  assert.ok(route.gapCompensatedSkills.includes('musicality'));
  assert.equal(route.recommendedLevels.technique, 3);
  assert.ok(route.recommendedLevels.musicality <= 2);
  assert.equal(route.weeks[0].focusSkillId, 'musicality');
});

// 7. Схема 3+1: первые 3 недели блока — по 2 урока в понедельник, 4-я неделя — контрольное задание (0 уроков)
runTest('Схема 3+1: 6 уроков за блок (по 2 в ПН первые 3 недели) и контрольное задание на 4-й неделе', () => {
  const route = generatePersonalRoute({
    directionId: 'artist',
    selectedLevel: 2,
    scores: {
      technique: 4,
      musicality: 5,
      plasticity: 5,
      strength: 4,
      expression: 6,
      improvisation: 4,
    },
  });

  for (const w of route.weeks) {
    if (w.weekNumber % 4 === 0) {
      assert.equal(w.isCheckpointWeek, true);
      assert.equal(w.assignedLessonIds.length, 0);
    } else {
      assert.equal(w.isCheckpointWeek, false);
      assert.equal(w.assignedLessonIds.length, 2);
    }
  }

  const month1Lessons = route.weeks.slice(0, 4).reduce((s, w) => s + w.assignedLessonIds.length, 0);
  const month2Lessons = route.weeks.slice(4, 8).reduce((s, w) => s + w.assignedLessonIds.length, 0);
  const month3Lessons = route.weeks.slice(8, 12).reduce((s, w) => s + w.assignedLessonIds.length, 0);
  assert.equal(month1Lessons, 6);
  assert.equal(month2Lessons, 6);
  assert.equal(month3Lessons, 6);
  assert.equal(route.isPreliminary, true);

  const starter = getBaseStarterLessons();
  assert.equal(starter.length, 6);
  assert.ok(starter.every((l) => l.level === 1));
});

// 8. Цели в онбординге зависят от выбранного направления
runTest('Варианты целей в онбординге зависят от выбранного направления', () => {
  const artistGoals = getGoalsForDirections(['artist']);
  const freestyleGoals = getGoalsForDirections(['freestyler']);
  const soulGoals = getGoalsForDirections(['soul_dance']);
  assert.ok(artistGoals.length >= 4);
  assert.ok(freestyleGoals.length >= 4);
  assert.ok(soulGoals.length >= 4);
  assert.notDeepEqual(artistGoals, freestyleGoals);
  assert.notDeepEqual(artistGoals, soulGoals);
});

// 9. Форматирование и лимит длительности видео ДЗ
runTest('Лимит видео ДЗ 120 секунд и корректное форматирование длительности', () => {
  assert.equal(MAX_HOMEWORK_VIDEO_SECONDS, 120);
  assert.equal(formatDurationSec(75), '01:15');
  assert.equal(formatDurationSec(120), '02:00');
});

console.log('ALL LEVEL ENGINE & ROUTE INTEGRATION TESTS PASSED');
