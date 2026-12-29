import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  Compass,
  Eye,
  Home,
  LifeBuoy,
  Menu,
  MessageCircle,
  PlayCircle,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { openExternalCheckout } from './api/subscriptionApi';
import {
  hasOnboardingDraft,
  OnboardingWizard,
  PointAUploadModal,
  PreAccessCountdownScreen,
  SubscriptionGateScreen,
  TelegramEntryScreen,
} from './components/AuthAndOnboarding';
import { CuratorDrawer } from './components/CuratorDrawer';
import { BrandStarSticker } from './components/EditorialAccents';
import { LegalDocumentModal } from './components/LegalDocumentModal';
import { LessonDetailModal } from './components/LessonDetailModal';
import { UserAvatar } from './components/UserAvatar';
import type { LegalDocId } from './data/legalDocs';
import { getAssignedLessonWeekMap, resolveCatalogLesson } from './engine/routeEngine';
import { ClubScreen } from './screens/ClubScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LessonsScreen } from './screens/LessonsScreen';
import { ProgressProfileScreen } from './screens/ProgressProfileScreen';
import { RouteScreen } from './screens/RouteScreen';
import { useClubStore } from './store/useClubStore';
import { StaffRole, TabId } from './types/club';
import { hapticNotification, hapticSelection } from './utils/haptics';

const NAV_ITEMS: {
  id: TabId;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string; fill?: string; strokeWidth?: number }>;
}[] = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'route', label: 'Мой путь', shortLabel: 'Путь', icon: Compass },
  { id: 'profile', label: 'Профиль', icon: User },
];

export default function App() {
  const {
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
    togglePostLike,
    addPostComment,
    createCommunityPost,
    finishCurrentCycleAndStartNew,
    resetAllMemberData,
  } = useClubStore();

  const isStaffMode = useMemo(
    () => new URLSearchParams(window.location.search).get('staff') === '1',
    []
  );

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [clubInitialSubTab, setClubInitialSubTab] = useState<'chats' | 'events' | 'media'>('chats');
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [curatorOpen, setCuratorOpen] = useState(false);
  const [curatorMode, setCuratorMode] = useState<'chat' | 'studio' | 'stats'>('chat');
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocId | null>(null);
  const [showOnboardingPreview, setShowOnboardingPreview] = useState(false);
  const [showPointAModal, setShowPointAModal] = useState(false);
  const [bypassCountdownPreview, setBypassCountdownPreview] = useState(false);
  const [secretAppBypass, setSecretAppBypass] = useState(false);
  const [showPaywallModal, setShowPaywallModal] = useState(false);
  const [simulatedPaymentTest, setSimulatedPaymentTest] = useState(false);
  const [viewAsStudent, setViewAsStudent] = useState(false);
  const [overrideStaffSession, setOverrideStaffSession] = useState<{
    role: StaffRole;
    passcode: string;
  } | null>(null);
  const logoTapCountRef = useRef(0);
  const logoTapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (logoTapTimerRef.current !== null) {
        window.clearTimeout(logoTapTimerRef.current);
      }
    };
  }, []);

  const assignedWeekMap = useMemo(() => getAssignedLessonWeekMap(state.route), [state.route]);

  // Системная кнопка «Назад» в Telegram закрывает открытую модалку/дровер, а не сворачивает всё приложение
  useEffect(() => {
    const isStaffActive =
      (overrideStaffSession?.role ?? state.user?.staffRole ?? 'member') !== 'member';
    const isCabinetRoot =
      isStaffActive && !viewAsStudent && !showOnboardingPreview && !showPointAModal;
    if (showOnboardingPreview || isCabinetRoot) return;
    const backBtn = window.Telegram?.WebApp?.BackButton;
    if (!backBtn) return;

    const hasModal = Boolean(
      activeLegalDoc || selectedLessonId || curatorOpen || menuOpen || showPointAModal
    );
    if (!hasModal) {
      backBtn.hide();
      return;
    }

    const handleBack = () => {
      if (showPointAModal) {
        setShowPointAModal(false);
      } else if (activeLegalDoc) {
        setActiveLegalDoc(null);
      } else if (selectedLessonId) {
        setSelectedLessonId(null);
      } else if (curatorOpen) {
        setCuratorOpen(false);
      } else if (menuOpen) {
        setMenuOpen(false);
        setConfirmReset(false);
      }
    };

    backBtn.show();
    backBtn.onClick(handleBack);
    return () => {
      backBtn.offClick(handleBack);
      backBtn.hide();
    };
  }, [
    overrideStaffSession?.role,
    state.user?.staffRole,
    viewAsStudent,
    showOnboardingPreview,
    showPointAModal,
    activeLegalDoc,
    selectedLessonId,
    curatorOpen,
    menuOpen,
  ]);

  // 1. Вход через Telegram
  if (!state.isAuthenticated || !state.user) {
    return (
      <TelegramEntryScreen
        onLoginExisting={loginAsReturningMember}
        onLoginNew={loginAsNewMember}
      />
    );
  }

  const effectiveStaffRole: StaffRole =
    overrideStaffSession?.role ?? state.user.staffRole ?? 'member';
  const isStaffUser = effectiveStaffRole !== 'member';
  const isFullTestAccess =
    isStaffUser ||
    Boolean(state.user.studentTestAccessEnabled) ||
    Boolean(state.user.manualAccessGranted);
  const staffRoleLabel =
    effectiveStaffRole === 'tech'
      ? 'Тех. кабинет'
      : effectiveStaffRole === 'owner'
      ? 'Владелец'
      : effectiveStaffRole === 'admin'
      ? 'Админка'
      : 'Куратор';
  const isFullPageCabinet =
    isStaffUser && !viewAsStudent && !showOnboardingPreview && !showPointAModal;
  const canRetakeOnboarding = Boolean(
    !state.onboarding ||
      isFullTestAccess ||
      (state.route?.weeks[3]?.isCheckpointWeek &&
        Boolean(
          state.route.pointBCompletedAtIso ||
            state.submissions.some((s) => s.type === 'point_b' && s.status === 'approved')
        ))
  );

  // 2. Проверка действующей подписки (команда получает доступ без оплаты; past_due пускаем в льготный период)
  // После 4 января (!isAppLocked) пользователи без подписки видят размытый предпросмотр клуба с карточкой оформления подписки.
  const hasAppAccess =
    isStaffUser ||
    state.user.subscriptionStatus === 'active' ||
    state.user.subscriptionStatus === 'past_due';
  const isBlurredPreview = !hasAppAccess && !secretAppBypass && !state.user.isAppLocked;
  if (!hasAppAccess && !secretAppBypass && (state.user.isAppLocked || showPaywallModal)) {
    return (
      <SubscriptionGateScreen
        user={state.user}
        onActivateSubscription={(status) => {
          if (status === 'active') {
            setSimulatedPaymentTest(true);
            setBypassCountdownPreview(false);
            setShowPaywallModal(false);
          }
          setSubscriptionStatus(status);
        }}
        onRefreshSubscription={refreshSubscription}
        onClaimByEmail={claimSubscriptionByEmail}
        onStartApiCheckout={startApiCheckout}
        onBackToPreview={!state.user.isAppLocked ? () => setShowPaywallModal(false) : undefined}
        onSecretEnterApp={() => {
          setSecretAppBypass(true);
          setBypassCountdownPreview(true);
          setShowPaywallModal(false);
        }}
        onLogout={logout}
      />
    );
  }

  // 2.5. До официального открытия приложения (4 января) показываем экран-таймер (команда и тест-режим обходят блокировку)
  if (state.user.isAppLocked && !isFullTestAccess && !bypassCountdownPreview && !secretAppBypass) {
    return (
      <PreAccessCountdownScreen
        user={state.user}
        canBypassPreview={!state.user.subscriptionEnforced || isStaffMode || simulatedPaymentTest}
        onBypassPreview={() => setBypassCountdownPreview(true)}
        onBackToPaywallTest={
          simulatedPaymentTest
            ? () => {
                setSimulatedPaymentTest(false);
                setSubscriptionStatus('none');
              }
            : undefined
        }
        onSecretEnterApp={() => {
          setSecretAppBypass(true);
          setBypassCountdownPreview(true);
        }}
        onRefreshSubscription={refreshSubscription}
        onLogout={logout}
      />
    );
  }

  // 3. Онбординг запускается при нажатии на заметный блок на главной или в меню
  if (showOnboardingPreview) {
    const nextCycle = state.completedCycles.length + 1;
    const prevEndScores = state.onboarding?.initialScores ?? state.completedCycles[0]?.endScores;
    return (
      <OnboardingWizard
        user={state.user}
        cycleNumber={nextCycle}
        initialScoresOverride={prevEndScores}
        canCancel={true}
        onCancel={() => setShowOnboardingPreview(false)}
        onSaveOnboarding={completeOnboarding}
        onSubmitIntroVideo={(video) => {
          submitVideo({
            type: 'diagnostic',
            videoTitle: video.title,
            videoSourceType: video.sourceType,
            videoUrl: video.videoUrl,
            kinescopeVideoId: video.kinescopeVideoId,
            kinescopeEmbedUrl: video.kinescopeEmbedUrl,
            kinescopePlayUrl: video.kinescopePlayUrl,
            kinescopeStatus: video.kinescopeStatus,
            posterUrl: video.posterUrl,
            durationLabel: video.durationLabel,
            memberComment: video.comment,
          });
        }}
        onFinishWizard={() => {
          setShowOnboardingPreview(false);
          setActiveTab('route');
        }}
      />
    );
  }

  if (showPointAModal) {
    return (
      <PointAUploadModal
        user={state.user}
        onSubmitVideo={(video) => {
          submitVideo({
            type: 'diagnostic',
            videoTitle: video.title,
            videoSourceType: video.sourceType,
            videoUrl: video.videoUrl,
            kinescopeVideoId: video.kinescopeVideoId,
            kinescopeEmbedUrl: video.kinescopeEmbedUrl,
            kinescopePlayUrl: video.kinescopePlayUrl,
            kinescopeStatus: video.kinescopeStatus,
            posterUrl: video.posterUrl,
            durationLabel: video.durationLabel,
            memberComment: video.comment,
          });
        }}
        onClose={() => setShowPointAModal(false)}
      />
    );
  }

  // 3.5. Отдельный полноэкранный кабинет для ролей команды (куратор / админ / владелец / тех. спец.)
  if (isFullPageCabinet) {
    return (
      <CuratorDrawer
        open={true}
        displayMode="page"
        initialMode={curatorMode}
        allowStaffTabs={true}
        overrideStaffSession={overrideStaffSession}
        onStaffSessionChange={(session) => {
          setOverrideStaffSession(session);
          if (!session) {
            setCuratorOpen(false);
            setViewAsStudent(false);
          }
        }}
        onSwitchToStudentView={() => setViewAsStudent(true)}
        user={state.user}
        onboarding={state.onboarding}
        route={state.route}
        supportPreference={state.onboarding?.supportPreference}
        levelAssessment={state.onboarding?.levelAssessment ?? null}
        initialScores={state.onboarding?.initialScores}
        watchedLessonIds={state.watchedLessonIds}
        lessonWatchMetrics={state.lessonWatchMetrics}
        messages={state.curatorMessages}
        submissions={state.submissions}
        onClose={() => setViewAsStudent(true)}
        onCatalogUpdated={() => void refreshCatalogLessons()}
        onSyncSubmission={syncSubmissionFromServer}
        onSendMessage={sendCuratorMessage}
        onStartReview={curatorStartReview}
        onReviewSubmission={curatorReviewSubmission}
        onPublishExpertDiagnostic={curatorPublishExpertDiagnostic}
        onUpdateRoute={curatorUpdateRoute}
        onChangeMemberLevel={changeMemberLevel}
      />
    );
  }

  const selectedLesson = selectedLessonId
    ? resolveCatalogLesson(selectedLessonId, catalogLessons)
    : null;

  const openCurator = (mode: 'chat' | 'studio' | 'stats' = 'chat') => {
    setCuratorMode(mode);
    if (isStaffUser) {
      setViewAsStudent(false);
    } else {
      setCuratorOpen(true);
    }
    setMenuOpen(false);
  };

  const handleNavigate = (tab: TabId, subSection?: string) => {
    hapticSelection();
    setActiveTab(tab);
    if (tab === 'club') {
      if (subSection === 'events' || subSection === 'media' || subSection === 'chats') {
        setClubInitialSubTab(subSection);
      } else {
        setClubInitialSubTab('chats');
      }
    }
    setMenuOpen(false);
  };

  const handleLogoTap = () => {
    if (logoTapTimerRef.current !== null) {
      window.clearTimeout(logoTapTimerRef.current);
      logoTapTimerRef.current = null;
    }

    logoTapCountRef.current += 1;

    if (logoTapCountRef.current >= 10) {
      logoTapCountRef.current = 0;
      hapticNotification('success');
      openCurator('studio');
      return;
    }

    logoTapTimerRef.current = window.setTimeout(() => {
      logoTapCountRef.current = 0;
      logoTapTimerRef.current = null;
    }, 2500);

    if (activeTab !== 'home') {
      handleNavigate('home');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F6] text-[#111111]">
      {/* Clean Sticky Header */}
      <header
        className="sticky top-0 z-30 border-b border-[#EAE3E6]/65 bg-[#FAF8F6]/90 backdrop-blur-md"
        style={{ paddingTop: 'var(--hhc-top-inset, env(safe-area-inset-top, 0px))' }}
      >
        <div className="mx-auto flex h-[52px] max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Clean Italic Condensed Brand Wordmark */}
          <div className="flex items-center min-w-0">
            <button
              type="button"
              onClick={handleLogoTap}
              className="flex select-none items-center gap-2 text-left transition-opacity hover:opacity-80 active:scale-[0.98]"
            >
              <BrandStarSticker className="shrink-0" />
              <span className="font-display truncate text-[20px] leading-none tracking-[-0.01em] uppercase text-[#111111] sm:text-[22px]">
                HIGH HEELS CLUB
              </span>
            </button>
          </div>

          {/* Desktop 5-tab navigation */}
          <nav
            className="hidden items-center gap-6 md:flex"
            aria-label="Основная навигация"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`relative py-1 text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'text-[#E91E78]' : 'text-[#6F686C] hover:text-[#111111]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute right-0 -bottom-[15px] left-0 h-0.5 bg-[#E91E78]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Staff shortcut (if staff) + Avatar + Menu */}
          <div className="flex items-center gap-1.5 shrink-0">
            {isStaffUser && (
              <button
                type="button"
                onClick={() => openCurator('studio')}
                className="flex h-8 items-center gap-1 rounded-full bg-[#111111] px-2.5 text-[10.5px] font-extrabold text-white transition-colors hover:bg-[#E91E78]"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>{staffRoleLabel}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNavigate('profile')}
              className="flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-100 ease-out active:scale-95"
              aria-label="Профиль участницы"
            >
              <UserAvatar
                photoUrl={state.user.photoUrl}
                firstName={state.user.firstName}
                fallbackMode="initial"
                className="h-8 w-8 ring-2 ring-[#E91E78]"
              />
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#111111] transition-transform duration-100 ease-out hover:bg-black/5 active:scale-95"
              aria-label="Меню клуба"
            >
              <Menu className="h-5 w-5" strokeWidth={1.85} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`mx-auto max-w-5xl px-4 pb-28 pt-3 sm:px-6 md:pb-12 ${
          isBlurredPreview ? 'pointer-events-none select-none opacity-85 blur-[5px]' : ''
        }`}
        aria-hidden={isBlurredPreview || undefined}
      >
        {isStaffUser && viewAsStudent && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[16px] bg-[#111111] px-3.5 py-2.5 text-xs text-white shadow-sm">
            <div className="flex min-w-0 items-center gap-2">
              <Eye className="h-4 w-4 shrink-0 text-[#FF8DC7]" />
              <span className="truncate font-bold">
                Режим просмотра: глазами ученицы · {staffRoleLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setViewAsStudent(false)}
              className="shrink-0 rounded-full bg-[#E91E78] px-3.5 py-1.5 text-[11px] font-extrabold text-white transition-colors hover:bg-[#ff3b93]"
            >
              ← В кабинет
            </button>
          </div>
        )}

        {state.user.subscriptionStatus === 'past_due' && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[#D94343]/30 bg-[#D94343]/10 px-3.5 py-2.5 text-xs">
            <div className="min-w-0 flex-1">
              <p className="font-extrabold text-[#D94343]">
                Не прошла оплата продления
                {state.user.graceUntilLabel ? ` · доступ до ${state.user.graceUntilLabel}` : ''}
              </p>
              <p className="mt-0.5 text-[11px] text-[#111111]/80">
                Обнови карту в GetCourse, чтобы обучение не прервалось.
              </p>
            </div>
            {state.user.checkoutUrl && (
              <button
                type="button"
                onClick={() => openExternalCheckout(state.user!.checkoutUrl!)}
                className="shrink-0 rounded-full bg-[#D94343] px-3.5 py-1.5 text-[11px] font-extrabold text-white uppercase"
              >
                Обновить →
              </button>
            )}
          </div>
        )}

        {state.user.isPreLaunch && !isFullTestAccess && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-[16px] border border-[#E91E78]/25 bg-[#FCD6E7]/50 px-3.5 py-2.5 text-xs">
            <p className="font-semibold text-[#111111]">
              Доступ к урокам и оплаченный месяц начнутся{' '}
              <strong className="font-extrabold text-[#E91E78]">
                {state.user.lessonsStartLabel || '11 января'}
              </strong>
              . Сейчас открыты онбординг и сдача Точки А.
            </p>
          </div>
        )}

        {state.user.studentTestAccessEnabled && !isStaffUser && (
          <div className="mb-3 rounded-[16px] border border-[#E91E78]/30 bg-[#FCD6E7]/50 px-3.5 py-2 text-[11.5px] font-bold text-[#111111]">
            Временный тестовый доступ: все уроки и контрольная неделя открыты для проверки.
          </div>
        )}

        {activeTab === 'home' && (
          <HomeScreen
            state={state}
            catalogLessons={catalogLessons}
            hasDraft={hasOnboardingDraft(state.user.telegramId)}
            onNavigate={handleNavigate}
            onOpenLesson={setSelectedLessonId}
            onOpenCurator={openCurator}
            onOpenOnboarding={() => setShowOnboardingPreview(true)}
            onOpenPointAUpload={() => setShowPointAModal(true)}
          />
        )}

        {activeTab === 'route' && (
          <RouteScreen
            state={state}
            catalogLessons={catalogLessons}
            onOpenLesson={setSelectedLessonId}
            onSelectCurrentWeek={setCurrentWeek}
            onSubmitDiagnostic={submitVideo}
            onOpenCuratorStudio={() => openCurator('studio')}
            onStartOnboarding={() => setShowOnboardingPreview(true)}
            onOpenPointAUpload={() => setShowPointAModal(true)}
          />
        )}

        {activeTab === 'lessons' && (
          <LessonsScreen
            state={state}
            catalogLessons={catalogLessons}
            onOpenLesson={setSelectedLessonId}
            onToggleSaved={toggleLessonSaved}
          />
        )}

        {activeTab === 'club' && (
          <ClubScreen
            state={state}
            initialSubTab={clubInitialSubTab}
            onToggleEventBooking={toggleEventBooking}
            onTogglePostLike={togglePostLike}
            onAddComment={addPostComment}
            onCreatePost={createCommunityPost}
            onToggleMoodboardSaved={toggleMoodboardSaved}
            onOpenCuratorChat={() => openCurator('chat')}
          />
        )}

        {activeTab === 'profile' && (
          <ProgressProfileScreen
            state={state}
            catalogLessons={catalogLessons}
            onOpenLesson={setSelectedLessonId}
            onOpenCurator={openCurator}
            onSetSubscriptionStatus={setSubscriptionStatus}
            onChangeMemberLevel={changeMemberLevel}
            onFinishCycle={finishCurrentCycleAndStartNew}
            onStartOnboarding={() => setShowOnboardingPreview(true)}
            canRetakeOnboarding={canRetakeOnboarding}
            onResetOnboardingPreview={() => {
              setActiveTab('home');
            }}
            onOpenLegalDoc={setActiveLegalDoc}
            onLogout={logout}
          />
        )}
      </main>

      {isBlurredPreview && (
        <div className="fixed inset-x-0 bottom-[90px] z-40 px-4 md:bottom-8">
          <div className="mx-auto max-w-md rounded-[24px] border border-[#E91E78]/30 bg-white/95 p-5 shadow-[0_20px_50px_rgba(17,17,17,0.22)] backdrop-blur-xl">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#FCD6E7] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#E91E78] uppercase">
                Предпросмотр клуба
              </span>
            </div>
            <h2 className="font-display mt-2 text-[28px] leading-[0.94] uppercase text-[#111111]">
              ДОСТУП <span className="text-[#E91E78]">ПО ПОДПИСКЕ</span>
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6F686C]">
              Оформи подписку HIGH HEELS CLUB, чтобы открыть персональный маршрут, 6 уроков в месяц и разбор от куратора.
            </p>
            <div className="mt-3.5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setShowPaywallModal(true)}
                className="flex min-h-[46px] w-full items-center justify-center rounded-full bg-[#E91E78] px-5 text-xs font-extrabold text-white uppercase shadow-club-card transition-colors hover:bg-[#111111]"
              >
                Оформить подписку · 2 990 ₽ / мес
              </button>
              <button
                type="button"
                onClick={() => setShowPaywallModal(true)}
                className="flex min-h-[38px] w-full items-center justify-center rounded-full border border-[#EAE3E6] bg-[#FAF8F6] px-4 text-[11.5px] font-bold text-[#111111] transition-colors hover:border-[#E91E78] hover:text-[#E91E78]"
              >
                Я уже оплатила по email
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sculptural Wave Bottom Dock: 3 Primary Tabs (Главная · Мой путь · Профиль) */}
      <nav
        className="pointer-events-none fixed right-0 bottom-0 left-0 z-40 bg-gradient-to-t from-[#FAF8F6] via-[#FAF8F6]/85 to-transparent px-4 pt-4 md:hidden"
        style={{
          paddingBottom: 'max(10px, var(--hhc-bottom-inset, env(safe-area-inset-bottom, 0px)))',
        }}
        aria-label="Мобильная навигация"
      >
        <div className="pointer-events-auto relative mx-auto h-[76px] w-full max-w-[340px]">
          {/* Curved wave frosted white dock surface with central cradle */}
          <svg
            viewBox="0 0 340 64"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[64px] w-full drop-shadow-[0_10px_22px_rgba(17,17,17,0.09)]"
          >
            <path
              d="M28 0 H116 C132 0 136 26 170 26 C204 26 208 0 224 0 H312 C327.5 0 340 12.5 340 28 V36 C340 51.5 327.5 64 312 64 H28 C12.5 64 0 51.5 0 36 V28 C0 12.5 12.5 0 28 0 Z"
              fill="rgba(255,255,255,0.95)"
              stroke="rgba(230,220,224,0.9)"
              strokeWidth="1"
            />
          </svg>

          {/* Center glossy 3D rose-glass sphere for «Мой путь» */}
          <motion.button
            type="button"
            aria-label="Мой путь"
            aria-current={activeTab === 'route' ? 'page' : undefined}
            onClick={() => handleNavigate('route')}
            animate={{
              scale: activeTab === 'route' ? 1.07 : 1,
              y: activeTab === 'route' ? -3 : 0,
            }}
            whileTap={{ scale: 0.93 }}
            transition={{ type: 'spring', stiffness: 460, damping: 26 }}
            className={`absolute top-0 left-1/2 z-20 flex h-[54px] w-[54px] -translate-x-1/2 items-center justify-center rounded-full text-white select-none ${
              activeTab === 'route' ? 'ring-2 ring-white/80' : ''
            }`}
            style={{
              background: 'linear-gradient(145deg, #FF79BA 0%, #E91E78 52%, #B8105C 100%)',
              boxShadow:
                activeTab === 'route'
                  ? '0 12px 26px rgba(233,30,120,0.44), 0 3px 8px rgba(233,30,120,0.28), inset 0 2px 4px rgba(255,255,255,0.6), inset 0 -3px 6px rgba(130,10,62,0.35)'
                  : '0 9px 20px rgba(233,30,120,0.34), 0 2px 6px rgba(233,30,120,0.2), inset 0 2px 4px rgba(255,255,255,0.52), inset 0 -3px 6px rgba(130,10,62,0.3)',
            }}
          >
            <Compass className="h-[22px] w-[22px]" strokeWidth={2.1} />
          </motion.button>

          {/* Side wings: Главная (left) · Мой путь (center label) · Профиль (right) */}
          <div className="absolute inset-x-2 bottom-0 z-10 flex h-[64px] items-center justify-between">
            {[NAV_ITEMS[0], NAV_ITEMS[2]].map((item, idx) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <React.Fragment key={item.id}>
                  <div className="flex flex-1 items-center justify-center px-1">
                    <motion.button
                      type="button"
                      layout
                      aria-label={item.label}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => handleNavigate(item.id)}
                      transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                      whileTap={{ scale: 0.94 }}
                      className={`flex h-[42px] items-center justify-center gap-1.5 rounded-full select-none transition-colors ${
                        active
                          ? 'w-full max-w-[116px] bg-gradient-to-br from-[#FFE8F2] to-[#FCD6E7] px-3 text-[#E91E78] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_3px_10px_rgba(233,30,120,0.14)]'
                          : 'w-[52px] text-[#7A7276] hover:text-[#111111]'
                      }`}
                    >
                      <Icon
                        className={active ? 'h-[17px] w-[17px] shrink-0' : 'h-[20px] w-[20px] shrink-0'}
                        strokeWidth={active ? 2.2 : 1.85}
                      />
                      {active && (
                        <span className="truncate text-[11px] font-extrabold leading-none text-[#111111] whitespace-nowrap">
                          {item.label}
                        </span>
                      )}
                    </motion.button>
                  </div>

                  {idx === 0 && (
                    <div className="flex w-[72px] shrink-0 flex-col items-center justify-end self-stretch pb-[9px]">
                      <span
                        className={`text-[9.5px] leading-none whitespace-nowrap ${
                          activeTab === 'route'
                            ? 'font-extrabold text-[#E91E78]'
                            : 'font-semibold text-[#8A8085]'
                        }`}
                      >
                        Мой путь
                      </span>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Slide-out Utility & Demo Menu Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#111111]/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Меню клуба"
        >
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setConfirmReset(false);
            }}
            className="flex-1"
            aria-label="Закрыть меню"
          />

          <div
            className="flex h-full w-[300px] max-w-[85vw] flex-col justify-between bg-[#FAF8F6] px-5 pb-5 pb-safe shadow-club-floating"
            style={{
              paddingTop: 'calc(var(--hhc-top-inset, env(safe-area-inset-top, 0px)) + 16px)',
            }}
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#EAE3E6] pb-4">
                <div>
                  <p className="font-display text-2xl uppercase text-[#111111]">HIGH HEELS CLUB</p>
                  <p className="text-xs text-[#6F686C]">{state.user.tariffLabel}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmReset(false);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white border border-[#EAE3E6] text-[#111111]"
                  aria-label="Закрыть меню"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-1.5">
                {isStaffUser && (
                  <button
                    type="button"
                    onClick={() => openCurator('studio')}
                    className="flex min-h-[46px] w-full items-center gap-3 rounded-xl bg-[#111111] px-3.5 py-2 text-left text-sm font-extrabold leading-snug text-white transition-colors hover:bg-[#E91E78]"
                  >
                    <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#FCD6E7]" />
                    <span>{staffRoleLabel} · открыть кабинет</span>
                  </button>
                )}
                {canRetakeOnboarding && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setShowOnboardingPreview(true);
                    }}
                    className="flex min-h-[46px] w-full items-center gap-3 rounded-xl bg-[#FCD6E7]/65 px-3.5 py-2 text-left text-sm font-bold leading-snug text-[#111111] hover:bg-[#FCD6E7]"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 text-[#E91E78]" />
                    <span>{state.onboarding ? 'Анкета за новый месяц' : 'Пройти анкету'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleNavigate('route')}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-bold leading-snug text-[#111111] hover:bg-white"
                >
                  <Compass className="h-4 w-4 shrink-0 text-[#E91E78]" />
                  <span>Мой путь</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('lessons')}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-bold leading-snug text-[#111111] hover:bg-white"
                >
                  <PlayCircle className="h-4 w-4 shrink-0 text-[#E91E78]" />
                  <span>Уроки и рутины</span>
                </button>
                <a
                  href={state.user.curatorChatLink || 'https://t.me/kkulakova_bot'}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-bold leading-snug text-[#111111] hover:bg-white"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#E91E78]" />
                  <span>Чат с куратором ({state.user.curatorName})</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const url = state.user!.supportUrl || 'https://t.me/kkulakova_bot';
                    setMenuOpen(false);
                    const tg = window.Telegram?.WebApp;
                    if (url.startsWith('https://t.me/') && typeof tg?.openTelegramLink === 'function') {
                      tg.openTelegramLink(url);
                    } else if (typeof tg?.openLink === 'function') {
                      tg.openLink(url);
                    } else {
                      window.open(url, '_blank', 'noopener,noreferrer');
                    }
                  }}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-bold leading-snug text-[#111111] hover:bg-white"
                >
                  <LifeBuoy className="h-4 w-4 shrink-0 text-[#E91E78]" />
                  <span>Служба поддержки</span>
                </button>

                {isStaffMode && (
                  <div className="mt-3 space-y-1 border-t border-[#EAE3E6] pt-3">
                    <button
                      type="button"
                      onClick={() => openCurator('studio')}
                      className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-xs font-bold leading-snug text-[#111111] hover:bg-white"
                    >
                      <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#E91E78]" />
                      <span>Панель команды / Админка</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openCurator('stats')}
                      className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-xs font-bold leading-snug text-[#111111] hover:bg-white"
                    >
                      <BarChart3 className="h-4 w-4 shrink-0 text-[#E91E78]" />
                      <span>Аналитика PM</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3 border-t border-[#EAE3E6] pt-4">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#EAE3E6] bg-white px-3 text-xs font-bold text-[#6F686C] transition-colors hover:border-[#D94343]/40 hover:text-[#D94343]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Сбросить всё (как первый вход)</span>
                </button>
              ) : (
                <div className="space-y-2 rounded-xl border border-[#D94343]/30 bg-[#D94343]/8 p-3">
                  <p className="text-[11px] font-bold text-[#111111]">
                    Сбросить анкету и прогресс?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetAllMemberData();
                        setConfirmReset(false);
                        setMenuOpen(false);
                        setShowOnboardingPreview(false);
                        setSelectedLessonId(null);
                        setCuratorOpen(false);
                        setActiveTab('home');
                      }}
                      className="min-h-[34px] flex-1 rounded-full bg-[#D94343] px-3 text-[11px] font-extrabold text-white"
                    >
                      Да, сбросить
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="min-h-[34px] rounded-full border border-[#EAE3E6] bg-white px-3 text-[11px] font-bold text-[#6F686C]"
                    >
                      Отмена
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1 px-2 text-[11px] text-[#8E8589]">
                <p className="text-[10px] font-bold tracking-wide text-[#9A9195] uppercase">
                  Документы
                </p>
                <div className="flex flex-col items-start gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setActiveLegalDoc('offer');
                    }}
                    className="text-left font-medium text-[#8E8589] underline decoration-[#CFC7CB] underline-offset-2 transition-colors hover:text-[#3E393C]"
                  >
                    Публичная оферта
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setActiveLegalDoc('privacy');
                    }}
                    className="text-left font-medium text-[#8E8589] underline decoration-[#CFC7CB] underline-offset-2 transition-colors hover:text-[#3E393C]"
                  >
                    Политика обработки персональных данных
                  </button>
                </div>
              </div>

              <div className="px-2 text-xs text-[#6F686C]">
                <p className="font-bold text-[#111111]">
                  {state.user.firstName} ({state.user.username})
                </p>
                <p>Доступ до {state.user.subscriptionValidUntil}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lesson Detail & Video Submission Modal */}
      <LessonDetailModal
        lesson={selectedLesson}
        memberTelegramId={state.user.telegramId}
        assignedWeeks={selectedLesson ? assignedWeekMap[selectedLesson.id] ?? [] : []}
        isFirstRouteLesson={
          selectedLesson
            ? selectedLesson.id === 'tech-1' ||
              selectedLesson.id === state.route?.weeks[0]?.assignedLessonIds[0] ||
              selectedLesson.id ===
                state.route?.weeks.find(
                  (w) => w.weekNumber === Math.min(4, Math.max(1, state.route?.currentWeek ?? 1))
                )?.assignedLessonIds[0]
            : false
        }
        isWatched={selectedLesson ? state.watchedLessonIds.includes(selectedLesson.id) : false}
        watchMetric={selectedLesson ? state.lessonWatchMetrics[selectedLesson.id] : undefined}
        isSaved={selectedLesson ? state.savedLessonIds.includes(selectedLesson.id) : false}
        submissions={state.submissions}
        onClose={() => setSelectedLessonId(null)}
        onToggleWatched={toggleLessonWatched}
        onRecordWatchProgress={recordLessonWatchProgress}
        onToggleSaved={toggleLessonSaved}
        onSubmitPractice={submitVideo}
      />

      {/* Curator Chat (& Staff PIN Login modal via 10 logo taps or ?staff=1) */}
      <CuratorDrawer
        open={curatorOpen}
        displayMode="modal"
        initialMode={curatorMode}
        allowStaffTabs={isStaffMode || isStaffUser}
        overrideStaffSession={overrideStaffSession}
        onStaffSessionChange={(session) => {
          setOverrideStaffSession(session);
          if (session) {
            setCuratorOpen(false);
            setViewAsStudent(false);
          }
        }}
        onSwitchToStudentView={() => {
          setCuratorOpen(false);
          setViewAsStudent(true);
        }}
        user={state.user}
        onboarding={state.onboarding}
        route={state.route}
        supportPreference={state.onboarding?.supportPreference}
        levelAssessment={state.onboarding?.levelAssessment ?? null}
        initialScores={state.onboarding?.initialScores}
        watchedLessonIds={state.watchedLessonIds}
        lessonWatchMetrics={state.lessonWatchMetrics}
        messages={state.curatorMessages}
        submissions={state.submissions}
        onClose={() => setCuratorOpen(false)}
        onCatalogUpdated={() => void refreshCatalogLessons()}
        onSyncSubmission={syncSubmissionFromServer}
        onSendMessage={sendCuratorMessage}
        onStartReview={curatorStartReview}
        onReviewSubmission={curatorReviewSubmission}
        onPublishExpertDiagnostic={curatorPublishExpertDiagnostic}
        onUpdateRoute={curatorUpdateRoute}
        onChangeMemberLevel={changeMemberLevel}
      />

      <LegalDocumentModal
        docId={activeLegalDoc}
        onClose={() => setActiveLegalDoc(null)}
      />
    </div>
  );
}
