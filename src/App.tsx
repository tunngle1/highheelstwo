import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Compass,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  PlayCircle,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  OnboardingWizard,
  SubscriptionGateScreen,
  TelegramEntryScreen,
} from './components/AuthAndOnboarding';
import { CuratorDrawer } from './components/CuratorDrawer';
import { LessonDetailModal } from './components/LessonDetailModal';
import { UserAvatar } from './components/UserAvatar';
import { LESSON_MAP } from './data/lessons';
import { getAssignedLessonWeekMap } from './engine/routeEngine';
import { ClubScreen } from './screens/ClubScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LessonsScreen } from './screens/LessonsScreen';
import { ProgressProfileScreen } from './screens/ProgressProfileScreen';
import { RouteScreen } from './screens/RouteScreen';
import { useClubStore } from './store/useClubStore';
import { TabId } from './types/club';
import { hapticSelection } from './utils/haptics';

const NAV_ITEMS: {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string; fill?: string; strokeWidth?: number }>;
}[] = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'route', label: 'Мой путь', icon: TrendingUp },
  { id: 'lessons', label: 'Уроки', icon: PlayCircle },
  { id: 'club', label: 'Клуб', icon: Users },
  { id: 'profile', label: 'Профиль', icon: User },
];

export default function App() {
  const {
    state,
    loginAsReturningMember,
    loginAsNewMember,
    logout,
    setSubscriptionStatus,
    completeOnboarding,
    toggleLessonWatched,
    recordLessonWatchProgress,
    toggleLessonSaved,
    toggleMoodboardSaved,
    toggleEventBooking,
    submitVideo,
    curatorStartReview,
    curatorReviewSubmission,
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
  } = useClubStore();

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [clubInitialSubTab, setClubInitialSubTab] = useState<'community' | 'events' | 'media'>('community');
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [curatorOpen, setCuratorOpen] = useState(false);
  const [curatorMode, setCuratorMode] = useState<'chat' | 'studio' | 'stats'>('chat');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showOnboardingPreview, setShowOnboardingPreview] = useState(false);

  const assignedWeekMap = useMemo(() => getAssignedLessonWeekMap(state.route), [state.route]);
  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  // Системная кнопка «Назад» в Telegram закрывает открытую модалку/дровер, а не сворачивает всё приложение
  useEffect(() => {
    if (showOnboardingPreview) return;
    const backBtn = window.Telegram?.WebApp?.BackButton;
    if (!backBtn) return;

    const hasModal = Boolean(
      selectedLessonId || curatorOpen || notificationsOpen || menuOpen
    );
    if (!hasModal) {
      backBtn.hide();
      return;
    }

    const handleBack = () => {
      if (selectedLessonId) {
        setSelectedLessonId(null);
      } else if (curatorOpen) {
        setCuratorOpen(false);
      } else if (notificationsOpen) {
        setNotificationsOpen(false);
      } else if (menuOpen) {
        setMenuOpen(false);
      }
    };

    backBtn.show();
    backBtn.onClick(handleBack);
    return () => {
      backBtn.offClick(handleBack);
      backBtn.hide();
    };
  }, [showOnboardingPreview, selectedLessonId, curatorOpen, notificationsOpen, menuOpen]);

  // 1. Вход через Telegram
  if (!state.isAuthenticated || !state.user) {
    return (
      <TelegramEntryScreen
        onLoginExisting={loginAsReturningMember}
        onLoginNew={loginAsNewMember}
      />
    );
  }

  // 2. Проверка действующей подписки
  if (state.user.subscriptionStatus !== 'active') {
    return (
      <SubscriptionGateScreen
        user={state.user}
        onActivateSubscription={setSubscriptionStatus}
        onLogout={logout}
      />
    );
  }

  // 3. Онбординг запускается при нажатии на заметный блок «Определи свой вектор»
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
        onComplete={(params) => {
          completeOnboarding(params);
          setShowOnboardingPreview(false);
          setActiveTab('route');
        }}
      />
    );
  }

  const selectedLesson = selectedLessonId ? LESSON_MAP[selectedLessonId] ?? null : null;

  const openCurator = (mode: 'chat' | 'studio' | 'stats' = 'chat') => {
    setCuratorMode(mode);
    setCuratorOpen(true);
    setMenuOpen(false);
  };

  const handleNavigate = (tab: TabId, subSection?: string) => {
    hapticSelection();
    setActiveTab(tab);
    if (tab === 'club') {
      if (subSection === 'events' || subSection === 'media' || subSection === 'community') {
        setClubInitialSubTab(subSection);
      } else {
        setClubInitialSubTab('community');
      }
    }
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F6] text-[#111111]">
      {/* Clean Sticky Header */}
      <header
        className="sticky top-0 z-30 border-b border-[#EAE3E6]/80 bg-[#FAF8F6]/95 backdrop-blur-md"
        style={{ paddingTop: 'var(--hhc-top-inset, env(safe-area-inset-top, 0px))' }}
      >
        <div className="mx-auto flex h-[56px] max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Star badge + Italic Condensed Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="flex items-center gap-2 text-left transition-opacity hover:opacity-85"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E91E78] text-white shadow-xs">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>
              <span className="font-display truncate text-[21px] leading-none uppercase text-[#111111] sm:text-[23px]">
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
                    <span className="absolute right-0 -bottom-[17px] left-0 h-0.5 bg-[#E91E78]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Bell + Circular Pink Initial Avatar + Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#111111] transition-colors hover:bg-black/5"
              aria-label="Уведомления"
            >
              <Bell className="h-[19px] w-[19px]" strokeWidth={1.9} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#E91E78] ring-2 ring-[#FAF8F6]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('profile')}
              className="flex h-9 w-9 items-center justify-center rounded-full transition-transform active:scale-95"
              aria-label="Профиль участницы"
            >
              <UserAvatar
                photoUrl={state.user.photoUrl}
                firstName={state.user.firstName}
                fallbackMode="initial"
                className="h-9 w-9 ring-2 ring-[#E91E78]/35"
              />
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#111111] transition-colors hover:bg-black/5"
              aria-label="Меню клуба и демо-режимы"
            >
              <Menu className="h-5 w-5" strokeWidth={1.9} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-3 sm:px-6 md:pb-12">
        {activeTab === 'home' && (
          <HomeScreen
            state={state}
            onNavigate={handleNavigate}
            onOpenLesson={setSelectedLessonId}
            onOpenCurator={openCurator}
            onOpenOnboarding={() => setShowOnboardingPreview(true)}
          />
        )}

        {activeTab === 'route' && (
          <RouteScreen
            state={state}
            onOpenLesson={setSelectedLessonId}
            onSelectCurrentWeek={setCurrentWeek}
            onSubmitDiagnostic={submitVideo}
            onOpenCuratorStudio={() => openCurator('studio')}
            onStartOnboarding={() => setShowOnboardingPreview(true)}
          />
        )}

        {activeTab === 'lessons' && (
          <LessonsScreen
            state={state}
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
            onOpenLesson={setSelectedLessonId}
            onOpenCurator={openCurator}
            onSetSubscriptionStatus={setSubscriptionStatus}
            onChangeMemberLevel={changeMemberLevel}
            onFinishCycle={finishCurrentCycleAndStartNew}
            onStartOnboarding={() => setShowOnboardingPreview(true)}
            onResetOnboardingPreview={() => {
              resetOnboardingForPreview();
              setActiveTab('home');
            }}
            onLogout={logout}
          />
        )}
      </main>

      {/* Clean 5-Tab Bottom Navigation Bar */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#EAE3E6] bg-[#FAF8F6]/95 backdrop-blur-md md:hidden pb-safe"
        aria-label="Мобильная навигация"
      >
        <div className="mx-auto grid h-[64px] max-w-xl grid-cols-5 items-center px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[#E91E78]' : 'text-[#6F686C]'
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    active ? 'bg-[#FCD6E7]/75 text-[#E91E78]' : ''
                  }`}
                >
                  <Icon
                    className="h-[19px] w-[19px]"
                    strokeWidth={active ? 2.2 : 1.75}
                  />
                </span>
                <span
                  className={`text-[10px] leading-none whitespace-nowrap ${
                    active ? 'font-extrabold text-[#E91E78]' : 'font-semibold text-[#6F686C]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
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
            onClick={() => setMenuOpen(false)}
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
                  <p className="text-xs text-[#6F686C]">
                    Набор #1 · Место #{String(state.user.cohortNumber).padStart(3, '0')}/150
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white border border-[#EAE3E6] text-[#111111]"
                  aria-label="Закрыть меню"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setShowOnboardingPreview(true);
                  }}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl bg-[#FCD6E7]/65 px-3.5 text-sm font-bold text-[#111111] hover:bg-[#FCD6E7]"
                >
                  <Sparkles className="h-4 w-4 text-[#E91E78]" />
                  <span>Определить вектор (онбординг)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetOnboardingForPreview();
                    setActiveTab('home');
                    setMenuOpen(false);
                  }}
                  className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-xs font-bold text-[#6F686C] hover:bg-white hover:text-[#111111]"
                >
                  <Compass className="h-4 w-4 text-[#6F686C]" />
                  <span>Режим новой участницы (до анкеты)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('route')}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-bold text-[#111111] hover:bg-white"
                >
                  <TrendingUp className="h-4 w-4 text-[#E91E78]" />
                  <span>Мой путь (схема 3+1)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('lessons')}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-bold text-[#111111] hover:bg-white"
                >
                  <PlayCircle className="h-4 w-4 text-[#E91E78]" />
                  <span>Уроки и хореографии</span>
                </button>
                <button
                  type="button"
                  onClick={() => openCurator('chat')}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-bold text-[#111111] hover:bg-white"
                >
                  <MessageCircle className="h-4 w-4 text-[#E91E78]" />
                  <span>Чат с куратором ({state.user.curatorName})</span>
                </button>
                <button
                  type="button"
                  onClick={() => openCurator('studio')}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-bold text-[#111111] hover:bg-white"
                >
                  <SlidersHorizontal className="h-4 w-4 text-[#E91E78]" />
                  <span>Кабинет куратора (демо)</span>
                </button>
                <button
                  type="button"
                  onClick={() => openCurator('stats')}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-bold text-[#111111] hover:bg-white"
                >
                  <Bell className="h-4 w-4 text-[#E91E78]" />
                  <span>Аналитика и досмотры (PM)</span>
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-[#EAE3E6] pt-4">
              <div className="px-2 text-xs text-[#6F686C]">
                <p className="font-bold text-[#111111]">
                  {state.user.firstName} ({state.user.username})
                </p>
                <p>{state.user.tariffLabel}</p>
                <p>Доступ до {state.user.subscriptionValidUntil}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                }}
                className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-[#EAE3E6] bg-white px-3.5 text-xs font-bold text-[#111111] hover:text-[#E91E78]"
              >
                <LogOut className="h-4 w-4" />
                <span>Сменить Telegram-аккаунт</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lesson Detail & Video Submission Modal */}
      <LessonDetailModal
        lesson={selectedLesson}
        assignedWeeks={selectedLesson ? assignedWeekMap[selectedLesson.id] ?? [] : []}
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

      {/* Curator Chat & Interactive Review Studio Drawer */}
      <CuratorDrawer
        open={curatorOpen}
        initialMode={curatorMode}
        user={state.user}
        route={state.route}
        levelAssessment={state.onboarding?.levelAssessment ?? null}
        initialScores={state.onboarding?.initialScores}
        watchedLessonIds={state.watchedLessonIds}
        lessonWatchMetrics={state.lessonWatchMetrics}
        messages={state.curatorMessages}
        submissions={state.submissions}
        onClose={() => setCuratorOpen(false)}
        onSendMessage={sendCuratorMessage}
        onStartReview={curatorStartReview}
        onReviewSubmission={curatorReviewSubmission}
        onUpdateRoute={curatorUpdateRoute}
        onChangeMemberLevel={changeMemberLevel}
      />

      {/* Notifications Drawer */}
      {notificationsOpen && (
        <div
          onClick={() => setNotificationsOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#111111]/55 backdrop-blur-xs sm:items-center sm:p-4"
          style={{
            paddingTop: 'calc(var(--hhc-top-inset, env(safe-area-inset-top, 0px)) + 10px)',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Уведомления"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-[#FAF8F6] shadow-club-floating sm:max-h-[82vh] sm:rounded-[28px]"
          >
            <div className="flex items-center justify-between border-b border-[#EAE3E6] bg-white px-5 py-4">
              <div>
                <h2 className="font-display text-2xl uppercase text-[#111111]">Уведомления</h2>
                <p className="text-xs text-[#6F686C]">Проверки куратора, понедельники и события</p>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-bold text-[#E91E78] hover:underline"
                  >
                    Прочитать все
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF8F6] text-[#111111]"
                  aria-label="Закрыть уведомления"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {state.notifications.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#6F686C]">Уведомлений пока нет</p>
              ) : (
                state.notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      if (n.targetTab) handleNavigate(n.targetTab);
                      setNotificationsOpen(false);
                    }}
                    className={`block w-full rounded-2xl border p-4 text-left transition-colors ${
                      n.read
                        ? 'border-[#EAE3E6] bg-white/80'
                        : 'border-[#E91E78]/40 bg-white shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#6F686C]">
                      <span className={n.read ? '' : 'font-bold text-[#E91E78]'}>
                        {n.read ? 'Прочитано' : 'Новое'}
                      </span>
                      <span>{n.createdAt}</span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#111111]">{n.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#6F686C]">{n.body}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
