import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  History,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { patchMemberLevelOnServer } from '../api/levelApi';
import { getStatusLabel } from '../components/LessonDetailModal';
import { SkillRadar } from '../components/SkillRadar';
import { KRISTINA_LESSONS, LESSON_MAP, SKILLS } from '../data/lessons';
import { DANCER_LEVELS } from '../engine/levelEngine';
import {
  DancerLevelAssessment,
  DifficultyLevel,
  LevelChangeHistoryEntry,
  LevelChangeSource,
  MemberState,
  SubscriptionStatus,
} from '../types/club';

interface ProgressProfileScreenProps {
  state: MemberState;
  onOpenLesson: (lessonId: string) => void;
  onOpenCurator: (mode?: 'chat' | 'studio') => void;
  onSetSubscriptionStatus: (status: SubscriptionStatus) => void;
  onChangeMemberLevel: (params: {
    newLevel: DifficultyLevel;
    source: LevelChangeSource;
    reason: string;
    changedBy: string;
    changedByRole: 'member' | 'curator' | 'admin';
    serverAssessment?: DancerLevelAssessment;
    serverHistory?: LevelChangeHistoryEntry[];
  }) => void;
  onFinishCycle: () => void;
  onStartOnboarding?: () => void;
  onLogout: () => void;
}

const SOURCE_LABELS: Record<LevelChangeSource, string> = {
  onboarding_override: 'Выбор при онбординге',
  video_diagnostic: 'После видео-диагностики',
  curator_recommendation: 'Рекомендация куратора',
  cycle_completed: 'Завершение 12-недельного цикла',
  admin_manual: 'Ручная корректировка администратора',
};

function formatIsoRu(iso: string): string {
  try {
    return new Date(iso).toLocaleString('ru-RU', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const ProgressProfileScreen: React.FC<ProgressProfileScreenProps> = ({
  state,
  onOpenLesson,
  onOpenCurator,
  onSetSubscriptionStatus,
  onChangeMemberLevel,
  onFinishCycle,
  onStartOnboarding,
  onLogout,
}) => {
  const [confirmCycleModal, setConfirmCycleModal] = useState(false);
  const [showCycleLevelPicker, setShowCycleLevelPicker] = useState(false);
  const [cycleLevelBusy, setCycleLevelBusy] = useState(false);

  const {
    user,
    onboarding,
    route,
    confirmedScores,
    levelHistory,
    watchedLessonIds,
    submissions,
    completedCycles,
  } = state;
  if (!user) return null;

  if (!onboarding || !route) {
    return (
      <div className="space-y-6 pb-8">
        <section className="rounded-[24px] bg-[#100F11] p-6 text-white shadow-club-floating">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#D62868] font-display text-xl text-white">
                {user.firstName.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-semibold text-[#F2B6CC]">
                  Первый закрытый набор · Место #{String(user.cohortNumber).padStart(3, '0')} из{' '}
                  {user.cohortTotal}
                </p>
                <h1 className="font-display mt-0.5 text-xl uppercase sm:text-2xl">
                  {user.firstName} {user.lastName}
                </h1>
                <p className="text-xs text-white/70">{user.username}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="flex min-h-[42px] items-center gap-1.5 self-start rounded-full border border-white/25 px-4 text-xs font-bold text-white/85 transition-colors hover:border-white hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Выйти</span>
            </button>
          </div>
        </section>

        <section className="editorial-paper-grid rounded-[24px] border border-[#100F11]/12 bg-[#F2B6CC]/55 p-6">
          <p className="font-mono text-[11px] font-bold tracking-wider text-[#D62868] uppercase">
            ТВОЙ ПРОГРЕСС И КАРТА НАВЫКОВ
          </p>
          <h2 className="font-display mt-1.5 text-xl uppercase text-[#100F11]">
            ОПРЕДЕЛИ ЛИЧНЫЙ ВЕКТОР
          </h2>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-[#100F11]/80 sm:text-sm">
            После короткой анкеты здесь появятся твой уровень, радар из 6 навыков, история проверок
            и подтверждённые результаты цикла. Прогресс виден только тебе и куратору.
          </p>
          {onStartOnboarding && (
            <button
              type="button"
              onClick={onStartOnboarding}
              className="mt-4 inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#100F11] px-6 text-xs font-extrabold tracking-wide text-white uppercase transition-colors hover:bg-[#D62868]"
            >
              Пройти анкету и открыть карту →
            </button>
          )}
        </section>
      </div>
    );
  }

  const assessment = onboarding.levelAssessment;

  const handlePostCycleLevelUpdate = async (newLevel: DifficultyLevel) => {
    setCycleLevelBusy(true);
    const reason = `Переход на уровень «${DANCER_LEVELS[newLevel].label}» по итогам 12-недельного цикла`;
    try {
      const patched = await patchMemberLevelOnServer({
        telegramId: user.telegramId,
        displayName: user.firstName,
        new_level: newLevel,
        source: 'cycle_completed',
        reason,
        useCuratorToken: false,
      });
      onChangeMemberLevel({
        newLevel,
        source: 'cycle_completed',
        reason,
        changedBy: user.firstName,
        changedByRole: 'member',
        serverAssessment: patched.record.assessment,
        serverHistory: patched.record.level_history,
      });
    } catch {
      onChangeMemberLevel({
        newLevel,
        source: 'cycle_completed',
        reason,
        changedBy: user.firstName,
        changedByRole: 'member',
      });
    } finally {
      setCycleLevelBusy(false);
      setShowCycleLevelPicker(false);
    }
  };

  const approvedSubmissions = submissions.filter((s) => s.status === 'approved');
  const revisionSubmissions = submissions.filter((s) => s.status === 'revision_needed');
  const inReviewSubmissions = submissions.filter((s) => s.status === 'in_review');

  const avgStart =
    SKILLS.reduce((acc, s) => acc + (onboarding.initialScores[s.id] ?? 0), 0) / SKILLS.length;
  const avgConfirmed =
    SKILLS.reduce((acc, s) => acc + (confirmedScores[s.id] ?? 0), 0) / SKILLS.length;
  const totalDelta = +(avgConfirmed - avgStart).toFixed(1);

  return (
    <div className="space-y-6 pb-8">
      {/* Profile Header */}
      <section className="rounded-[24px] bg-[#111111] p-6 text-white shadow-club-floating">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#F20A83] font-display text-xl text-white">
              {user.firstName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <p className="text-xs font-semibold text-[#F4A6C8]">
                Первый закрытый набор · Место #{String(user.cohortNumber).padStart(3, '0')} из{' '}
                {user.cohortTotal}
              </p>
              <h1 className="font-display mt-0.5 text-xl uppercase sm:text-2xl">
                {user.firstName} {user.lastName}
              </h1>
              <p className="text-xs text-white/70">
                {user.username} · Куратор: {user.curatorName}
                {user.curatorGroupLabel ? ` (${user.curatorGroupLabel})` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenCurator('studio')}
              className="flex min-h-[42px] items-center gap-1.5 rounded-full bg-white/15 px-4 text-xs font-bold text-white transition-colors hover:bg-[#F20A83]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Режим куратора</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/25 px-4 text-xs font-bold text-white/85 transition-colors hover:border-white hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Выйти</span>
            </button>
          </div>
        </div>

        {/* Subscription bar */}
        <div className="mt-5 flex flex-col gap-3 border-t border-white/15 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs">
            <ShieldCheck className="h-4 w-4 text-[#3D8B68]" />
            <span>
              Подписка активна до <strong>{user.subscriptionValidUntil}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSetSubscriptionStatus('expired')}
            className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-[#F4A6C8] hover:underline"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Проверить экран истёкшей подписки (демо)</span>
          </button>
        </div>
      </section>

      {/* Saved Dancer Level Assessment & History of Level Changes */}
      <section className="rounded-[24px] border border-[#E7DFE2] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#F20A83] uppercase">
              Танцевальный уровень участницы
            </p>
            <h2 className="font-display mt-1 text-2xl uppercase text-[#111111]">
              УРОВЕНЬ {assessment.selected_level} — {DANCER_LEVELS[assessment.selected_level].name}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#777174]">
              {DANCER_LEVELS[assessment.selected_level].description}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenCurator('studio')}
              className="min-h-[40px] rounded-full border border-[#111111] px-4 text-xs font-bold text-[#111111] hover:bg-[#111111] hover:text-white"
            >
              Изменить через куратора
            </button>
            {completedCycles.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCycleLevelPicker((v) => !v)}
                className="min-h-[40px] rounded-full bg-[#F20A83] px-4 text-xs font-bold text-white hover:bg-[#d80774]"
              >
                Сменить после цикла
              </button>
            )}
          </div>
        </div>

        {/* Structured DB Fields Preview */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl bg-[#F7F3F2] p-3">
            <p className="text-[10.5px] font-semibold text-[#777174]">Авторасчёт</p>
            <p className="mt-0.5 text-xs font-extrabold text-[#111111]">
              Ур. {assessment.calculated_level} · {DANCER_LEVELS[assessment.calculated_level].label}
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F3F2] p-3">
            <p className="text-[10.5px] font-semibold text-[#777174]">Выбранный уровень</p>
            <p className="mt-0.5 text-xs font-extrabold text-[#F20A83]">
              Ур. {assessment.selected_level} · {DANCER_LEVELS[assessment.selected_level].label}
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F3F2] p-3">
            <p className="text-[10.5px] font-semibold text-[#777174]">Средний балл</p>
            <p className="mt-0.5 font-mono text-xs font-extrabold text-[#111111] tabular-nums">
              {assessment.average_skill_score.toFixed(2)} / 10
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F3F2] p-3">
            <p className="text-[10.5px] font-semibold text-[#777174]">Изменён вручную</p>
            <p className="mt-0.5 text-xs font-extrabold text-[#111111]">
              {assessment.level_was_changed ? 'Да' : 'Нет (совпадает)'}
            </p>
          </div>
        </div>

        <p className="mt-2.5 text-[11px] text-[#777174]">
          Обновлено: {formatIsoRu(assessment.level_updated_at)} · Исходный расчёт{' '}
          <span className="font-mono">calculated_level</span> хранится отдельно и никогда не
          перезаписывается.
        </p>

        {showCycleLevelPicker && (
          <div className="mt-3.5 rounded-2xl border border-[#F20A83]/35 bg-[#FAF2F5] p-3.5">
            <p className="text-xs font-bold text-[#111111]">
              Выбери уровень на новый этап (история уроков и прогресса сохранится):
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {([1, 2, 3] as DifficultyLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  disabled={cycleLevelBusy}
                  onClick={() => handlePostCycleLevelUpdate(lvl)}
                  className={`min-h-[42px] rounded-xl text-xs font-bold transition-colors ${
                    assessment.selected_level === lvl
                      ? 'bg-[#111111] text-white'
                      : 'border border-[#E7DFE2] bg-white text-[#111111] hover:border-[#F20A83]'
                  }`}
                >
                  Ур. {lvl} · {DANCER_LEVELS[lvl].label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* History of Level Changes */}
        <div className="mt-4 border-t border-[#E7DFE2] pt-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#111111]">
              <History className="h-3.5 w-3.5 text-[#F20A83]" />
              <span>История изменений уровня</span>
            </div>
            <span className="font-mono text-[11px] font-bold text-[#777174] tabular-nums">
              Записей: {levelHistory.length}
            </span>
          </div>

          {levelHistory.length === 0 ? (
            <p className="mt-2 text-xs text-[#777174]">
              Уровень соответствует первичному автоматическому расчёту. Все будущие переходы после
              диагностики, рекомендации куратора или завершения 12-недельного цикла будут сохранены
              здесь без потери истории занятий.
            </p>
          ) : (
            <div className="mt-2.5 space-y-2">
              {levelHistory.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-[#E7DFE2] bg-[#F7F3F2] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-extrabold text-[#111111]">
                      Ур. {entry.previous_level} ({DANCER_LEVELS[entry.previous_level].label}) → Ур.{' '}
                      {entry.new_level} ({DANCER_LEVELS[entry.new_level].label})
                    </span>
                    <span className="text-[11px] font-semibold text-[#F20A83]">
                      {SOURCE_LABELS[entry.source]}
                    </span>
                  </div>
                  <p className="mt-1 text-[#111111]/85">{entry.reason}</p>
                  <p className="mt-1 text-[11px] text-[#777174]">
                    Изменил(а): <strong>{entry.changed_by}</strong> (
                    {entry.changed_by_role === 'curator'
                      ? 'куратор'
                      : entry.changed_by_role === 'admin'
                      ? 'администратор'
                      : 'участница'}
                    ) · {formatIsoRu(entry.changed_at)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Explicitly separated indicators: Watching Lessons vs Confirmed Development Result */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[20px] border border-[#E7DFE2] bg-white p-5">
          <p className="text-xs font-bold text-[#777174]">Показатель 1 · Активность</p>
          <p className="font-display mt-2 text-3xl text-[#111111] tabular-nums">
            {watchedLessonIds.length}
            <span className="text-base font-normal text-[#777174]">
              {' '}
              / {KRISTINA_LESSONS.length}
            </span>
          </p>
          <p className="mt-1 text-sm font-bold text-[#111111]">Просмотренные уроки</p>
          <p className="mt-1 text-xs text-[#777174]">
            Фиксирует изучение теории и разборов Кристины. Просмотр не засчитывается как
            подтверждённый навык без практики.
          </p>
        </div>

        <div className="rounded-[20px] border border-[#E7DFE2] bg-white p-5">
          <p className="text-xs font-bold text-[#F20A83]">Показатель 2 · Развитие навыков</p>
          <p className="font-display mt-2 text-3xl text-[#F20A83] tabular-nums">
            {approvedSubmissions.length}
            <span className="ml-2 text-sm font-sans font-bold text-[#3D8B68]">
              {totalDelta >= 0 ? `+${totalDelta}` : totalDelta} ср. балл
            </span>
          </p>
          <p className="mt-1 text-sm font-bold text-[#111111]">Подтверждённые результаты</p>
          <p className="mt-1 text-xs text-[#777174]">
            Зачтённые куратором видео-практики. Сейчас на проверке: {inReviewSubmissions.length}, на
            повторной попытке: {revisionSubmissions.length}.
          </p>
        </div>
      </section>

      {/* Skill Radar & Breakdown */}
      <section className="grid grid-cols-1 gap-6 rounded-[24px] border border-[#E7DFE2] bg-white p-6 shadow-club-card lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <h2 className="font-display text-lg uppercase text-[#111111]">
            Карта 6 навыков
          </h2>
          <p className="mt-1 text-xs text-[#777174]">
            Сравнение стартовой анкеты и подтверждённого результата цикла #{route.cycleNumber}.
            Твой прогресс виден только тебе и куратору.
          </p>
          <div className="mt-4 flex justify-center">
            <SkillRadar
              startScores={onboarding.initialScores}
              currentScores={confirmedScores}
              size={250}
            />
          </div>
        </div>

        <div className="space-y-3 lg:col-span-7">
          {SKILLS.map((skill) => {
            const startVal = onboarding.initialScores[skill.id] ?? 0;
            const nowVal = confirmedScores[skill.id] ?? 0;
            const diff = nowVal - startVal;
            return (
              <div key={skill.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#111111]">{skill.name}</span>
                  <span className="font-mono tabular-nums">
                    <span className="text-[#777174]">Старт {startVal}</span>
                    <span className="mx-1.5 text-[#E7DFE2]">→</span>
                    <strong className="text-[#111111]">{nowVal}/10</strong>
                    {diff > 0 && (
                      <span className="ml-1.5 font-bold text-[#3D8B68]">+{diff}</span>
                    )}
                  </span>
                </div>
                <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#F7F3F2]">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-[#E7DFE2]"
                    style={{ width: `${startVal * 10}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-[#F20A83] transition-all"
                    style={{ width: `${nowVal * 10}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Complete History of Videos & Curator Feedback */}
      <section className="rounded-[24px] border border-[#E7DFE2] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg uppercase text-[#111111]">
              История работ и обратной связи
            </h2>
            <p className="text-xs text-[#777174]">
              Все отправленные видео диагностики, практик и рекомендации куратора сохраняются
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-[#111111] tabular-nums">
            Всего: {submissions.length}
          </span>
        </div>

        {submissions.length === 0 ? (
          <p className="mt-4 text-xs text-[#777174]">
            Пока нет отправленных видео. Загрузи стартовую диагностику или практику любого урока.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {submissions.map((sub) => {
              const st = getStatusLabel(sub.status);
              const lesson = sub.lessonId ? LESSON_MAP[sub.lessonId] : null;

              return (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-[#E7DFE2] bg-[#F7F3F2] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#111111]">
                      {sub.type === 'diagnostic'
                        ? 'Стартовая диагностика'
                        : lesson
                        ? `${lesson.issueCode} · ${lesson.title}`
                        : sub.videoTitle}
                    </span>
                    <span className={`font-bold ${st.colorClass}`}>{st.text}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#777174]">
                    Попытка #{sub.attemptNumber} · Отправлено {sub.submittedAt} · {sub.durationLabel}
                  </p>

                  {sub.curatorFeedback && (
                    <div className="mt-2.5 rounded-xl bg-white p-3 text-xs">
                      <p className="font-bold text-[#111111]">
                        Рекомендация куратора ({sub.curatorName}):
                      </p>
                      <p className="mt-1 leading-relaxed text-[#777174]">{sub.curatorFeedback}</p>
                    </div>
                  )}

                  {sub.status === 'revision_needed' && lesson && (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(lesson.id)}
                      className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#F20A83] px-4 text-xs font-bold text-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Отправить повторную попытку</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Cycle Completion & Transition to New Goal */}
      <section className="rounded-[24px] border border-[#E7DFE2] bg-white p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <Award className="mt-0.5 h-6 w-6 shrink-0 text-[#F20A83]" />
          <div className="flex-1">
            <h2 className="font-display text-lg uppercase text-[#111111]">
              Завершение цикла #{route.cycleNumber} и новая цель
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#777174]">
              По завершении 12 недель клуб фиксирует твой итоговый профиль навыков в архиве и
              открывает постановку новой цели с пересчётом маршрута на следующий 12-недельный цикл.
            </p>

            {!confirmCycleModal ? (
              <button
                type="button"
                onClick={() => setConfirmCycleModal(true)}
                className="mt-4 min-h-[46px] rounded-full border border-[#111111] px-5 text-xs font-bold text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
              >
                Завершить цикл #{route.cycleNumber} и перейти к новой цели
              </button>
            ) : (
              <div className="mt-4 rounded-2xl bg-[#F7F3F2] p-4 space-y-3">
                <p className="text-xs font-bold text-[#111111]">
                  Подтвердить завершение Цикла #{route.cycleNumber}?
                </p>
                <p className="text-xs text-[#777174]">
                  Текущая цель («{onboarding.goal12Weeks}») и подтверждённые результаты (
                  {approvedSubmissions.length} зачтённых работ) сохранятся в архиве циклов, а ты
                  перейдёшь к выбору новой цели для Цикла #{route.cycleNumber + 1}.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmCycleModal(false);
                      onFinishCycle();
                    }}
                    className="min-h-[42px] rounded-full bg-[#F20A83] px-5 text-xs font-extrabold text-white uppercase"
                  >
                    Сохранить итоги и начать Цикл #{route.cycleNumber + 1}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCycleModal(false)}
                    className="min-h-[42px] rounded-full bg-white px-4 text-xs font-bold text-[#777174]"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Archive of completed 12-week cycles */}
        {completedCycles.length > 0 && (
          <div className="mt-5 space-y-2.5 border-t border-[#E7DFE2] pt-4">
            <p className="text-xs font-bold text-[#111111]">
              Архив завершённых циклов ({completedCycles.length})
            </p>
            {completedCycles.map((arc) => (
              <div
                key={arc.cycleNumber}
                className="rounded-xl border border-[#E7DFE2] bg-[#F7F3F2] p-3.5 text-xs"
              >
                <div className="flex items-center justify-between font-bold text-[#111111]">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[#3D8B68]" />
                    Цикл #{arc.cycleNumber} · {arc.startedAt} — {arc.completedAt}
                  </span>
                  <span className="text-[#3D8B68]">Завершён</span>
                </div>
                <p className="mt-1 text-[#777174]">Цель: {arc.goal12Weeks}</p>
                <p className="mt-1 text-[#111111]">{arc.curatorSummary}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
