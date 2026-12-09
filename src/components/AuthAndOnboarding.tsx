import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { evaluateLevelOnServer, saveMemberAssessmentOnServer } from '../api/levelApi';
import {
  DIRECTION_12W_GOALS,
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
  DanceStatus,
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
import { QualitiesFeelingsStep } from './onboarding/QualitiesFeelingsStep';
import { SkillsOrganicStep } from './onboarding/SkillsOrganicStep';
import { WelcomeOrganicStep } from './onboarding/WelcomeOrganicStep';
import { SketchStar, SketchUnderline } from './Y2KDoodles';
import {
  hapticImpact,
  hapticNotification,
  hapticSelection,
} from '../utils/haptics';
import { validateVideoFileDuration } from '../utils/videoValidation';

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
      <div className="relative flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between overflow-hidden bg-[#111111] text-white sm:min-h-[820px] sm:rounded-[36px] sm:border sm:border-white/10 sm:shadow-club-floating">
        {/* Full-bleed B&W Sunglasses Editorial Photo */}
        <img
          src="/assets/onboarding/welcome_sunglasses.jpg"
          alt="High Heels Club Editorial"
          className="pointer-events-none absolute top-0 right-0 h-[76%] w-full object-cover object-top grayscale contrast-125 opacity-90"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(17,17,17,0.28) 0%, rgba(17,17,17,0.18) 38%, rgba(17,17,17,0.88) 68%, #111111 100%)',
          }}
        />

        {/* Top header */}
        <div className="relative z-10 flex items-start justify-between px-6 pt-safe sm:pt-7">
          <div className="font-display text-[26px] leading-[0.86] uppercase text-white">
            HIGH
            <br />
            HEELS
            <br />
            CLUB
          </div>
          <SketchStar className="h-12 w-12 -mt-1 -mr-1" />
        </div>

        {/* Bottom editorial headline & Telegram entry actions */}
        <div className="relative z-10 px-6 pb-8 pt-24">
          <p className="font-mono text-[10.5px] font-bold tracking-[0.12em] text-[#FCD6E7] uppercase">
            1-Й ЗАКРЫТЫЙ НАБОР · 150 УЧАСТНИЦ · 20.12.2026
          </p>
          <h1 className="font-display mt-2 text-[62px] leading-[0.86] uppercase text-white">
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
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] px-6 text-[15px] font-extrabold text-white shadow-[0_8px_24px_rgba(233,30,120,0.4)] transition-transform hover:bg-[#c91666] active:scale-[0.98]"
              >
                <span>Войти в клуб</span>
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
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#D62868] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#b81f57]"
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
    memberName?: string;
    danceStatus?: DanceStatus;
    directionId: DirectionId;
    selectedGoals: string[];
    selectedQualities?: string[];
    selectedFeelings?: string[];
    initialScores: Record<SkillId, number>;
    selectedLevel: DifficultyLevel;
    levelAssessment?: DancerLevelAssessment;
    levelHistory?: LevelChangeHistoryEntry[];
    goal12Weeks: string;
    introVideo?: {
      title: string;
      sourceType: 'file' | 'link' | 'demo';
      videoUrl?: string;
      durationLabel?: string;
      comment: string;
    } | null;
  }) => void;
}

interface OnboardingDraft {
  step: number;
  memberName: string;
  danceStatus: DanceStatus | null;
  selectedDirections: DirectionId[];
  selectedGoals: string[];
  customGoalText: string;
  selectedQualities: string[];
  customQuality: string;
  selectedFeelings: string[];
  customFeeling: string;
  draftScores: Record<SkillId, number | null>;
  customPathNote: string;
  goal12Weeks: string;
}

function getDraftStorageKey(tgId: string): string {
  return `hhc_onboarding_draft_v1_${tgId}`;
}

function loadDraft(tgId: string): OnboardingDraft | null {
  try {
    const raw = localStorage.getItem(getDraftStorageKey(tgId));
    if (!raw) return null;
    return JSON.parse(raw) as OnboardingDraft;
  } catch {
    return null;
  }
}

/**
 * 9-экранный (Шаг 0 + 1/8..8/8) онбординг HIGH HEELS CLUB с восстановлением черновика (ONB-13)
 */
export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  user,
  cycleNumber,
  initialScoresOverride,
  canCancel = false,
  onCancel,
  onComplete,
}) => {
  const initialDraft = useMemo(() => loadDraft(user.telegramId), [user.telegramId]);

  const [step, setStep] = useState<number>(() => {
    const savedStep = initialDraft?.step ?? 0;
    // Не восстанавливаем прямо на шаги 5..8, где нужен пересчитанный evaluation (возвращаем максимум на шаг 4 шкал или 0..4)
    return savedStep > 4 ? 4 : Math.max(0, savedStep);
  });

  const [memberName, setMemberName] = useState<string>(
    () => initialDraft?.memberName ?? user.firstName ?? ''
  );
  const [danceStatus, setDanceStatus] = useState<DanceStatus | null>(
    () => initialDraft?.danceStatus ?? null
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const [selectedDirections, setSelectedDirections] = useState<DirectionId[]>(
    () => initialDraft?.selectedDirections ?? ['artist']
  );
  const directionId: DirectionId = selectedDirections[0] ?? 'artist';
  const availableGoals = useMemo(
    () => getGoalsForDirections(selectedDirections),
    [selectedDirections]
  );
  const directionTitle = useMemo(
    () => DIRECTIONS.find((d) => d.id === directionId)?.title ?? '',
    [directionId]
  );
  const [selectedGoals, setSelectedGoals] = useState<string[]>(
    () => initialDraft?.selectedGoals ?? getGoalsForDirections(['artist']).slice(0, 2)
  );
  const [customGoalText, setCustomGoalText] = useState<string>(
    () => initialDraft?.customGoalText ?? ''
  );

  const [selectedQualities, setSelectedQualities] = useState<string[]>(
    () => initialDraft?.selectedQualities ?? ['Пластика и текучесть', 'Сценическая подача']
  );
  const [customQuality, setCustomQuality] = useState<string>(
    () => initialDraft?.customQuality ?? ''
  );
  const [selectedFeelings, setSelectedFeelings] = useState<string[]>(
    () => initialDraft?.selectedFeelings ?? ['Уверенность перед камерой']
  );
  const [customFeeling, setCustomFeeling] = useState<string>(
    () => initialDraft?.customFeeling ?? ''
  );

  const [customPathNote, setCustomPathNote] = useState<string>(
    () => initialDraft?.customPathNote ?? ''
  );
  const [goal12Weeks, setGoal12Weeks] = useState<string>(
    () => initialDraft?.goal12Weeks ?? GOAL_12_WEEKS_TEMPLATES[0]
  );

  useEffect(() => {
    setSelectedGoals((prev) => {
      const valid = prev.filter((g) => availableGoals.includes(g));
      return valid.length > 0 ? valid : availableGoals.slice(0, 2);
    });
    const roleDefault12w = DIRECTION_12W_GOALS[directionId]?.[0]?.title;
    if (roleDefault12w && !initialDraft?.goal12Weeks) {
      setGoal12Weeks(roleDefault12w);
    }
  }, [availableGoals, directionId, initialDraft?.goal12Weeks]);

  const handleToggleDirection = (id: DirectionId) => {
    hapticSelection();
    setSelectedDirections((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // По умолчанию все 6 навыков НЕ оценены (null) — уровень не присваивается до оценки всех 6!
  const [draftScores, setDraftScores] = useState<Record<SkillId, number | null>>(
    () =>
      initialDraft?.draftScores ?? {
        technique: null,
        musicality: null,
        plasticity: null,
        strength: null,
        expression: null,
        improvisation: null,
      }
  );

  // ONB-13: Автосохранение черновика анкеты в localStorage
  useEffect(() => {
    const draft: OnboardingDraft = {
      step,
      memberName,
      danceStatus,
      selectedDirections,
      selectedGoals,
      customGoalText,
      selectedQualities,
      customQuality,
      selectedFeelings,
      customFeeling,
      draftScores,
      customPathNote,
      goal12Weeks,
    };
    try {
      localStorage.setItem(getDraftStorageKey(user.telegramId), JSON.stringify(draft));
    } catch {
      // ignore quota errors
    }
  }, [
    user.telegramId,
    step,
    memberName,
    danceStatus,
    selectedDirections,
    selectedGoals,
    customGoalText,
    selectedQualities,
    customQuality,
    selectedFeelings,
    customFeeling,
    draftScores,
    customPathNote,
    goal12Weeks,
  ]);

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
      if (step === 5) {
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

  const [videoDeferred, setVideoDeferred] = useState(false);
  const [videoFileName, setVideoFileName] = useState('');
  const [videoDurationLabel, setVideoDurationLabel] = useState<string | undefined>(undefined);
  const [videoError, setVideoError] = useState<string | null>(null);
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

  const toggleQuality = (item: string) => {
    hapticSelection();
    setSelectedQualities((prev) => {
      if (prev.includes(item)) return prev.filter((x) => x !== item);
      if (prev.length >= 3) return prev;
      return [...prev, item];
    });
  };

  const toggleFeeling = (item: string) => {
    hapticSelection();
    setSelectedFeelings((prev) => {
      if (prev.includes(item)) return prev.filter((x) => x !== item);
      if (prev.length >= 3) return prev;
      return [...prev, item];
    });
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
      setStep(5);
    } catch {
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
      setStep(5);
    } finally {
      setEvaluatingLevel(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoError(null);
    const check = await validateVideoFileDuration(file);
    if (!check.valid) {
      hapticNotification('warning');
      setVideoError(check.error || 'Видео превышает допустимую длительность.');
      setVideoFileName('');
      setVideoPreviewUrl(undefined);
      setVideoDurationLabel(undefined);
      return;
    }
    setVideoFileName(file.name);
    setVideoDurationLabel(check.durationLabel);
    setVideoPreviewUrl(URL.createObjectURL(file));
    setVideoDeferred(false);
  };

  const allChosenGoals = useMemo(() => {
    const combined = [...selectedGoals];
    if (customGoalText.trim()) combined.push(customGoalText.trim());
    return combined;
  }, [selectedGoals, customGoalText]);

  const allChosenQualities = useMemo(() => {
    const combined = [...selectedQualities];
    if (customQuality.trim()) combined.push(customQuality.trim());
    return combined;
  }, [selectedQualities, customQuality]);

  const allChosenFeelings = useMemo(() => {
    const combined = [...selectedFeelings];
    if (customFeeling.trim()) combined.push(customFeeling.trim());
    return combined;
  }, [selectedFeelings, customFeeling]);

  const finalizeOnboarding = async () => {
    if (!evaluation) return;
    const chosenLevel: DifficultyLevel = selectedLevel ?? evaluation.calculated_level;

    const introVideo = videoDeferred
      ? null
      : {
          title:
            videoFileName ||
            (videoLink ? 'Точка А · Диагностика (ссылка)' : 'Точка А · Стартовое видео-диагностика'),
          sourceType: (videoFileName ? 'file' : videoLink ? 'link' : 'demo') as
            | 'file'
            | 'link'
            | 'demo',
          videoUrl: videoPreviewUrl || videoLink || undefined,
          durationLabel: videoDurationLabel || '01:15',
          comment:
            videoComment.trim() ||
            'Стартовое видео Точки А для оценки куратором и уточнения маршрута.',
        };

    setSavingAssessment(true);
    let serverAssessment: DancerLevelAssessment | undefined;
    let serverHistory: LevelChangeHistoryEntry[] | undefined;

    try {
      const saved = await saveMemberAssessmentOnServer({
        telegramId: user.telegramId,
        displayName: memberName.trim() || user.firstName,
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

    try {
      localStorage.removeItem(getDraftStorageKey(user.telegramId));
    } catch {
      // ignore
    }

    hapticNotification('success');
    onComplete({
      memberName: memberName.trim() || user.firstName,
      danceStatus: danceStatus ?? 'continuing',
      directionId,
      selectedGoals: allChosenGoals.length ? allChosenGoals : [ONBOARDING_GOALS[0]],
      selectedQualities: allChosenQualities,
      selectedFeelings: allChosenFeelings,
      initialScores: completeNumericScores,
      selectedLevel: chosenLevel,
      levelAssessment: serverAssessment,
      levelHistory: serverHistory,
      goal12Weeks: goal12Weeks.trim() || GOAL_12_WEEKS_TEMPLATES[0],
      introVideo,
    });
  };

  const scaleMarkerPercent = evaluation
    ? Math.max(2, Math.min(98, (evaluation.rawAverage / 10) * 100))
    : 0;

  // STEP 0: Имя + текущий статус в танцах (ONB-02)
  if (step === 0) {
    return (
      <WelcomeOrganicStep
        memberName={memberName}
        danceStatus={danceStatus}
        cycleNumber={cycleNumber}
        canCancel={canCancel}
        onChangeName={setMemberName}
        onSelectStatus={setDanceStatus}
        onCancel={onCancel}
        onStart={() => {
          hapticImpact('medium');
          setStep(1);
        }}
      />
    );
  }

  // STEP 1: «КЕМ ТЫ ХОЧЕШЬ СТАТЬ В ТАНЦЕ?» (1/8)
  if (step === 1) {
    return (
      <DirectionLiquidStep
        selectedDirections={selectedDirections}
        stepIndexLabel="1/8"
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
    );
  }

  // STEP 2: «ТВОИ ЦЕЛИ» (2/8) — зависят от направления (ONB-04)
  if (step === 2) {
    return (
      <GoalsOrganicStep
        selectedGoals={selectedGoals}
        availableGoals={availableGoals}
        customGoalText={customGoalText}
        directionTitle={directionTitle}
        stepIndexLabel="2/8"
        canCancel={canCancel}
        onToggleGoal={toggleGoal}
        onChangeCustomGoal={setCustomGoalText}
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

  // STEP 3: «КАЧЕСТВА И ОЩУЩЕНИЯ» (3/8) — ONB-05 & ONB-06
  if (step === 3) {
    return (
      <QualitiesFeelingsStep
        selectedQualities={selectedQualities}
        customQuality={customQuality}
        selectedFeelings={selectedFeelings}
        customFeeling={customFeeling}
        stepIndexLabel="3/8"
        canCancel={canCancel}
        onToggleQuality={toggleQuality}
        onChangeCustomQuality={setCustomQuality}
        onToggleFeeling={toggleFeeling}
        onChangeCustomFeeling={setCustomFeeling}
        onBack={() => {
          hapticImpact('light');
          setStep(2);
        }}
        onNext={() => {
          hapticImpact('medium');
          setStep(4);
        }}
        onCancel={onCancel}
      />
    );
  }

  // STEP 4: «ОЦЕНИ 6 НАВЫКОВ» (4/8) — ONB-08
  if (step === 4) {
    return (
      <SkillsOrganicStep
        draftScores={draftScores}
        initialScoresOverride={initialScoresOverride}
        ratedCount={ratedCount}
        allSixRated={allSixRated}
        evaluatingLevel={evaluatingLevel}
        evalError={evalError}
        stepIndexLabel="4/8"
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
          setStep(3);
        }}
        onCancel={onCancel}
      />
    );
  }

  // STEP 5: «ТВОЙ УРОВЕНЬ» (5/8)
  if (step === 5 && evaluation) {
    return (
      <LevelOrganicStep
        evaluation={evaluation}
        levelViewMode={levelViewMode}
        pendingManualLevel={pendingManualLevel}
        scaleMarkerPercent={scaleMarkerPercent}
        stepIndexLabel="5/8"
        canCancel={canCancel}
        onConfirmCalculated={() => {
          hapticImpact('medium');
          setSelectedLevel(evaluation.calculated_level);
          setStep(6);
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
          setStep(6);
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
          setStep(4);
        }}
        onCancel={onCancel}
      />
    );
  }

  // STEP 6: «ТВОЯ ЦЕЛЬ НА 12 НЕДЕЛЬ + РЕЗЮМЕ» (6/8) — ONB-07, ONB-09, ONB-10
  if (step === 6) {
    return (
      <Goal12WeeksOrganicStep
        memberName={memberName}
        danceStatus={danceStatus}
        directionId={directionId}
        selectedGoals={allChosenGoals}
        selectedQualities={allChosenQualities}
        selectedFeelings={allChosenFeelings}
        activeLevel={activeLevel}
        goal12Weeks={goal12Weeks}
        stepIndexLabel="6/8"
        canCancel={canCancel}
        onChangeGoal={setGoal12Weeks}
        onJumpToStep={(target) => {
          hapticSelection();
          setStep(target);
        }}
        onBack={() => {
          hapticImpact('light');
          setStep(5);
        }}
        onNext={() => {
          hapticImpact('medium');
          setStep(7);
        }}
        onCancel={onCancel}
      />
    );
  }

  // STEP 7: «СТАРТОВАЯ ДИАГНОСТИКА ТОЧКИ А» (7/8) — TASK-02
  if (step === 7) {
    return (
      <DiagnosticVideoOrganicStep
        curatorName={user.curatorName}
        showVideoInputs={showVideoInputs}
        videoFileName={videoFileName}
        videoDurationLabel={videoDurationLabel}
        videoError={videoError}
        videoPreviewUrl={videoPreviewUrl}
        videoLink={videoLink}
        videoComment={videoComment}
        stepIndexLabel="7/8"
        canCancel={canCancel}
        onToggleVideoInputs={() => {
          hapticSelection();
          setShowVideoInputs((v) => !v);
          setVideoDeferred(false);
        }}
        onFileChange={handleFileChange}
        onChangeVideoLink={(val) => {
          setVideoLink(val);
          setVideoError(null);
          setVideoDeferred(false);
        }}
        onChangeVideoComment={setVideoComment}
        onProceedNow={() => {
          hapticImpact('medium');
          setVideoDeferred(false);
          setStep(8);
        }}
        onDeferVideo={() => {
          hapticImpact('medium');
          setVideoDeferred(true);
          setStep(8);
        }}
        onBack={() => {
          hapticImpact('light');
          setStep(6);
        }}
        onCancel={onCancel}
      />
    );
  }

  // STEP 8: «ТЫ В КЛУБЕ!» (8/8)
  if (step === 8 && evaluation) {
    return (
      <CompleteOrganicStep
        evaluation={evaluation}
        activeLevel={activeLevel}
        previewPriorities={previewPriorities}
        videoDeferred={videoDeferred}
        savingAssessment={savingAssessment}
        stepIndexLabel="8/8"
        canCancel={canCancel}
        onFinish={finalizeOnboarding}
        onBack={() => {
          hapticImpact('light');
          setStep(7);
        }}
        onCancel={onCancel}
      />
    );
  }

  return null;
};
