import { useCallback, useEffect, useRef, useState } from 'react';
import type { AdminLessonEntry } from '../../api/_adminStore.d.ts';
import {
  fetchMemberChatLinksApi,
  fetchPublishedLessonsApi,
  syncMemberProfileApi,
} from '../api/adminApi';
import { ensureMemberSession, fetchMemberAssessment } from '../api/levelApi';
import { trackMetricEvent } from '../api/metricsApi';
import {
  claimSubscriptionByEmailApi,
  createGetCourseCheckoutApi,
  fetchServerSubscription,
  type ServerSubscriptionState,
} from '../api/subscriptionApi';
import {
  createSubmissionOnServer,
  fetchSubmissionsFromServer,
  updateSubmissionOnServer,
} from '../api/videoUploadApi';
import {
  CURATORS_BY_LEVEL,
  SINGLE_TARIFF_LABEL,
} from '../data/clubContent';
import { CLUB_GOALS, normalizeDanceStatus, normalizeDirectionId } from '../data/lessons';
import {
  buildDancerLevelAssessment,
  DANCER_LEVELS,
  evaluateDancerLevel,
  skillRecordToAssessmentInputs,
} from '../engine/levelEngine';
import {
  generatePersonalRoute,
  parseLessonSlotId,
  resolveEffectiveSkillScores,
} from '../engine/routeEngine';
import {
  CuratorRouteOverride,
  CuratorStructuredFeedback,
  DancerLevelAssessment,
  DanceStatus,
  DifficultyLevel,
  DirectionId,
  ExpertSkillScores,
  Lesson,
  LevelChangeHistoryEntry,
  LevelChangeSource,
  MemberState,
  OnboardingData,
  PracticeSubmission,
  SkillId,
  SubscriptionStatus,
  SupportPreference,
  TabId,
  TelegramUserProfile,
} from '../types/club';

const STORAGE_PREFIX = 'hhc_miniapp_state_v1_';
const ACTIVE_USER_KEY = 'hhc_miniapp_active_tg_id';

const DEFAULT_APP_OPEN_DATE = '2027-01-04';
const DEFAULT_APP_OPEN_ISO = '2027-01-04T00:00:00+03:00';
const DEFAULT_APP_OPEN_LABEL = '4 января';
const DEFAULT_LESSONS_START_DATE = '2027-01-11';
const DEFAULT_LESSONS_START_ISO = '2027-01-11T00:00:00+03:00';
const DEFAULT_LESSONS_START_LABEL = '11 января';

function getDefaultCohortState(nowMs = Date.now()) {
  return {
    appOpenDate: DEFAULT_APP_OPEN_DATE,
    appOpenIso: DEFAULT_APP_OPEN_ISO,
    appOpenLabel: DEFAULT_APP_OPEN_LABEL,
    lessonsStartDate: DEFAULT_LESSONS_START_DATE,
    lessonsStartLabel: DEFAULT_LESSONS_START_LABEL,
    billingStartDate: DEFAULT_LESSONS_START_DATE,
    billingStartLabel: DEFAULT_LESSONS_START_LABEL,
    cohortStartDate: DEFAULT_LESSONS_START_DATE,
    cohortStartLabel: DEFAULT_LESSONS_START_LABEL,
    isAppLocked: nowMs < Date.parse(DEFAULT_APP_OPEN_ISO),
    isPreLaunch: nowMs < Date.parse(DEFAULT_LESSONS_START_ISO),
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        platform?: string;
        ready: () => void;
        expand: () => void;
        disableVerticalSwipes?: () => void;
        isVerticalSwipesEnabled?: boolean;
        isFullscreen?: boolean;
        safeAreaInset?: { top: number; bottom: number; left: number; right: number };
        contentSafeAreaInset?: { top: number; bottom: number; left: number; right: number };
        onEvent?: (eventType: string, callback: () => void) => void;
        offEvent?: (eventType: string, callback: () => void) => void;
        BackButton?: {
          show: () => void;
          hide: () => void;
          onClick: (cb: () => void) => void;
          offClick: (cb: () => void) => void;
        };
        setHeaderColor?: (color: string) => void;
        setBackgroundColor?: (color: string) => void;
        openLink?: (url: string) => void;
        openTelegramLink?: (url: string) => void;
        initData?: string;
        HapticFeedback?: {
          impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
          notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
          selectionChanged: () => void;
        };
        initDataUnsafe?: {
          start_param?: string;
          user?: {
            id: number;
            first_name: string;
            last_name?: string;
            username?: string;
            photo_url?: string;
          };
        };
      };
    };
  }
}

export function getTelegramDetectedUser(): TelegramUserProfile | null {
  if (typeof window === 'undefined') return null;
  const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
  if (!tgUser) return null;

  return {
    telegramId: `tg_${tgUser.id}`,
    username: tgUser.username ? `@${tgUser.username}` : `@member_${tgUser.id}`,
    firstName: tgUser.first_name || 'Участница',
    lastName: tgUser.last_name || '',
    photoUrl: tgUser.photo_url || undefined,
    cohortNumber: 1,
    cohortTotal: 150,
    launchDateLabel: '11 января 2027',
    tariffLabel: SINGLE_TARIFF_LABEL,
    subscriptionStatus: 'none',
    subscriptionValidUntil: 'Проверяем доступ...',
    ...getDefaultCohortState(),
    curatorName: 'Куратор клуба',
    curatorHandle: '',
    curatorGroupLabel: '',
    curatorChatLink: 'https://t.me/kkulakova_bot',
    communityChatLink: 'https://t.me/+TysMDnO3WbozOGMy',
  };
}

function createFallbackAssessment(
  scores: Record<SkillId, number>,
  selectedLevel?: DifficultyLevel,
  updatedAtIso?: string
): DancerLevelAssessment {
  const evalRes = evaluateDancerLevel(skillRecordToAssessmentInputs(scores));
  if (evalRes.valid) {
    return buildDancerLevelAssessment(evalRes, selectedLevel, updatedAtIso);
  }
  const fallbackEval = evaluateDancerLevel({
    skill_technique: 3,
    skill_musicality: 5,
    skill_plasticity: 4,
    skill_strength: 3,
    skill_emotions: 5,
    skill_improvisation: 4,
  });
  if (!fallbackEval.valid) {
    throw new Error('Unexpected fallback evaluation failure');
  }
  return buildDancerLevelAssessment(fallbackEval, selectedLevel, updatedAtIso);
}

function buildEmptyMemberState(user: TelegramUserProfile): MemberState {
  return {
    isAuthenticated: true,
    user,
    onboarding: null,
    route: null,
    confirmedScores: {
      technique: 0,
      musicality: 0,
      plasticity: 0,
      strength: 0,
      expression: 0,
      improvisation: 0,
    },
    levelHistory: [],
    watchedLessonIds: [],
    lessonWatchMetrics: {},
    savedLessonIds: [],
    savedMoodboardIds: [],
    bookedEventIds: [],
    submissions: [],
    notifications: [],
    curatorMessages: [],
    completedCycles: [],
    posts: [],
  };
}

const UNAUTHENTICATED_STATE: MemberState = {
  isAuthenticated: false,
  user: null,
  onboarding: null,
  route: null,
  confirmedScores: {
    technique: 0,
    musicality: 0,
    plasticity: 0,
    strength: 0,
    expression: 0,
    improvisation: 0,
  },
  levelHistory: [],
  watchedLessonIds: [],
  lessonWatchMetrics: {},
  savedLessonIds: [],
  savedMoodboardIds: [],
  bookedEventIds: [],
  submissions: [],
  notifications: [],
  curatorMessages: [],
  completedCycles: [],
  posts: [],
};

function migrateTabId(raw?: string): TabId | undefined {
  if (!raw) return undefined;
  if (raw === 'schedule') return 'route';
  if (raw === 'community' || raw === 'explore') return 'club';
  if (
    raw === 'home' ||
    raw === 'route' ||
    raw === 'lessons' ||
    raw === 'club' ||
    raw === 'profile'
  ) {
    return raw;
  }
  return 'home';
}

function migrateLoadedState(parsed: MemberState): MemberState {
  const next: MemberState = {
    ...parsed,
    user: parsed.user
      ? {
          ...parsed.user,
          tariffLabel: parsed.user.tariffLabel || SINGLE_TARIFF_LABEL,
          supportUrl:
            parsed.user.supportUrl === 'https://t.me/highheelsclub_support'
              ? 'https://t.me/kkulakova_bot'
              : parsed.user.supportUrl,
          curatorChatLink:
            parsed.user.curatorChatLink === 'https://t.me/highheelsclub_support'
              ? 'https://t.me/kkulakova_bot'
              : parsed.user.curatorChatLink,
          communityChatLink:
            !parsed.user.communityChatLink ||
            parsed.user.communityChatLink === 'https://t.me/highheelsclub_cohort1'
              ? 'https://t.me/+TysMDnO3WbozOGMy'
              : parsed.user.communityChatLink,
        }
      : null,
    lessonWatchMetrics:
      parsed.lessonWatchMetrics && typeof parsed.lessonWatchMetrics === 'object'
        ? parsed.lessonWatchMetrics
        : {},
    levelHistory: Array.isArray(parsed.levelHistory) ? parsed.levelHistory : [],
    notifications: Array.isArray(parsed.notifications)
      ? parsed.notifications.map((n) => ({
          ...n,
          targetTab: migrateTabId(n.targetTab),
        }))
      : [],
  };

  if (next.onboarding) {
    const normalizedDir = normalizeDirectionId(next.onboarding.directionId);
    const normalizedSecondary = next.onboarding.secondaryDirectionId
      ? normalizeDirectionId(next.onboarding.secondaryDirectionId)
      : next.onboarding.secondaryDirectionId;
    const normalizedStatus = normalizeDanceStatus(next.onboarding.danceStatus) ?? 'continuing_dancer';
    next.onboarding = {
      ...next.onboarding,
      directionId: normalizedDir,
      secondaryDirectionId: normalizedSecondary,
      danceStatus: normalizedStatus,
      levelAssessment:
        next.onboarding.levelAssessment ?? createFallbackAssessment(next.onboarding.initialScores),
    };
  }

  if (next.route && next.onboarding) {
    const needsMonthlyUpgrade =
      !next.route.baseLevel ||
      !Array.isArray(next.route.strongestSkills) ||
      next.route.weeks.length !== 4 ||
      next.route.weeks?.[3]?.isCheckpointWeek !== true ||
      !next.route.methodologyStatus;

    if (needsMonthlyUpgrade) {
      next.route = generatePersonalRoute({
        directionId: next.onboarding.directionId,
        primaryGoalId: next.onboarding.primaryGoalId,
        primaryGoal: next.onboarding.primaryGoal ?? next.onboarding.goal12Weeks,
        selectedWishes: next.onboarding.selectedQualities,
        scores: next.onboarding.initialScores,
        selectedLevel: next.onboarding.levelAssessment.selected_level,
        cycleNumber: next.route.cycleNumber,
        startedAt: next.route.startedAt,
        currentWeek: Math.min(4, Math.max(1, next.route.currentWeek || 1)),
        isPreliminary: next.route.isPreliminary,
        curatorDiagnosticScores: next.route.curatorDiagnosticScores,
        pointBScores: next.route.pointBScores,
        curatorOverride: next.route.curatorOverride,
      });
    }
  }
  return next;
}

function loadStateByTelegramId(tgId: string): MemberState | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${tgId}`);
    if (!raw) return null;
    return migrateLoadedState(JSON.parse(raw) as MemberState);
  } catch {
    return null;
  }
}

function saveState(state: MemberState) {
  if (!state.isAuthenticated || !state.user) return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${state.user.telegramId}`, JSON.stringify(state));
    localStorage.setItem(ACTIVE_USER_KEY, state.user.telegramId);
  } catch {
    // ignore storage quota errors
  }
}

function formatNowRu(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `Сегодня, ${hh}:${mm}`;
}

function applyServerSubscriptionToUser(
  user: TelegramUserProfile,
  sub: ServerSubscriptionState
): TelegramUserProfile {
  return {
    ...user,
    subscriptionStatus: sub.subscriptionStatus,
    subscriptionValidUntil: sub.accessUntilLabel || sub.paidUntilLabel || user.subscriptionValidUntil,
    paidPeriodStartIso: sub.paidPeriodStartIso ?? user.paidPeriodStartIso,
    paidUntilIso: sub.paidUntilIso ?? user.paidUntilIso,
    accessUntilIso: sub.accessUntilIso ?? sub.paidUntilIso ?? user.accessUntilIso,
    nextBillingIso: sub.nextBillingIso ?? user.nextBillingIso,
    autoRenewStatus: sub.autoRenewStatus ?? user.autoRenewStatus ?? 'unknown',
    graceUntilLabel: sub.graceUntilLabel ?? undefined,
    email: sub.email ?? user.email,
    gcUserId: sub.gcUserId ?? user.gcUserId,
    checkoutUrl: sub.checkoutUrl || user.checkoutUrl,
    apiCheckoutEnabled: Boolean(sub.apiCheckoutEnabled),
    supportUrl: sub.supportUrl || user.supportUrl,
    manageSubscriptionUrl: sub.manageSubscriptionUrl || user.manageSubscriptionUrl,
    appOpenDate: sub.appOpenDate || user.appOpenDate || DEFAULT_APP_OPEN_DATE,
    appOpenIso: sub.appOpenIso || user.appOpenIso || DEFAULT_APP_OPEN_ISO,
    appOpenLabel: sub.appOpenLabel || user.appOpenLabel || DEFAULT_APP_OPEN_LABEL,
    lessonsStartDate: sub.lessonsStartDate || user.lessonsStartDate || DEFAULT_LESSONS_START_DATE,
    lessonsStartLabel: sub.lessonsStartLabel || user.lessonsStartLabel || DEFAULT_LESSONS_START_LABEL,
    billingStartDate: sub.billingStartDate || user.billingStartDate || DEFAULT_LESSONS_START_DATE,
    billingStartLabel: sub.billingStartLabel || user.billingStartLabel || DEFAULT_LESSONS_START_LABEL,
    cohortStartDate: sub.cohortStartDate,
    cohortStartLabel: sub.cohortStartLabel,
    isAppLocked: typeof sub.isAppLocked === 'boolean' ? sub.isAppLocked : user.isAppLocked,
    isPreLaunch: sub.isPreLaunch,
    subscriptionEnforced: sub.enforced,
    staffRole: sub.staffRole ?? user.staffRole ?? 'member',
    studentTestAccessEnabled:
      typeof sub.studentTestAccessEnabled === 'boolean'
        ? sub.studentTestAccessEnabled
        : user.studentTestAccessEnabled,
    manualAccessGranted:
      typeof sub.manualAccessGranted === 'boolean'
        ? sub.manualAccessGranted
        : user.manualAccessGranted,
  };
}

export function useClubStore() {
  const [state, setState] = useState<MemberState>(() => {
    if (typeof window === 'undefined') return UNAUTHENTICATED_STATE;

    // 1. Проверяем реальный Telegram WebApp user
    const detectedTg = getTelegramDetectedUser();
    if (detectedTg) {
      const saved = loadStateByTelegramId(detectedTg.telegramId);
      if (saved) {
        if (saved.user) {
          const cohortDefaults = getDefaultCohortState();
          const needsCohortSync = typeof saved.user.isAppLocked !== 'boolean';
          const needsPhotoSync = Boolean(
            detectedTg.photoUrl && saved.user.photoUrl !== detectedTg.photoUrl
          );
          if (needsCohortSync || needsPhotoSync) {
            const synced: MemberState = {
              ...saved,
              user: {
                ...cohortDefaults,
                ...saved.user,
                photoUrl: detectedTg.photoUrl || saved.user.photoUrl,
              },
            };
            saveState(synced);
            return synced;
          }
        }
        return saved;
      }
      const fresh = buildEmptyMemberState(detectedTg);
      saveState(fresh);
      return fresh;
    }

    // 2. Проверяем сохранённую сессию в браузере (исключая старый демо-профиль tg_8492014)
    const lastId = localStorage.getItem(ACTIVE_USER_KEY);
    if (lastId === 'tg_8492014') {
      localStorage.removeItem(ACTIVE_USER_KEY);
      localStorage.removeItem(`${STORAGE_PREFIX}tg_8492014`);
    } else if (lastId) {
      const saved = loadStateByTelegramId(lastId);
      if (saved) {
        if (saved.user && typeof saved.user.isAppLocked !== 'boolean') {
          const synced: MemberState = {
            ...saved,
            user: {
              ...getDefaultCohortState(),
              ...saved.user,
            },
          };
          saveState(synced);
          return synced;
        }
        return saved;
      }
    }

    // 3. Без Telegram-сессии показываем чистый экран входа (без демо-данных)
    return UNAUTHENTICATED_STATE;
  });

  // Инициализация Telegram WebApp SDK и синхронизация fullscreen safe-area отступов
  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (!tg) return;

    tg.ready();
    tg.expand();
    const isMobileTg =
      !tg.platform || tg.platform === 'ios' || tg.platform === 'android';
    if (isMobileTg) {
      tg.disableVerticalSwipes?.();
    }
    tg.setHeaderColor?.('#FAF8F6');
    tg.setBackgroundColor?.('#FAF8F6');

    const syncSafeAreas = () => {
      const safeTop = tg.safeAreaInset?.top ?? 0;
      const rawContentTop = tg.contentSafeAreaInset?.top ?? 0;
      const contentTop = rawContentTop > 0 ? rawContentTop : tg.isFullscreen ? 54 : 0;

      const safeBottom = tg.safeAreaInset?.bottom ?? 0;
      const contentBottom = tg.contentSafeAreaInset?.bottom ?? 0;
      const totalBottom = safeBottom + contentBottom;

      const root = document.documentElement;
      const rootStyle = root.style;

      root.dataset.tgFullscreen = tg.isFullscreen ? 'true' : 'false';

      if (safeTop > 0) {
        rootStyle.setProperty('--hhc-status-top', `${safeTop}px`);
      } else {
        rootStyle.removeProperty('--hhc-status-top');
      }

      if (safeTop > 0 || contentTop > 0) {
        rootStyle.setProperty(
          '--hhc-top-inset',
          `calc(max(env(safe-area-inset-top, 0px), ${safeTop}px) + ${contentTop}px)`
        );
      } else {
        rootStyle.removeProperty('--hhc-top-inset');
      }

      if (totalBottom > 0) {
        rootStyle.setProperty('--hhc-bottom-inset', `${totalBottom}px`);
      } else {
        rootStyle.removeProperty('--hhc-bottom-inset');
      }
    };

    syncSafeAreas();
    const delayedSync = window.setTimeout(syncSafeAreas, 250);
    tg.onEvent?.('safeAreaChanged', syncSafeAreas);
    tg.onEvent?.('contentSafeAreaChanged', syncSafeAreas);
    tg.onEvent?.('fullscreenChanged', syncSafeAreas);
    tg.onEvent?.('viewportChanged', syncSafeAreas);

    return () => {
      window.clearTimeout(delayedSync);
      tg.offEvent?.('safeAreaChanged', syncSafeAreas);
      tg.offEvent?.('contentSafeAreaChanged', syncSafeAreas);
      tg.offEvent?.('fullscreenChanged', syncSafeAreas);
      tg.offEvent?.('viewportChanged', syncSafeAreas);
    };
  }, []);

  // Автосохранение при каждом изменении
  useEffect(() => {
    if (state.isAuthenticated && state.user) {
      saveState(state);
    }
  }, [state]);

  // Синхронизация сессии, подписки GetCourse и оценки уровня с backend
  const activeTelegramId = state.user?.telegramId;
  const activeDisplayName = state.user?.firstName;
  useEffect(() => {
    if (!activeTelegramId || !activeDisplayName) return;
    let cancelled = false;
    (async () => {
      const [, remoteSub, remoteSubmissions] = await Promise.all([
        ensureMemberSession(activeTelegramId, activeDisplayName),
        fetchServerSubscription(activeTelegramId),
        fetchSubmissionsFromServer({ scope: 'member', telegramId: activeTelegramId }),
      ]);
      if (!cancelled && (remoteSub || remoteSubmissions)) {
        setState((prev) => {
          if (!prev.user || prev.user.telegramId !== activeTelegramId) return prev;
          let nextSubmissions = prev.submissions;
          if (remoteSubmissions && remoteSubmissions.length > 0) {
            const byId = new Map<string, PracticeSubmission>();
            prev.submissions.forEach((s) => byId.set(s.id, s));
            remoteSubmissions.forEach((rs) => {
              const existing = byId.get(rs.id);
              byId.set(rs.id, {
                ...existing,
                ...rs,
                videoUrl: rs.kinescopePlayUrl || rs.kinescopeEmbedUrl || rs.videoUrl || existing?.videoUrl,
              });
            });
            nextSubmissions = Array.from(byId.values());
          }
          return {
            ...prev,
            user: remoteSub ? applyServerSubscriptionToUser(prev.user, remoteSub) : prev.user,
            submissions: nextSubmissions,
          };
        });
      }
      const remote = await fetchMemberAssessment(activeTelegramId, activeDisplayName);
      if (cancelled || !remote) return;
      setState((prev) => {
        if (!prev.onboarding || !prev.user || prev.user.telegramId !== activeTelegramId) {
          return prev;
        }
        const sameTimestamp =
          prev.onboarding.levelAssessment.level_updated_at === remote.assessment.level_updated_at &&
          prev.levelHistory.length === remote.level_history.length;
        if (sameTimestamp) return prev;

        const refreshedRoute = prev.route
          ? generatePersonalRoute({
              directionId: prev.onboarding.directionId,
              scores: prev.confirmedScores,
              selectedLevel: remote.assessment.selected_level,
              cycleNumber: prev.route.cycleNumber,
              startedAt: prev.route.startedAt,
              currentWeek: prev.route.currentWeek,
              curatorOverride: prev.route.curatorOverride,
            })
          : null;

        return {
          ...prev,
          onboarding: {
            ...prev.onboarding,
            levelAssessment: remote.assessment,
          },
          levelHistory: remote.level_history,
          route: refreshedRoute,
        };
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTelegramId, activeDisplayName]);

  // Повторный вход без демо-данных
  const loginAsReturningMember = useCallback(() => {
    setState(UNAUTHENTICATED_STATE);
  }, []);

  // Вход как новая участница через Telegram / браузер
  const loginAsNewMember = useCallback((customName?: string, customHandle?: string) => {
    const cleanName = (customName || '').trim() || 'Участница';
    const cleanHandle = (customHandle || '').trim()
      ? (customHandle!.startsWith('@') ? customHandle!.trim() : `@${customHandle!.trim()}`)
      : '@member';
    const tgId = `tg_new_${cleanHandle.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() || Date.now()}`;
    const existing = loadStateByTelegramId(tgId);
    if (existing) {
      saveState(existing);
      setState(existing);
      return;
    }
    const newUser: TelegramUserProfile = {
      telegramId: tgId,
      username: cleanHandle,
      firstName: cleanName,
      lastName: '',
      cohortNumber: 1,
      cohortTotal: 150,
      launchDateLabel: '11 января 2027',
      tariffLabel: SINGLE_TARIFF_LABEL,
      subscriptionStatus: 'none',
      subscriptionValidUntil: 'Подписка не активна',
      ...getDefaultCohortState(),
      curatorName: 'Куратор клуба',
      curatorHandle: '',
      curatorGroupLabel: '',
      curatorChatLink: 'https://t.me/kkulakova_bot',
      communityChatLink: 'https://t.me/+TysMDnO3WbozOGMy',
    };
    const next = buildEmptyMemberState(newUser);
    saveState(next);
    setState(next);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(ACTIVE_USER_KEY);
    setState(UNAUTHENTICATED_STATE);
  }, []);

  const setSubscriptionStatus = useCallback((status: SubscriptionStatus) => {
    setState((prev) => {
      if (!prev.user) return prev;
      const cohortDefaults = getDefaultCohortState();
      return {
        ...prev,
        user: {
          ...cohortDefaults,
          ...prev.user,
          subscriptionStatus: status,
          subscriptionValidUntil:
            status === 'active' ? '11 февраля 2027' : 'Истекла 19 декабря 2026',
        },
      };
    });
  }, []);

  const refreshSubscription = useCallback(async (): Promise<boolean> => {
    const tgId = state.user?.telegramId;
    if (!tgId) return false;
    const remoteSub = await fetchServerSubscription(tgId);
    if (!remoteSub) return false;
    setState((prev) => {
      if (!prev.user || prev.user.telegramId !== tgId) return prev;
      return {
        ...prev,
        user: applyServerSubscriptionToUser(prev.user, remoteSub),
      };
    });
    return (
      remoteSub.subscriptionStatus === 'active' ||
      remoteSub.subscriptionStatus === 'past_due'
    );
  }, [state.user?.telegramId]);

  const claimSubscriptionByEmail = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      const tgId = state.user?.telegramId;
      if (!tgId) {
        return { ok: false, error: 'Сначала выполните вход через Telegram.' };
      }
      const result = await claimSubscriptionByEmailApi(tgId, email);
      if (!result.ok || !result.data) {
        return { ok: false, error: result.error };
      }
      setState((prev) => {
        if (!prev.user || prev.user.telegramId !== tgId) return prev;
        return {
          ...prev,
          user: applyServerSubscriptionToUser(prev.user, result.data!),
        };
      });
      return { ok: true };
    },
    [state.user?.telegramId]
  );

  const startApiCheckout = useCallback(
    async (email: string, phone?: string) => {
      const currentUser = state.user;
      if (!currentUser?.telegramId) {
        return { ok: false, error: 'Сначала выполните вход через Telegram.' };
      }
      const res = await createGetCourseCheckoutApi({
        telegramId: currentUser.telegramId,
        email,
        phone,
        firstName: currentUser.firstName,
        lastName: currentUser.lastName,
      });
      if (res.ok) {
        const cleanEmail = email.trim().toLowerCase();
        setState((prev) => {
          if (!prev.user || prev.user.telegramId !== currentUser.telegramId) return prev;
          return {
            ...prev,
            user: {
              ...prev.user,
              email: cleanEmail || prev.user.email,
            },
          };
        });
      }
      return res;
    },
    [state.user]
  );

  // Завершение онбординга и построение предварительного месячного маршрута (ТЗ ред. 4)
  const completeOnboarding = useCallback(
    (params: {
      memberName?: string;
      danceStatus?: DanceStatus;
      directionId: DirectionId;
      secondaryDirectionId?: DirectionId | null;
      primaryGoalId?: string;
      primaryGoal?: string;
      selectedGoals: string[];
      selectedQualities?: string[];
      selectedFeelings?: string[];
      supportPreference?: SupportPreference;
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
    }) => {
      setState((prev) => {
        const nextCycleNumber = (prev.completedCycles.length || 0) + 1;
        const resolvedAssessment =
          params.levelAssessment ??
          createFallbackAssessment(params.initialScores, params.selectedLevel);

        const assignedCurator = CURATORS_BY_LEVEL[resolvedAssessment.selected_level];
        const resolvedPrimaryGoal = params.primaryGoal || params.goal12Weeks;
        const route = generatePersonalRoute({
          directionId: params.directionId,
          primaryGoalId: params.primaryGoalId,
          primaryGoal: resolvedPrimaryGoal,
          selectedWishes: params.selectedQualities,
          scores: params.initialScores,
          selectedLevel: resolvedAssessment.selected_level,
          cycleNumber: nextCycleNumber,
          startedAt: '11 января 2027',
          currentWeek: 1,
          isPreliminary: true,
        });

        const cleanName = params.memberName?.trim();
        const onboarding: OnboardingData = {
          completedAt: formatNowRu(),
          memberName: cleanName || prev.user?.firstName,
          danceStatus: params.danceStatus ?? 'continuing_dancer',
          directionId: params.directionId,
          secondaryDirectionId: params.secondaryDirectionId ?? null,
          primaryGoalId: params.primaryGoalId,
          primaryGoal: resolvedPrimaryGoal,
          selectedGoals: params.selectedGoals,
          selectedQualities: params.selectedQualities ?? [],
          selectedFeelings: params.selectedFeelings ?? [],
          supportPreference: params.supportPreference,
          initialScores: { ...params.initialScores },
          levelAssessment: resolvedAssessment,
          goal12Weeks: resolvedPrimaryGoal,
          introVideoDeferred: !params.introVideo,
        };

        const newSubmissions = [...prev.submissions];
        if (params.introVideo) {
          newSubmissions.unshift({
            id: `sub-diag-${Date.now()}`,
            type: 'diagnostic',
            attemptNumber: 1,
            submittedAt: formatNowRu(),
            videoTitle: params.introVideo.title || 'Точка А · Стартовая видео-диагностика',
            videoSourceType: params.introVideo.sourceType,
            videoUrl: params.introVideo.videoUrl,
            durationLabel: params.introVideo.durationLabel || '01:15',
            memberComment: params.introVideo.comment || 'Стартовое видео на диагностику куратору.',
            status: 'submitted',
          });
        }

        const nextHistory =
          params.levelHistory ??
          (resolvedAssessment.level_was_changed
            ? [
                {
                  id: `lvl-onb-${Date.now()}`,
                  previous_level: resolvedAssessment.calculated_level,
                  new_level: resolvedAssessment.selected_level,
                  changed_by: cleanName || prev.user?.firstName || 'Участница',
                  changed_by_role: 'member' as const,
                  changed_at: resolvedAssessment.level_updated_at,
                  reason: 'Самостоятельный выбор уровня во время онбординга',
                  source: 'onboarding_override' as const,
                },
                ...prev.levelHistory,
              ]
            : prev.levelHistory);

        const nextUser = prev.user
          ? {
              ...prev.user,
              firstName: cleanName || prev.user.firstName,
              curatorName: assignedCurator.name,
              curatorHandle: assignedCurator.handle,
              curatorGroupLabel: assignedCurator.groupLabel,
              curatorChatLink: assignedCurator.chatLink,
            }
          : prev.user;

        if (prev.user?.telegramId) {
          void syncMemberProfileApi({
            telegramId: prev.user.telegramId,
            name: cleanName || prev.user.firstName,
            username: prev.user.username,
            goalLabel: resolvedPrimaryGoal,
            directionId: params.directionId,
            supportPreference: params.supportPreference,
            initialScores: { ...params.initialScores },
            calculatedLevel: resolvedAssessment.calculated_level,
            selectedLevel: resolvedAssessment.selected_level,
          });
        }

        return {
          ...prev,
          user: nextUser,
          onboarding,
          route,
          confirmedScores: { ...params.initialScores },
          levelHistory: nextHistory,
          submissions: newSubmissions,
          notifications: [
            {
              id: `notif-route-${Date.now()}`,
              title: `Предварительный маршрут готов · ${assignedCurator.groupLabel}`,
              body: params.introVideo
                ? `Стартовое видео Точки А передано куратору (${assignedCurator.name}). Пока ждёшь диагностику, открыты базовые уроки!`
                : `Предварительный план (3+1, 6 уроков/мес) сформирован, куратор: ${assignedCurator.name}. Базовые уроки уже доступны.`,
              category: 'route',
              createdAt: formatNowRu(),
              read: false,
              targetTab: 'route',
            },
            ...prev.notifications,
          ],
        };
      });
    },
    []
  );

  const toggleLessonWatched = useCallback((lessonId: string) => {
    setState((prev) => {
      const exists = prev.watchedLessonIds.includes(lessonId);
      const watchedLessonIds = exists
        ? prev.watchedLessonIds.filter((id) => id !== lessonId)
        : [...prev.watchedLessonIds, lessonId];
      if (!exists && prev.user?.telegramId) {
        trackMetricEvent('lesson_marked_done', prev.user.telegramId, {
          lessonId,
          accessType: 'route',
        });
      }
      return { ...prev, watchedLessonIds };
    });
  }, []);

  /** Фиксация фактического досматривания урока (DATA-03) отдельно от ручной отметки */
  const recordLessonWatchProgress = useCallback(
    (lessonId: string, watchPercent: number, deltaSeconds = 0, incrementOpen = false) => {
      setState((prev) => {
        const clamped = Math.max(0, Math.min(100, Math.round(watchPercent)));
        const existing = prev.lessonWatchMetrics[lessonId];
        const nextMetric = {
          lessonId,
          openedCount: (existing?.openedCount ?? 0) + (incrementOpen ? 1 : 0),
          maxWatchPercent: Math.max(existing?.maxWatchPercent ?? 0, clamped),
          totalWatchSeconds: (existing?.totalWatchSeconds ?? 0) + Math.max(0, Math.round(deltaSeconds)),
          lastWatchedAt: formatNowRu(),
        };
        return {
          ...prev,
          lessonWatchMetrics: {
            ...prev.lessonWatchMetrics,
            [lessonId]: nextMetric,
          },
        };
      });
    },
    []
  );

  const toggleLessonSaved = useCallback((lessonId: string) => {
    setState((prev) => {
      const exists = prev.savedLessonIds.includes(lessonId);
      const savedLessonIds = exists
        ? prev.savedLessonIds.filter((id) => id !== lessonId)
        : [...prev.savedLessonIds, lessonId];
      return { ...prev, savedLessonIds };
    });
  }, []);

  const toggleMoodboardSaved = useCallback((itemId: string) => {
    setState((prev) => {
      const exists = prev.savedMoodboardIds.includes(itemId);
      const savedMoodboardIds = exists
        ? prev.savedMoodboardIds.filter((id) => id !== itemId)
        : [...prev.savedMoodboardIds, itemId];
      return { ...prev, savedMoodboardIds };
    });
  }, []);

  const toggleEventBooking = useCallback((eventId: string) => {
    setState((prev) => {
      const booked = prev.bookedEventIds.includes(eventId);
      const bookedEventIds = booked
        ? prev.bookedEventIds.filter((id) => id !== eventId)
        : [...prev.bookedEventIds, eventId];
      return { ...prev, bookedEventIds };
    });
  }, []);

  // Отправка стартового видео (Точка А), видео-практики, контрольного задания или Точки Б
  const submitVideo = useCallback(
    (params: {
      type: 'diagnostic' | 'practice' | 'checkpoint' | 'point_b';
      disciplineId?: SkillId;
      lessonId?: string;
      weekNumber?: number;
      videoTitle: string;
      videoSourceType: 'file' | 'link' | 'demo';
      videoUrl?: string;
      kinescopeVideoId?: string;
      kinescopeEmbedUrl?: string;
      kinescopePlayUrl?: string;
      kinescopeStatus?: string;
      posterUrl?: string;
      durationLabel?: string;
      memberComment: string;
    }) => {
      const submissionId = `sub-${Date.now()}`;
      const currentUser = state.user;
      const submittedAtLabel = formatNowRu();

      setState((prev) => {
        const previousSame = prev.submissions.filter(
          (s) =>
            s.type === params.type &&
            (params.type === 'diagnostic' ||
              params.type === 'point_b' ||
              s.lessonId === params.lessonId ||
              (params.type === 'checkpoint' && s.weekNumber === params.weekNumber))
        );
        const attemptNumber = previousSame.length + 1;

        const newSub: PracticeSubmission = {
          id: submissionId,
          memberTelegramId: prev.user?.telegramId,
          memberName: prev.user?.firstName,
          memberUsername: prev.user?.username,
          type: params.type,
          disciplineId: params.disciplineId,
          lessonId: params.lessonId,
          weekNumber: params.weekNumber,
          attemptNumber,
          submittedAt: submittedAtLabel,
          videoTitle: params.videoTitle,
          videoSourceType: params.videoSourceType,
          videoUrl: params.kinescopePlayUrl || params.kinescopeEmbedUrl || params.videoUrl,
          kinescopeVideoId: params.kinescopeVideoId,
          kinescopeEmbedUrl: params.kinescopeEmbedUrl,
          kinescopePlayUrl: params.kinescopePlayUrl,
          kinescopeStatus: params.kinescopeStatus,
          posterUrl: params.posterUrl,
          durationLabel: params.durationLabel || '00:56',
          memberComment: params.memberComment,
          status: 'submitted',
        };

        const onboarding =
          params.type === 'diagnostic' && prev.onboarding
            ? { ...prev.onboarding, introVideoDeferred: false }
            : prev.onboarding;

        const titleByType =
          params.type === 'diagnostic'
            ? 'Видео Точки А ожидает проверки'
            : params.type === 'point_b'
            ? 'Финальное видео Точки Б отправлено куратору'
            : params.type === 'checkpoint'
            ? `Контрольное задание (неделя ${params.weekNumber ?? 4}) отправлено`
            : `Видео-практика отправлена (попытка #${attemptNumber})`;

        return {
          ...prev,
          onboarding,
          submissions: [newSub, ...prev.submissions],
          notifications: [
            {
              id: `notif-sub-${Date.now()}`,
              title: titleByType,
              body: `Куратор ${prev.user?.curatorName || 'Мария'} возьмёт видео в проверку и пришлёт структурированный разбор.`,
              category: 'check',
              createdAt: submittedAtLabel,
              read: false,
              targetTab: 'route',
            },
            ...prev.notifications,
          ],
        };
      });

      if (currentUser?.telegramId) {
        if (params.type === 'diagnostic') {
          trackMetricEvent('diagnostic_a_submitted', currentUser.telegramId, { submissionId });
          void syncMemberProfileApi({
            telegramId: currentUser.telegramId,
            name: currentUser.firstName,
            pointAStatus: 'submitted',
          });
        } else if (params.type === 'point_b') {
          trackMetricEvent('diagnostic_b_submitted', currentUser.telegramId, { submissionId });
          void syncMemberProfileApi({
            telegramId: currentUser.telegramId,
            name: currentUser.firstName,
            pointBStatus: 'submitted',
          });
        }
        const cleanRemoteVideoUrl =
          params.videoUrl && !params.videoUrl.startsWith('blob:') ? params.videoUrl : undefined;
        void createSubmissionOnServer({
          id: submissionId,
          memberTelegramId: currentUser.telegramId,
          memberName: `${currentUser.firstName}${currentUser.lastName ? ` ${currentUser.lastName}` : ''}`,
          memberUsername: currentUser.username,
          type: params.type,
          disciplineId: params.disciplineId,
          lessonId: params.lessonId,
          weekNumber: params.weekNumber,
          submittedAt: submittedAtLabel,
          videoTitle: params.videoTitle,
          videoSourceType: params.videoSourceType,
          videoUrl: params.kinescopePlayUrl || params.kinescopeEmbedUrl || cleanRemoteVideoUrl,
          kinescopeVideoId: params.kinescopeVideoId,
          kinescopeEmbedUrl: params.kinescopeEmbedUrl,
          kinescopePlayUrl: params.kinescopePlayUrl,
          kinescopeStatus: params.kinescopeStatus,
          posterUrl: params.posterUrl,
          durationLabel: params.durationLabel || '00:56',
          memberComment: params.memberComment,
        }).then((saved) => {
          if (!saved) return;
          setState((prev) => ({
            ...prev,
            submissions: prev.submissions.map((s) =>
              s.id === saved.id
                ? {
                    ...s,
                    ...saved,
                    videoUrl: saved.kinescopePlayUrl || saved.kinescopeEmbedUrl || saved.videoUrl || s.videoUrl,
                  }
                : s
            ),
          }));
        });
      }
    },
    [state.user]
  );

  const syncSubmissionFromServer = useCallback((serverSub: PracticeSubmission) => {
    setState((prev) => {
      const exists = prev.submissions.some((s) => s.id === serverSub.id);
      const nextSubmissions = exists
        ? prev.submissions.map((s) =>
            s.id === serverSub.id
              ? {
                  ...s,
                  ...serverSub,
                  videoUrl:
                    serverSub.kinescopePlayUrl ||
                    serverSub.kinescopeEmbedUrl ||
                    serverSub.videoUrl ||
                    s.videoUrl,
                }
              : s
          )
        : [serverSub, ...prev.submissions];
      return { ...prev, submissions: nextSubmissions };
    });
  }, []);

  // Фиксация начала проверки куратором (DIAG-08: отдельно от «Ожидает проверки»)
  const curatorStartReview = useCallback(
    (submissionId: string) => {
      const curatorName = state.user?.curatorName || 'Куратор клуба';
      setState((prev) => ({
        ...prev,
        submissions: prev.submissions.map((s) =>
          s.id === submissionId && s.status === 'submitted'
            ? {
                ...s,
                status: 'in_review',
                reviewStartedAt: formatNowRu(),
              }
            : s
        ),
      }));
      void updateSubmissionOnServer({
        submissionId,
        action: 'start_review',
        curatorName,
      });
    },
    [state.user?.curatorName]
  );

  // Действие куратора: структурированная проверка видео (Зачтено, На доработку или Нужно ещё видео)
  const curatorReviewSubmission = useCallback(
    (params: {
      submissionId: string;
      decision: 'approved' | 'revision_needed' | 'more_video_needed';
      feedback: string;
      structuredFeedback?: CuratorStructuredFeedback;
      timecodeNote?: string;
    }) => {
      const curatorName = state.user?.curatorName || 'Куратор клуба';
      setState((prev) => {
        const target = prev.submissions.find((s) => s.id === params.submissionId);
        if (!target) return prev;

        const nextConfirmed = { ...prev.confirmedScores };
        let skillGainDelta: Partial<Record<SkillId, number>> | undefined;

        if (params.decision === 'approved') {
          const parsedSlot = target.lessonId ? parseLessonSlotId(target.lessonId) : null;
          if (parsedSlot) {
            const sk = parsedSlot.skillId;
            nextConfirmed[sk] = Math.min(10, (nextConfirmed[sk] ?? 0) + 1);
            skillGainDelta = { [sk]: 1 };
          } else if (target.disciplineId) {
            const sk = target.disciplineId;
            nextConfirmed[sk] = Math.min(10, (nextConfirmed[sk] ?? 0) + 1);
            skillGainDelta = { [sk]: 1 };
          } else if (
            (target.type === 'diagnostic' ||
              target.type === 'point_b' ||
              target.type === 'checkpoint') &&
            prev.route
          ) {
            const topSkill = prev.route.prioritySkills[0];
            nextConfirmed[topSkill] = Math.min(10, (nextConfirmed[topSkill] ?? 0) + 1);
            skillGainDelta = { [topSkill]: 1 };
          }
        }

        const submissions = prev.submissions.map((s) => {
          if (s.id !== params.submissionId) return s;
          return {
            ...s,
            status: params.decision,
            reviewStartedAt: s.reviewStartedAt ?? formatNowRu(),
            curatorName: prev.user?.curatorName || 'Куратор клуба',
            curatorFeedback: params.feedback,
            curatorStructuredFeedback: params.structuredFeedback ?? s.curatorStructuredFeedback,
            curatorTimecodes: params.timecodeNote
              ? [{ time: '00:24', note: params.timecodeNote }]
              : s.curatorTimecodes,
            reviewedAt: formatNowRu(),
            skillGainDelta,
          };
        });

        let nextRoute = prev.route;
        if (params.decision === 'approved' && prev.route) {
          if (target.type === 'diagnostic') {
            nextRoute = {
              ...prev.route,
              isPreliminary: false,
              methodologyStatus: 'curator_confirmed',
            };
          } else if (target.type === 'point_b') {
            nextRoute = {
              ...prev.route,
              pointBScores: { ...nextConfirmed },
            };
          } else if (
            target.weekNumber &&
            target.weekNumber === prev.route.currentWeek &&
            prev.route.currentWeek < 4
          ) {
            nextRoute = {
              ...prev.route,
              currentWeek: prev.route.currentWeek + 1,
            };
          }
        }

        const notifTitle =
          params.decision === 'approved'
            ? 'Куратор зачла твою работу!'
            : params.decision === 'more_video_needed'
            ? 'Куратор запросила дополнительное видео по диагностике'
            : 'Нужна доработка — есть разбор куратора';

        return {
          ...prev,
          route: nextRoute,
          confirmedScores: nextConfirmed,
          submissions,
          notifications: [
            {
              id: `notif-rev-${Date.now()}`,
              title: notifTitle,
              body: params.feedback.slice(0, 110) + (params.feedback.length > 110 ? '…' : ''),
              category: 'check',
              createdAt: formatNowRu(),
              read: false,
              targetTab: 'route',
            },
            ...prev.notifications,
          ],
        };
      });

      void updateSubmissionOnServer({
        submissionId: params.submissionId,
        action: 'review',
        curatorName,
        decision: params.decision,
        feedback: params.feedback,
        structuredFeedback: params.structuredFeedback,
        timecodeNote: params.timecodeNote,
      });
    },
    [state.user?.curatorName]
  );

  // Публикация экспертных оценок куратором (Точка А / Точка Б) без обязательного текста (FB-01–03, 05, ROUTE-01, 03, 07–11)
  // Неоценённый навык (null) НИКОГДА не подменяется 0 — сохраняется initialScores[skillId]
  const curatorPublishExpertDiagnostic = useCallback(
    (
      expertScores: ExpertSkillScores,
      options?: {
        targetCheckpoint?: 'point_a' | 'point_b';
        priorityOrder?: SkillId[];
        levelOverrides?: Partial<Record<SkillId, DifficultyLevel>>;
        adjustmentReasons?: string[];
        overrideLevel?: DifficultyLevel;
      }
    ) => {
      const checkpoint = options?.targetCheckpoint ?? 'point_a';
      setState((prev) => {
        if (!prev.onboarding || !prev.route) return prev;
        const { scores: effectiveScores } = resolveEffectiveSkillScores(
          prev.onboarding.initialScores,
          expertScores
        );

        if (checkpoint === 'point_b') {
          // Точка Б только фиксирует итоговый результат месяца и НЕ запускает новый месяц автоматически
          const pointBCompletedAtIso = new Date().toISOString();
          if (prev.user?.telegramId) {
            trackMetricEvent('diagnostic_b_published', prev.user.telegramId);
            trackMetricEvent('month_completed', prev.user.telegramId);
          }
          return {
            ...prev,
            confirmedScores: effectiveScores,
            route: {
              ...prev.route,
              pointBScores: effectiveScores,
              pointBCompletedAtIso,
            },
            notifications: [
              {
                id: `notif-ptb-${Date.now()}`,
                title: 'Итоговая оценка Точки Б опубликована',
                body: 'Куратор зафиксировала твои финальные оценки за месяц. Посмотри динамику в профиле!',
                category: 'check',
                createdAt: formatNowRu(),
                read: false,
                targetTab: 'profile',
              },
              ...prev.notifications,
            ],
          };
        }

        const prevPriority = prev.route.prioritySkills.join(',');
        const override: CuratorRouteOverride | undefined =
          options?.priorityOrder && options.priorityOrder.length === 6
            ? {
                updatedAt: formatNowRu(),
                curatorName: prev.user?.curatorName || 'Куратор',
                note: 'Маршрут подтверждён куратором по видео Точки А.',
                priorityOrder: options.priorityOrder,
                levelOverrides: options.levelOverrides ?? {},
                diagnosticScores: effectiveScores,
              }
            : undefined;

        const nextSelectedLevel =
          options?.overrideLevel ?? prev.onboarding.levelAssessment.selected_level;

        const updatedRoute = generatePersonalRoute({
          directionId: prev.onboarding.directionId,
          primaryGoalId: prev.onboarding.primaryGoalId,
          primaryGoal: prev.onboarding.primaryGoal ?? prev.onboarding.goal12Weeks,
          selectedWishes: prev.onboarding.selectedQualities,
          scores: prev.onboarding.initialScores, // initialScores строго не перезаписывается
          selectedLevel: nextSelectedLevel,
          cycleNumber: prev.route.cycleNumber,
          startedAt: prev.route.startedAt,
          currentWeek: prev.route.currentWeek,
          isPreliminary: false,
          expertDiagnosticScores: expertScores,
          curatorDiagnosticScores: effectiveScores,
          curatorOverride: override,
          adjustedOnInitialReview: Boolean(
            options?.overrideLevel ||
              (override &&
                (override.priorityOrder.join(',') !== prevPriority ||
                  Object.keys(override.levelOverrides).length > 0))
          ),
          adjustmentReasons: options?.adjustmentReasons,
        });

        const nextOnboarding = options?.overrideLevel
          ? {
              ...prev.onboarding,
              levelAssessment: {
                ...prev.onboarding.levelAssessment,
                selected_level: options.overrideLevel,
                level_was_changed: true,
                level_updated_at: new Date().toISOString(),
              },
            }
          : prev.onboarding;

        if (prev.user?.telegramId) {
          trackMetricEvent('diagnostic_a_published', prev.user.telegramId, {
            routeId: `${prev.user.telegramId}:cycle${prev.route.cycleNumber}`,
          });
          if (updatedRoute.adjustedOnInitialReview) {
            trackMetricEvent('route_adjusted_on_initial_review', prev.user.telegramId, {
              routeId: `${prev.user.telegramId}:cycle${prev.route.cycleNumber}`,
              priorityChanged: updatedRoute.prioritySkills.join(',') !== prevPriority,
              levelChanged: Boolean(
                options?.overrideLevel ||
                  (override && Object.keys(override.levelOverrides).length > 0)
              ),
              reasons: options?.adjustmentReasons ?? [],
            });
          }
        }

        const isPreLaunch = Boolean(prev.user?.isPreLaunch);
        return {
          ...prev,
          onboarding: nextOnboarding,
          confirmedScores: effectiveScores,
          route: updatedRoute,
          notifications: [
            {
              id: `notif-pta-${Date.now()}`,
              title: 'Точка А проверена — маршрут подтверждён',
              body: isPreLaunch
                ? `Куратор подтвердила маршрут! Основные уроки откроются ${prev.user?.lessonsStartLabel || '11 января'}.`
                : 'Куратор подтвердила твой маршрут. Уроки первой недели уже доступны!',
              category: 'route',
              createdAt: formatNowRu(),
              read: false,
              targetTab: 'route',
            },
            ...prev.notifications,
          ],
        };
      });
    },
    []
  );

  // Действие куратора: корректировка приоритетов, сложности и фактических оценок (Точка А и Точка Б)
  const curatorUpdateRoute = useCallback(
    (params: {
      priorityOrder: SkillId[];
      levelOverrides: Partial<Record<SkillId, DifficultyLevel>>;
      diagnosticScores?: Record<SkillId, number>;
      pointBScores?: Record<SkillId, number>;
      note: string;
    }) => {
      setState((prev) => {
        if (!prev.onboarding || !prev.route) return prev;
        const effectiveScores =
          params.pointBScores ?? params.diagnosticScores ?? prev.confirmedScores;
        const override: CuratorRouteOverride = {
          updatedAt: formatNowRu(),
          curatorName: prev.user?.curatorName || 'Куратор клуба',
          note: params.note,
          priorityOrder: params.priorityOrder,
          levelOverrides: params.levelOverrides,
          diagnosticScores: params.diagnosticScores ?? prev.route.curatorDiagnosticScores,
          pointBScores: params.pointBScores ?? prev.route.pointBScores,
        };

        const updatedRoute = generatePersonalRoute({
          directionId: prev.onboarding.directionId,
          primaryGoalId: prev.onboarding.primaryGoalId,
          primaryGoal: prev.onboarding.primaryGoal ?? prev.onboarding.goal12Weeks,
          selectedWishes: prev.onboarding.selectedQualities,
          scores: effectiveScores,
          selectedLevel: prev.onboarding.levelAssessment.selected_level,
          cycleNumber: prev.route.cycleNumber,
          startedAt: prev.route.startedAt,
          currentWeek: Math.min(4, Math.max(1, prev.route.currentWeek)),
          isPreliminary: false,
          curatorDiagnosticScores:
            params.diagnosticScores ?? prev.route.curatorDiagnosticScores,
          pointBScores: params.pointBScores ?? prev.route.pointBScores,
          curatorOverride: override,
        });

        return {
          ...prev,
          confirmedScores: effectiveScores,
          route: updatedRoute,
          notifications: [
            {
              id: `notif-adj-${Date.now()}`,
              title: 'Куратор подтвердила диагностику и обновила маршрут',
              body: params.note,
              category: 'route',
              createdAt: formatNowRu(),
              read: false,
              targetTab: 'route',
            },
            ...prev.notifications,
          ],
        };
      });
    },
    []
  );

  // Изменение уровня после онбординга (видео-диагностика, куратор, админ, после 12-недельного цикла)
  // Важно: calculated_level НЕ перезаписывается, история уроков/практик/прогресса сохраняется полностью
  const changeMemberLevel = useCallback(
    (params: {
      newLevel: DifficultyLevel;
      source: LevelChangeSource;
      reason: string;
      changedBy: string;
      changedByRole: 'member' | 'curator' | 'admin';
      serverAssessment?: DancerLevelAssessment;
      serverHistory?: LevelChangeHistoryEntry[];
    }) => {
      setState((prev) => {
        if (!prev.onboarding || !prev.route) return prev;
        const prevAssessment = prev.onboarding.levelAssessment;
        const previousLevel = prevAssessment.selected_level;
        const updatedAt = new Date().toISOString();

        const nextAssessment: DancerLevelAssessment = params.serverAssessment ?? {
          ...prevAssessment,
          // calculated_level строго неизменен
          selected_level: params.newLevel,
          level_was_changed: params.newLevel !== prevAssessment.calculated_level,
          level_updated_at: updatedAt,
        };

        const nextHistory: LevelChangeHistoryEntry[] = params.serverHistory ?? [
          {
            id: `lvl-${Date.now()}`,
            previous_level: previousLevel,
            new_level: params.newLevel,
            changed_by: params.changedBy,
            changed_by_role: params.changedByRole,
            changed_at: updatedAt,
            reason: params.reason.trim() || 'Корректировка уровня участницы',
            source: params.source,
          },
          ...prev.levelHistory,
        ];

        // Перестраиваем сложность уроков в маршруте под новый selected_level,
        // сохраняя текущую неделю, просмотренные уроки, сданные видео и подтверждённые баллы
        const nextCurator = CURATORS_BY_LEVEL[params.newLevel];
        const updatedRoute = generatePersonalRoute({
          directionId: prev.onboarding.directionId,
          scores: prev.confirmedScores,
          selectedLevel: nextAssessment.selected_level,
          cycleNumber: prev.route.cycleNumber,
          startedAt: prev.route.startedAt,
          currentWeek: prev.route.currentWeek,
          isPreliminary: prev.route.isPreliminary,
          curatorDiagnosticScores: prev.route.curatorDiagnosticScores,
        });

        if (prev.user?.telegramId) {
          void syncMemberProfileApi({
            telegramId: prev.user.telegramId,
            calculatedLevel: nextAssessment.calculated_level,
            selectedLevel: nextAssessment.selected_level,
          });
        }

        return {
          ...prev,
          user: prev.user
            ? {
                ...prev.user,
                curatorName: nextCurator.name,
                curatorHandle: nextCurator.handle,
                curatorGroupLabel: nextCurator.groupLabel,
                curatorChatLink: nextCurator.chatLink,
              }
            : prev.user,
          onboarding: {
            ...prev.onboarding,
            levelAssessment: nextAssessment,
          },
          levelHistory: nextHistory,
          route: updatedRoute,
          notifications: [
            {
              id: `notif-lvl-${Date.now()}`,
              title: `Уровень обновлён: ${DANCER_LEVELS[previousLevel].label} → ${DANCER_LEVELS[params.newLevel].label}`,
              body: `${params.changedBy}: ${params.reason}. История уроков и прогресса сохранена.`,
              category: 'route',
              createdAt: formatNowRu(),
              read: false,
              targetTab: 'profile',
            },
            ...prev.notifications,
          ],
        };
      });
    },
    []
  );

  const setCurrentWeek = useCallback((weekNumber: number) => {
    setState((prev) => {
      if (!prev.route) return prev;
      return {
        ...prev,
        route: {
          ...prev.route,
          currentWeek: Math.max(1, Math.min(4, weekNumber)),
        },
      };
    });
  }, []);

  const sendCuratorMessage = useCallback((text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      curatorMessages: [
        ...prev.curatorMessages,
        {
          id: `msg-${Date.now()}`,
          sender: 'member',
          senderName: prev.user?.firstName || 'Участница',
          text: clean,
          timestamp: formatNowRu(),
        },
      ],
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const togglePostLike = useCallback((postId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const likedByMe = !p.likedByMe;
        return {
          ...p,
          likedByMe,
          likesCount: likedByMe ? p.likesCount + 1 : Math.max(0, p.likesCount - 1),
        };
      }),
    }));
  }, []);

  const addPostComment = useCallback((postId: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          comments: [
            ...p.comments,
            {
              id: `c-${Date.now()}`,
              authorName: prev.user?.firstName || 'Участница',
              authorHandle: prev.user?.username || '@member',
              role: 'Участница',
              text: clean,
              createdAt: 'Только что',
            },
          ],
        };
      }),
    }));
  }, []);

  const createCommunityPost = useCallback(
    (text: string, category: 'Практика' | 'Вдохновение' | 'Backstage') => {
      const clean = text.trim();
      if (!clean) return;
      setState((prev) => ({
        ...prev,
        posts: [
          {
            id: `post-${Date.now()}`,
            authorName: prev.user?.firstName || 'Участница',
            authorHandle: prev.user?.username || '@member',
            authorBadge: `Участница · #${String(prev.user?.cohortNumber || 42).padStart(3, '0')}`,
            publishedAt: 'Только что',
            category,
            text: clean,
            likesCount: 1,
            likedByMe: true,
            comments: [],
          },
          ...prev.posts,
        ],
      }));
    },
    []
  );

  // Завершение текущего 12-недельного цикла и переход к постановке новой цели (Цикл #N+1)
  const finishCurrentCycleAndStartNew = useCallback(() => {
    setState((prev) => {
      if (!prev.onboarding || !prev.route) return prev;
      const approvedCount = prev.submissions.filter((s) => s.status === 'approved').length;

      const archive = {
        cycleNumber: prev.route.cycleNumber,
        startedAt: prev.route.startedAt,
        completedAt: formatNowRu(),
        goal12Weeks: prev.onboarding.goal12Weeks,
        startScores: { ...prev.onboarding.initialScores },
        endScores: { ...prev.confirmedScores },
        approvedSubmissionsCount: approvedCount,
        watchedLessonsCount: prev.watchedLessonIds.length,
        curatorSummary: `Цикл #${prev.route.cycleNumber} завершён! Подтверждено ${approvedCount} работ, зафиксирован устойчивый рост техники и уверенности в кадре.`,
      };

      return {
        ...prev,
        completedCycles: [archive, ...prev.completedCycles],
        onboarding: null,
        route: null,
      };
    });
  }, []);

  // Сброс онбординга для демонстрации стартового главного экрана (до выбора вектора)
  const resetOnboardingForPreview = useCallback(() => {
    setState((prev) => ({
      ...prev,
      onboarding: null,
      route: null,
    }));
  }, []);

  // Полный сброс всех данных участницы к состоянию «первого входа»
  const resetAllMemberData = useCallback(() => {
    setState((prev) => {
      if (!prev.user) return prev;
      try {
        localStorage.removeItem(`hhc_onboarding_draft_v4_${prev.user.telegramId}`);
        localStorage.removeItem(`hhc_onboarding_draft_v2_${prev.user.telegramId}`);
      } catch {
        // ignore storage errors
      }
      const fresh = buildEmptyMemberState(prev.user);
      saveState(fresh);
      return fresh;
    });
  }, []);

  // Отправка метрик первого входа и активной сессии (метрики 1, 2, 3, 8)
  const sessionPingSentRef = useRef<string | null>(null);
  useEffect(() => {
    const tgId = state.user?.telegramId;
    if (!tgId || typeof window === 'undefined') return;
    if (sessionPingSentRef.current === tgId) return;
    sessionPingSentRef.current = tgId;
    const firstKey = `hhc_first_login_sent_${tgId}`;
    try {
      if (!localStorage.getItem(firstKey)) {
        localStorage.setItem(firstKey, new Date().toISOString());
        trackMetricEvent('first_login', tgId);
      }
    } catch {
      trackMetricEvent('first_login', tgId);
    }
    trackMetricEvent('session_ping', tgId);
  }, [state.user?.telegramId]);

  // Живой каталог уроков с сервера (синхронизируется с редактором уроков в админке)
  const [serverLessons, setServerLessons] = useState<AdminLessonEntry[]>([]);
  const refreshCatalogLessons = useCallback(async () => {
    const items = await fetchPublishedLessonsApi();
    setServerLessons(items);
  }, []);

  useEffect(() => {
    void refreshCatalogLessons();
  }, [refreshCatalogLessons]);

  // Синхронизация актуальных ссылок чатов, оценок куратора, уровня и маршрута из админки
  const activeUserTgId = state.user?.telegramId;
  useEffect(() => {
    if (!activeUserTgId) return;
    let cancelled = false;
    void fetchMemberChatLinksApi(activeUserTgId).then((res) => {
      if (cancelled || !res.ok) return;
      setState((prev) => {
        if (!prev.user || prev.user.telegramId !== activeUserTgId) return prev;
        const nextCuratorLink = res.curatorChatLink || prev.user.curatorChatLink;
        const nextClubLink = res.clubChannelLink || prev.user.communityChatLink;
        const nextCuratorName = res.curatorName || prev.user.curatorName;
        const linksChanged =
          nextCuratorLink !== prev.user.curatorChatLink ||
          nextClubLink !== prev.user.communityChatLink ||
          nextCuratorName !== prev.user.curatorName;

        const hasDiagnosticSync = Boolean(
          prev.onboarding &&
            prev.route &&
            (res.routeStatus === 'curator_confirmed' ||
              res.overrideLevel ||
              res.expertScores ||
              res.pointBScores)
        );

        let nextOnboarding = prev.onboarding;
        let nextRoute = prev.route;
        let nextConfirmedScores = prev.confirmedScores;
        let routeChanged = false;

        if (hasDiagnosticSync && prev.onboarding && prev.route) {
          const remoteIsConfirmed = res.routeStatus === 'curator_confirmed';
          const targetLevel: DifficultyLevel =
            res.overrideLevel ?? prev.onboarding.levelAssessment.selected_level;
          const levelChanged = targetLevel !== prev.onboarding.levelAssessment.selected_level;
          const statusChanged =
            remoteIsConfirmed &&
            (prev.route.isPreliminary || prev.route.methodologyStatus !== 'curator_confirmed');
          const remoteDiagKey = res.diagnosticUpdatedAtIso || '';
          const localDiagKey = prev.route.curatorOverride?.updatedAt || '';
          const diagNewer = Boolean(remoteDiagKey && remoteDiagKey !== localDiagKey);

          if (levelChanged || statusChanged || diagNewer) {
            const { scores: effectivePointA } = res.expertScores
              ? resolveEffectiveSkillScores(
                  prev.onboarding.initialScores,
                  res.expertScores as ExpertSkillScores
                )
              : { scores: prev.route.curatorDiagnosticScores ?? prev.confirmedScores };
            const { scores: effectivePointB } = res.pointBScores
              ? resolveEffectiveSkillScores(
                  effectivePointA,
                  res.pointBScores as ExpertSkillScores
                )
              : { scores: prev.route.pointBScores };

            const override: CuratorRouteOverride | undefined =
              res.priorityOrder && res.priorityOrder.length === 6
                ? {
                    updatedAt: remoteDiagKey || prev.route.curatorOverride?.updatedAt || formatNowRu(),
                    curatorName: nextCuratorName || 'Куратор клуба',
                    note: 'Маршрут обновлён куратором.',
                    priorityOrder: res.priorityOrder as SkillId[],
                    levelOverrides:
                      (res.levelOverrides as Partial<Record<SkillId, DifficultyLevel>>) ?? {},
                    diagnosticScores: effectivePointA,
                    pointBScores: res.pointBScores ? effectivePointB : undefined,
                  }
                : prev.route.curatorOverride
                  ? {
                      ...prev.route.curatorOverride,
                      updatedAt: remoteDiagKey || prev.route.curatorOverride.updatedAt,
                      diagnosticScores: effectivePointA,
                    }
                  : remoteDiagKey
                    ? {
                        updatedAt: remoteDiagKey,
                        curatorName: nextCuratorName || 'Куратор клуба',
                        note: 'Маршрут подтверждён куратором.',
                        priorityOrder: prev.route.prioritySkills,
                        levelOverrides: {},
                        diagnosticScores: effectivePointA,
                      }
                    : undefined;

            nextRoute = generatePersonalRoute({
              directionId: prev.onboarding.directionId,
              primaryGoalId: prev.onboarding.primaryGoalId,
              primaryGoal: prev.onboarding.primaryGoal ?? prev.onboarding.goal12Weeks,
              selectedWishes: prev.onboarding.selectedQualities,
              scores: prev.onboarding.initialScores,
              selectedLevel: targetLevel,
              cycleNumber: prev.route.cycleNumber,
              startedAt: prev.route.startedAt,
              currentWeek: prev.route.currentWeek,
              isPreliminary: !remoteIsConfirmed && Boolean(prev.route.isPreliminary),
              expertDiagnosticScores:
                (res.expertScores as ExpertSkillScores) ?? prev.route.expertDiagnosticScores,
              curatorDiagnosticScores: effectivePointA,
              pointBScores: res.pointBScores ? effectivePointB : prev.route.pointBScores,
              curatorOverride: override,
            });
            nextConfirmedScores = res.pointBScores ? effectivePointB! : effectivePointA;
            if (levelChanged) {
              nextOnboarding = {
                ...prev.onboarding,
                levelAssessment: {
                  ...prev.onboarding.levelAssessment,
                  selected_level: targetLevel,
                  level_was_changed: true,
                  level_updated_at: remoteDiagKey || new Date().toISOString(),
                },
              };
            }
            routeChanged = true;
          }
        }

        if (!linksChanged && !routeChanged) {
          return prev;
        }
        return {
          ...prev,
          user: linksChanged
            ? {
                ...prev.user,
                curatorName: nextCuratorName,
                curatorChatLink: nextCuratorLink,
                communityChatLink: nextClubLink,
              }
            : prev.user,
          onboarding: nextOnboarding,
          route: nextRoute,
          confirmedScores: nextConfirmedScores,
        };
      });
    });
    return () => {
      cancelled = true;
    };
  }, [activeUserTgId]);

  const catalogLessons: Lesson[] = (() => {
    const levelLabelMap: Record<1 | 2 | 3, string> = {
      1: 'Новичок',
      2: 'Средний',
      3: 'Профи',
    };

    return serverLessons
      .filter((entry) => entry.publishStatus === 'published')
      .map((entry) => {
        const cleanInstruction = (entry.instruction || '').trim();
        return {
          id: entry.id,
          skillId: (entry.skillId as SkillId) || 'technique',
          level: entry.internalLevel || 1,
          levelLabel: levelLabelMap[entry.internalLevel || 1] || 'Новичок',
          title: entry.title || 'Новый урок',
          subtitle: (entry.benefit || '').trim(),
          teacher: 'Кристина Кулакова',
          durationMinutes: entry.durationMinutes || 8,
          bpm: '—',
          heelsHeight: 'По уровню',
          description: (entry.description || '').trim(),
          practiceTask: cleanInstruction,
          criteria: cleanInstruction
            ? ['Посмотреть урок целиком', 'Закрепить связку под музыку']
            : [],
          chapters: [],
          visualTheme:
            entry.accessType === 'bonus' || entry.accessType === 'choreography'
              ? 'hot_pink'
              : 'noir',
          issueCode:
            entry.accessType === 'choreography'
              ? 'ХОРЕО'
              : entry.accessType === 'bonus'
                ? 'BONUS'
                : 'УРОК',
          accessType: entry.accessType || 'route',
        };
      });
  })();

  return {
    state,
    catalogLessons,
    refreshCatalogLessons,
    loginAsReturningMember,
    loginAsNewMember,
    logout,
    setSubscriptionStatus,
    refreshSubscription,
    claimSubscriptionByEmail,
    startApiCheckout,
    completeOnboarding,
    toggleLessonWatched,
    recordLessonWatchProgress,
    toggleLessonSaved,
    toggleMoodboardSaved,
    toggleEventBooking,
    submitVideo,
    syncSubmissionFromServer,
    curatorStartReview,
    curatorReviewSubmission,
    curatorPublishExpertDiagnostic,
    curatorUpdateRoute,
    changeMemberLevel,
    setCurrentWeek,
    sendCuratorMessage,
    markAllNotificationsRead,
    togglePostLike,
    addPostComment,
    createCommunityPost,
    finishCurrentCycleAndStartNew,
    resetOnboardingForPreview,
    resetAllMemberData,
  };
}
