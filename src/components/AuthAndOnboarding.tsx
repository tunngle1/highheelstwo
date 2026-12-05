import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { evaluateLevelOnServer, saveMemberAssessmentOnServer } from '../api/levelApi';
import {
  DIRECTIONS,
  getGoalsForDirections,
  GOAL_12_WEEKS_TEMPLATES,
  ONBOARDING_GOALS,
  SKILLS,
} from '../data/lessons';
import {
  buildDancerLevelAssessment,
  evaluateDancerLevel,
  type LevelEvaluationResult,
  skillRecordToAssessmentInputs,
} from '../engine/levelEngine';
import { calculateSkillPriorities } from '../engine/routeEngine';
import {
  DancerLevelAssessment,
  DifficultyLevel,
  DirectionId,
  LevelChangeHistoryEntry,
  SkillId,
  SubscriptionStatus,
  TelegramUserProfile,
} from '../types/club';
import { DirectionLiquidStep } from './DirectionLiquidStep';
import { CompleteOrganicStep } from './onboarding/CompleteOrganicStep';
import { DiagnosticVideoOrganicStep } from './onboarding/DiagnosticVideoOrganicStep';
import { Goal12WeeksOrganicStep } from './onboarding/Goal12WeeksOrganicStep';
import { GoalsOrganicStep } from './onboarding/GoalsOrganicStep';
import { LevelOrganicStep } from './onboarding/LevelOrganicStep';
import { SkillsOrganicStep } from './onboarding/SkillsOrganicStep';
import { WelcomeOrganicStep } from './onboarding/WelcomeOrganicStep';
import { SketchStar, SketchUnderline } from './Y2KDoodles';
import {
  hapticImpact,
  hapticNotification,
  hapticSelection,
} from '../utils/haptics';

interface TelegramEntryProps {
  onLoginExisting: () => void;
  onLoginNew: (name: string, handle: string) => void;
}

/** Экран входа через Telegram в том же Y2K ч/б + розовый editorial стиле */
export const TelegramEntryScreen: React.FC<TelegramEntryProps> = ({
  onLoginExisting,
  onLoginNew,
}) => {
  const [showNewForm, setShowNewForm] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [handle, setHandle] = useState('');

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#120F10] sm:p-6">
      <div className="relative flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between overflow-hidden bg-[#090708] text-white sm:min-h-[820px] sm:rounded-[36px] sm:border sm:border-white/10 sm:shadow-club-floating">
        {/* Full-bleed B&W Sunglasses Editorial Photo */}
        <img
          src="/assets/onboarding/welcome_sunglasses.jpg"
          alt="High Heels Club Editorial"
          className="pointer-events-none absolute top-0 right-0 h-[76%] w-full object-cover object-top opacity-95"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(9,7,8,0.28) 0%, rgba(9,7,8,0.18) 38%, rgba(9,7,8,0.88) 68%, #090708 100%)',
          }}
        />

        {/* Top header with stacked logo + pink Y2K star */}
        <div className="relative z-10 flex items-start justify-between px-6 pt-safe sm:pt-7">
          <div className="font-display text-[22px] leading-[0.88] uppercase text-white">
            HIGH
            <br />
            HEELS
            <br />
            CLUB
          </div>
          <SketchStar className="h-14 w-14 -mt-1 -mr-1" />
        </div>

        {/* Bottom editorial headline & Telegram entry actions */}
        <div className="relative z-10 px-6 pb-8 pt-24">
          <p className="text-[11px] font-bold tracking-[0.12em] text-[#F4A6C8] uppercase">
            1-Й ЗАКРЫТЫЙ НАБОР · 150 УЧАСТНИЦ · 20.12.2026
          </p>
          <h1 className="font-display mt-2 text-[60px] leading-[0.86] uppercase text-white">
            OWN YOUR
            <br />
            POWER.
          </h1>
          <SketchUnderline className="mt-1 h-4 w-44" />

          <p className="mt-3 text-[15px] font-semibold leading-[1.3] text-white/90">
            Танцуй смело.
            <br />
            Двигайся свободно.
            <br />
            Будь собой.
          </p>

          {!showNewForm ? (
            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => setShowNewForm(true)}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#F20A83] px-6 text-[15px] font-extrabold text-white shadow-[0_8px_24px_rgba(242,10,131,0.45)] transition-transform hover:bg-[#d80774] active:scale-[0.98]"
              >
                <span>Начать онбординг</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onLoginExisting}
                className="flex min-h-[44px] w-full items-center justify-center text-sm font-semibold text-white/90 underline underline-offset-4 hover:text-[#F4A6C8]"
              >
                Уже с нами? Войти (@valeria_moves)
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onLoginNew(firstName, handle);
              }}
              className="mt-5 space-y-3 rounded-[22px] border border-white/15 bg-black/75 p-4"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#F4A6C8]">Вход через Telegram</span>
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="text-white/75 hover:text-white"
                >
                  Назад
                </button>
              </div>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Твоё имя (например, Анна)"
                className="min-h-[44px] w-full rounded-full border border-white/20 bg-black/50 px-4 text-sm text-white placeholder:text-white/50 focus:border-[#F20A83] focus:outline-none"
              />
              <input
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="Telegram @username"
                className="min-h-[44px] w-full rounded-full border border-white/20 bg-black/50 px-4 text-sm text-white placeholder:text-white/50 focus:border-[#F20A83] focus:outline-none"
              />
              <button
                type="submit"
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#F20A83] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#d80774]"
              >
                <span>Продолжить</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

interface SubscriptionPaywallProps {
  user: TelegramUserProfile;
  onActivateSubscription: (status: SubscriptionStatus) => void;
  onLogout: () => void;
}

export const SubscriptionGateScreen: React.FC<SubscriptionPaywallProps> = ({
  user,
  onActivateSubscription,
  onLogout,
}) => {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#120F10] sm:p-6">
      <div className="relative flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between overflow-hidden bg-[#0D090B] px-6 py-8 pt-safe pb-safe text-white sm:min-h-[780px] sm:rounded-[36px] sm:border sm:border-white/10">
        <img
          src="/assets/onboarding/pink_heels_stage.jpg"
          alt="High Heels Club"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(13,9,11,0.75) 0%, rgba(13,9,11,0.92) 65%, #0D090B 100%)',
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <span className="font-display text-lg uppercase">HIGH HEELS CLUB</span>
          <SketchStar className="h-11 w-11" />
        </div>

        <div className="relative z-10 my-auto py-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F20A83] text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-display mt-4 text-4xl leading-[0.94] uppercase">
            ДОСТУП К КЛУБУ ПРИОСТАНОВЛЕН
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/80">
            {user.firstName} ({user.username}), подписка неактивна ({user.subscriptionValidUntil}).
            Анкета, маршрут на 12 недель и все разборы куратора сохранены.
          </p>

          <div className="mt-5 rounded-[20px] border border-white/15 bg-white/12 p-4 text-xs leading-relaxed text-white/80">
            Способ оплаты и автопродления подключается на этапе релиза. В прототипе вы можете
            активировать подписку одним нажатием.
          </div>
        </div>

        <div className="relative z-10 space-y-3">
          <button
            type="button"
            onClick={() => onActivateSubscription('active')}
            className="min-h-[52px] w-full rounded-full bg-[#F20A83] px-6 text-sm font-extrabold text-white uppercase shadow-[0_8px_24px_rgba(242,10,131,0.4)] hover:bg-[#d80774]"
          >
            Продлить и открыть доступ (демо)
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] w-full text-center text-xs font-semibold text-white/80 underline underline-offset-4 hover:text-white"
          >
            Сменить Telegram-аккаунт
          </button>
        </div>
      </div>
    </div>
  );
};

interface OnboardingWizardProps {
  user: TelegramUserProfile;
  cycleNumber: number;
  initialScoresOverride?: Record<SkillId, number>;
  canCancel?: boolean;
  onCancel?: () => void;
  onComplete: (params: {
    directionId: DirectionId;
    selectedGoals: string[];
    initialScores: Record<SkillId, number>;
    selectedLevel: DifficultyLevel;
    levelAssessment?: DancerLevelAssessment;
    levelHistory?: LevelChangeHistoryEntry[];
    goal12Weeks: string;
    introVideo?: {
      title: string;
      sourceType: 'file' | 'link' | 'demo';
      videoUrl?: string;
      comment: string;
    } | null;
  }) => void;
}

/**
 * 8-экранный Full-Screen Organic Metaball онбординг HIGH HEELS CLUB:
 * Шаг 0: OWN YOUR POWER (Dark Noir)
 * Шаг 1: ТВОЙ ПУТЬ В ТАНЦАХ (Направление)
 * Шаг 2: ТВОИ ЦЕЛИ (Выбор целей)
 * Шаг 3: ОЦЕНИ СВОЙ УРОВЕНЬ (6 ползунков 0–10, строгая проверка заполнения всех 6)
 * Шаг 4: ТВОЙ УРОВЕНЬ — НОВИЧОК / СРЕДНИЙ / ПРОФИ (шкала, согласие, выбор любого уровня + подтверждение)
 * Шаг 5: ТВОЯ ЦЕЛЬ НА 12 НЕДЕЛЬ
 * Шаг 6: ГОТОВА НАЧАТЬ? (Стартовое видео сразу или позже)
 * Шаг 7: ТЫ В КЛУБЕ! (Итоговый Polaroid + сохранение анкеты на backend)
 */
export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  user,
  cycleNumber,
  initialScoresOverride,
  canCancel = false,
  onCancel,
  onComplete,
}) => {
  const [step, setStep] = useState(0); // 0..7

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);
  const [selectedDirections, setSelectedDirections] = useState<DirectionId[]>(['stage_choreo']);
  const directionId: DirectionId = selectedDirections[0] ?? 'stage_choreo';
  const availableGoals = useMemo(
    () => getGoalsForDirections(selectedDirections),
    [selectedDirections]
  );
  const directionTitle = useMemo(
    () => DIRECTIONS.find((d) => d.id === directionId)?.title ?? '',
    [directionId]
  );
  const [selectedGoals, setSelectedGoals] = useState<string[]>(() =>
    getGoalsForDirections(['stage_choreo']).slice(0, 2)
  );

  useEffect(() => {
    setSelectedGoals((prev) => {
      const valid = prev.filter((g) => availableGoals.includes(g));
      return valid.length > 0 ? valid : availableGoals.slice(0, 2);
    });
  }, [availableGoals]);

  const handleToggleDirection = (id: DirectionId) => {
    hapticSelection();
    setSelectedDirections((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // По умолчанию все 6 навыков НЕ оценены (null) — уровень не присваивается до оценки всех 6!
  const [draftScores, setDraftScores] = useState<Record<SkillId, number | null>>({
    technique: null,
    musicality: null,
    plasticity: null,
    strength: null,
    expression: null,
    improvisation: null,
  });

  // Результат автоматического расчёта уровня (с бэкенда)
  const [evaluation, setEvaluation] = useState<LevelEvaluationResult | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel | null>(null);
  const [pendingManualLevel, setPendingManualLevel] = useState<DifficultyLevel | null>(null);
  const [levelViewMode, setLevelViewMode] = useState<'result' | 'choose' | 'confirm'>('result');

  useEffect(() => {
    const backBtn = window.Telegram?.WebApp?.BackButton;
    if (!backBtn) return;

    if (step === 0) {
      backBtn.hide();
      return;
    }

    const handleTgBack = () => {
      hapticImpact('light');
      if (step === 4) {
        if (levelViewMode === 'confirm') {
          setLevelViewMode('choose');
          return;
        }
        if (levelViewMode === 'choose') {
          setLevelViewMode('result');
          return;
        }
      }
      setStep((s) => Math.max(0, s - 1));
    };

    backBtn.show();
    backBtn.onClick(handleTgBack);
    return () => {
      backBtn.offClick(handleTgBack);
      backBtn.hide();
    };
  }, [step, levelViewMode]);
  const [evaluatingLevel, setEvaluatingLevel] = useState(false);
  const [savingAssessment, setSavingAssessment] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  const [customPathNote, setCustomPathNote] = useState('');
  const [goal12Weeks, setGoal12Weeks] = useState(GOAL_12_WEEKS_TEMPLATES[0]);
  const [videoDeferred, setVideoDeferred] = useState(false);
  const [videoFileName, setVideoFileName] = useState('');
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | undefined>(undefined);
  const [videoLink, setVideoLink] = useState('');
  const [videoComment, setVideoComment] = useState('');
  const [showVideoInputs, setShowVideoInputs] = useState(false);

  const ratedCount = useMemo(
    () => SKILLS.filter((s) => draftScores[s.id] !== null).length,
    [draftScores]
  );
  const allSixRated = ratedCount === 6;

  const completeNumericScores: Record<SkillId, number> = useMemo(
    () => ({
      technique: draftScores.technique ?? 0,
      musicality: draftScores.musicality ?? 0,
      plasticity: draftScores.plasticity ?? 0,
      strength: draftScores.strength ?? 0,
      expression: draftScores.expression ?? 0,
      improvisation: draftScores.improvisation ?? 0,
    }),
    [draftScores]
  );

  const activeLevel: DifficultyLevel =
    selectedLevel ?? evaluation?.calculated_level ?? 1;

  const previewPriorities = useMemo(
    () => calculateSkillPriorities(directionId, completeNumericScores, activeLevel),
    [directionId, completeNumericScores, activeLevel]
  );

  const toggleGoal = (goal: string) => {
    hapticSelection();
    setSelectedGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  const handleRateSkill = (skillId: SkillId, value: number) => {
    if (draftScores[skillId] !== value) {
      hapticSelection();
    }
    setEvalError(null);
    setDraftScores((prev) => ({ ...prev, [skillId]: value }));
  };

  const handleEvaluateLevel = async () => {
    if (!allSixRated) {
      hapticNotification('warning');
      setEvalError(`Оцени все 6 навыков перед расчётом уровня (осталось: ${6 - ratedCount}).`);
      return;
    }

    setEvaluatingLevel(true);
    setEvalError(null);
    const inputs = skillRecordToAssessmentInputs(draftScores);

    try {
      const serverEval = await evaluateLevelOnServer(inputs);
      setEvaluation(serverEval);
      setSelectedLevel(serverEval.calculated_level);
      setPendingManualLevel(null);
      setLevelViewMode('result');
      hapticNotification('success');
      setStep(4);
    } catch {
      // Фолбэк на идентичный локальный модуль при сетевой ошибке
      const localEval = evaluateDancerLevel(inputs);
      if (!localEval.valid) {
        hapticNotification('warning');
        setEvalError(localEval.error);
        setEvaluatingLevel(false);
        return;
      }
      setEvaluation(localEval);
      setSelectedLevel(localEval.calculated_level);
      setPendingManualLevel(null);
      setLevelViewMode('result');
      hapticNotification('success');
      setStep(4);
    } finally {
      setEvaluatingLevel(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoFileName(file.name);
    setVideoPreviewUrl(URL.createObjectURL(file));
    setVideoDeferred(false);
  };

  const finalizeOnboarding = async () => {
    if (!evaluation) return;
    const chosenLevel: DifficultyLevel = selectedLevel ?? evaluation.calculated_level;

    const introVideo = videoDeferred
      ? null
      : {
          title:
            videoFileName ||
            (videoLink ? 'Стартовая диагностика (ссылка)' : 'Стартовое видео-диагностика'),
          sourceType: (videoFileName ? 'file' : videoLink ? 'link' : 'demo') as
            | 'file'
            | 'link'
            | 'demo',
          videoUrl: videoPreviewUrl || videoLink || undefined,
          comment:
            videoComment.trim() ||
            'Стартовое видео-диагностика для проверки куратором и уточнения 12-недельного маршрута.',
        };

    setSavingAssessment(true);
    let serverAssessment: DancerLevelAssessment | undefined;
    let serverHistory: LevelChangeHistoryEntry[] | undefined;

    try {
      const saved = await saveMemberAssessmentOnServer({
        telegramId: user.telegramId,
        displayName: user.firstName,
        inputs: skillRecordToAssessmentInputs(completeNumericScores),
        selected_level: chosenLevel,
      });
      serverAssessment = saved.assessment;
      serverHistory = saved.level_history;
    } catch {
      serverAssessment = buildDancerLevelAssessment(evaluation, chosenLevel);
    } finally {
      setSavingAssessment(false);
    }

    hapticNotification('success');
    onComplete({
      directionId,
      selectedGoals: selectedGoals.length ? selectedGoals : [ONBOARDING_GOALS[0]],
      initialScores: completeNumericScores,
      selectedLevel: chosenLevel,
      levelAssessment: serverAssessment,
      levelHistory: serverHistory,
      goal12Weeks: goal12Weeks.trim() || GOAL_12_WEEKS_TEMPLATES[0],
      introVideo,
    });
  };

  // Точное положение маркера на шкале 0–10 для экрана результата (Step 4)
  const scaleMarkerPercent = evaluation
    ? Math.max(2, Math.min(98, (evaluation.rawAverage / 10) * 100))
    : 0;

  // STEP 0: «OWN YOUR POWER.» — Full-Screen Organic Hero
  if (step === 0) {
    return (
      <WelcomeOrganicStep
        firstName={user.firstName}
        cycleNumber={cycleNumber}
        canCancel={canCancel}
        onCancel={onCancel}
        onStart={() => {
          hapticImpact('medium');
          setStep(1);
        }}
      />
    );
  }

  // STEP 1: «ВЫБЕРИ НАПРАВЛЕНИЕ» (1/7) — Full-Screen Organic Metaball Interface
  if (step === 1) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#080808] sm:bg-[#E8E0DC] sm:p-5">
        <div className="relative flex h-[100dvh] min-h-0 w-full max-w-[440px] flex-col overflow-hidden sm:h-[860px] sm:min-h-[820px] sm:rounded-[36px] sm:shadow-club-floating">
          <DirectionLiquidStep
            selectedDirections={selectedDirections}
            stepIndexLabel="1/7"
            canCancel={canCancel}
            onToggleDirection={handleToggleDirection}
            onBack={() => {
              hapticImpact('light');
              setStep(0);
            }}
            onNext={() => {
              hapticImpact('medium');
              setStep(2);
            }}
            onCancel={onCancel}
            customPathNote={customPathNote}
            onChangeCustomPathNote={(note) => {
              setCustomPathNote(note);
              if (note.trim()) {
                setGoal12Weeks(note);
              }
            }}
          />
        </div>
      </div>
    );
  }

  // STEP 2: «ТВОИ ЦЕЛИ» (2/7) — Инвертированная metaball-композиция с фото-масками и органическими капсулами
  if (step === 2) {
    return (
      <GoalsOrganicStep
        selectedGoals={selectedGoals}
        availableGoals={availableGoals}
        directionTitle={directionTitle}
        stepIndexLabel="2/7"
        canCancel={canCancel}
        onToggleGoal={toggleGoal}
        onBack={() => {
          hapticImpact('light');
          setStep(1);
        }}
        onNext={() => {
          hapticImpact('medium');
          setStep(3);
        }}
        onCancel={onCancel}
      />
    );
  }

  // STEP 3: «ОЦЕНИ СВОЙ УРОВЕНЬ» (3/7) — 6 тактильных жидких шкал 0–10 + строгая проверка всех 6 оценок
  if (step === 3) {
    return (
      <SkillsOrganicStep
        draftScores={draftScores}
        initialScoresOverride={initialScoresOverride}
        ratedCount={ratedCount}
        allSixRated={allSixRated}
        evaluatingLevel={evaluatingLevel}
        evalError={evalError}
        stepIndexLabel="3/7"
        canCancel={canCancel}
        onRateSkill={handleRateSkill}
        onApplyOverride={
          initialScoresOverride
            ? () => {
                hapticSelection();
                setDraftScores({ ...initialScoresOverride });
              }
            : undefined
        }
        onEvaluate={handleEvaluateLevel}
        onBack={() => {
          hapticImpact('light');
          setStep(2);
        }}
        onCancel={onCancel}
      />
    );
  }

  // STEP 4: «ТВОЙ УРОВЕНЬ» (4/7) — НОВИЧОК / СРЕДНИЙ / ПРОФИ + ручной выбор и подтверждение
  if (step === 4 && evaluation) {
    return (
      <LevelOrganicStep
        evaluation={evaluation}
        levelViewMode={levelViewMode}
        pendingManualLevel={pendingManualLevel}
        scaleMarkerPercent={scaleMarkerPercent}
        stepIndexLabel="4/7"
        canCancel={canCancel}
        onConfirmCalculated={() => {
          hapticImpact('medium');
          setSelectedLevel(evaluation.calculated_level);
          setStep(5);
        }}
        onOpenChoose={() => {
          hapticSelection();
          setLevelViewMode('choose');
        }}
        onPickManualLevel={(lvl) => {
          hapticSelection();
          setPendingManualLevel(lvl);
          setLevelViewMode('confirm');
        }}
        onConfirmManualLevel={() => {
          if (!pendingManualLevel) return;
          hapticImpact('medium');
          setSelectedLevel(pendingManualLevel);
          setLevelViewMode('result');
          setStep(5);
        }}
        onBackToResult={() => {
          hapticSelection();
          setLevelViewMode('result');
        }}
        onBackToChoose={() => {
          hapticSelection();
          setLevelViewMode('choose');
        }}
        onBack={() => {
          hapticImpact('light');
          if (levelViewMode === 'confirm') {
            setLevelViewMode('choose');
            return;
          }
          if (levelViewMode === 'choose') {
            setLevelViewMode('result');
            return;
          }
          setStep(3);
        }}
        onCancel={onCancel}
      />
    );
  }

  // STEP 5: «ТВОЯ ЦЕЛЬ НА 12 НЕДЕЛЬ» (5/7) — Вертикальный каскад Hot Pink + редактор цели
  if (step === 5) {
    return (
      <Goal12WeeksOrganicStep
        activeLevel={activeLevel}
        goal12Weeks={goal12Weeks}
        stepIndexLabel="5/7"
        canCancel={canCancel}
        onChangeGoal={setGoal12Weeks}
        onBack={() => {
          hapticImpact('light');
          setStep(4);
        }}
        onNext={() => {
          hapticImpact('medium');
          setStep(6);
        }}
        onCancel={onCancel}
      />
    );
  }

  // STEP 6: «ГОТОВА НАЧАТЬ?» (6/7) — Стартовая диагностика и загрузка видео
  if (step === 6) {
    return (
      <DiagnosticVideoOrganicStep
        curatorName={user.curatorName}
        showVideoInputs={showVideoInputs}
        videoFileName={videoFileName}
        videoPreviewUrl={videoPreviewUrl}
        videoLink={videoLink}
        videoComment={videoComment}
        stepIndexLabel="6/7"
        canCancel={canCancel}
        onToggleVideoInputs={() => {
          hapticSelection();
          setShowVideoInputs((v) => !v);
          setVideoDeferred(false);
        }}
        onFileChange={handleFileChange}
        onChangeVideoLink={(val) => {
          setVideoLink(val);
          setVideoDeferred(false);
        }}
        onChangeVideoComment={setVideoComment}
        onProceedNow={() => {
          hapticImpact('medium');
          setVideoDeferred(false);
          setStep(7);
        }}
        onDeferVideo={() => {
          hapticImpact('medium');
          setVideoDeferred(true);
          setStep(7);
        }}
        onBack={() => {
          hapticImpact('light');
          setStep(5);
        }}
        onCancel={onCancel}
      />
    );
  }

  // STEP 7: «ТЫ В КЛУБЕ!» (7/7) — Финальный fashion-экран подтверждения маршрута
  if (step === 7 && evaluation) {
    return (
      <CompleteOrganicStep
        evaluation={evaluation}
        activeLevel={activeLevel}
        previewPriorities={previewPriorities}
        videoDeferred={videoDeferred}
        savingAssessment={savingAssessment}
        stepIndexLabel="7/7"
        canCancel={canCancel}
        onFinish={finalizeOnboarding}
        onBack={() => {
          hapticImpact('light');
          setStep(6);
        }}
        onCancel={onCancel}
      />
    );
  }

  return null;
};
