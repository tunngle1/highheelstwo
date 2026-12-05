import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  Compass,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  SlidersHorizontal,
  Sparkles,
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
import { LESSON_MAP } from './data/lessons';
import { getAssignedLessonWeekMap } from './engine/routeEngine';
import { ClubScreen } from './screens/ClubScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LessonsScreen } from './screens/LessonsScreen';
import { ProgressProfileScreen } from './screens/ProgressProfileScreen';
import { RouteScreen } from './screens/RouteScreen';
import { useClubStore } from './store/useClubStore';
import { TabId } from './types/club';

const NAV_ITEMS: {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string; fill?: string; strokeWidth?: number }>;
}[] = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'explore', label: 'Вдохновение', icon: Sparkles },
  { id: 'schedule', label: 'Расписание', icon: Calendar },
  { id: 'community', label: 'Комьюнити', icon: Users },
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
    toggleLessonSaved,
    toggleMoodboardSaved,
    toggleEventBooking,
    submitVideo,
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
  const [scheduleView, setScheduleView] = useState<'route' | 'lessons' | 'events'>('route');
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [curatorOpen, setCuratorOpen] = useState(false);
  const [curatorMode, setCuratorMode] = useState<'chat' | 'studio'>('chat');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showOnboardingPreview, setShowOnboardingPreview] = useState(false);

  const assignedWeekMap = useMemo(() => getAssignedLessonWeekMap(state.route), [state.route]);
  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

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

  // 3. Онбординг запускается при нажатии на блок «Определить личный вектор» (а не принудительно при первом входе)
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
          setActiveTab('schedule');
          setScheduleView('route');
        }}
      />
    );
  }

  const selectedLesson = selectedLessonId ? LESSON_MAP[selectedLessonId] ?? null : null;

  const openCurator = (mode: 'chat' | 'studio' = 'chat') => {
    setCuratorMode(mode);
    setCuratorOpen(true);
    setMenuOpen(false);
  };

  const handleNavigate = (tab: TabId, subSection?: string) => {
    setActiveTab(tab);
    if (tab === 'schedule' && (subSection === 'route' || subSection === 'lessons' || subSection === 'events')) {
      setScheduleView(subSection);
    }
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F7F5F4] text-[#100F11]">
      {/* Sticky Top Header */}
      <header
        className="sticky top-0 z-30 border-b border-[#E6E1E3]/70 bg-[#F7F5F4]/95 backdrop-blur-md"
        style={{ paddingTop: 'var(--hhc-top-inset, env(safe-area-inset-top, 0px))' }}
      >
        <div className="mx-auto flex h-[58px] max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Hamburger menu button */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="flex h-11 w-11 -ml-2 items-center justify-center rounded-full text-[#100F11] transition-colors hover:bg-black/5"
              aria-label="Открыть меню клуба"
            >
              <Menu className="h-6 w-6" strokeWidth={1.9} />
            </button>

            {/* Desktop wordmark left-aligned */}
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="font-display hidden text-[20px] leading-none tracking-[-0.025em] uppercase text-[#100F11] whitespace-nowrap md:block"
            >
              HIGH HEELS CLUB
            </button>
          </div>

          {/* Mobile centered wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="font-display text-[17px] leading-none tracking-[-0.025em] uppercase text-[#100F11] whitespace-nowrap md:hidden"
          >
            HIGH HEELS CLUB
          </button>

          {/* Desktop 5-link navigation */}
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
                    active ? 'text-[#D62868]' : 'text-[#6E6A6D] hover:text-[#100F11]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute right-0 -bottom-[17px] left-0 h-0.5 bg-[#D62868]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Circular editorial profile avatar (exact match to reference screen) */}
          <button
            type="button"
            onClick={() => handleNavigate('profile')}
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95"
            aria-label="Профиль участницы"
          >
            <img
              src="/assets/club/avatar.jpg"
              alt={state.user.firstName}
              className="h-10 w-10 rounded-full object-cover"
            />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 pb-24 sm:px-6 sm:pt-2 md:pb-12">
        {activeTab === 'home' && (
          <HomeScreen
            state={state}
            onNavigate={handleNavigate}
            onOpenLesson={setSelectedLessonId}
            onOpenCurator={openCurator}
            onOpenOnboarding={() => setShowOnboardingPreview(true)}
          />
        )}

        {activeTab === 'explore' && (
          <div className="pt-3">
            <ClubScreen
              state={state}
              initialSubTab="explore"
              onToggleEventBooking={toggleEventBooking}
              onTogglePostLike={togglePostLike}
              onAddComment={addPostComment}
              onCreatePost={createCommunityPost}
              onToggleMoodboardSaved={toggleMoodboardSaved}
              onOpenCuratorChat={() => openCurator('chat')}
            />
          </div>
        )}

        {activeTab === 'schedule' && (
          <div className="space-y-5 pt-3">
            {/* Clean 3-way sub-switcher inside Расписание: 12-week Route, 18 Lessons, Events */}
            <div className="grid grid-cols-3 gap-1 overflow-hidden rounded-2xl border border-[#E7DFE2] bg-white p-1.5 sm:gap-1.5">
              <button
                type="button"
                onClick={() => setScheduleView('route')}
                className={`min-h-[42px] min-w-0 truncate rounded-xl px-2 text-[11px] font-bold whitespace-nowrap transition-colors sm:text-xs ${
                  scheduleView === 'route'
                    ? 'bg-[#F20A83] text-white'
                    : 'text-[#777174] hover:text-[#111111]'
                }`}
              >
                <span className="sm:hidden">Маршрут</span>
                <span className="hidden sm:inline">Маршрут 12 нед.</span>
              </button>
              <button
                type="button"
                onClick={() => setScheduleView('lessons')}
                className={`min-h-[42px] min-w-0 truncate rounded-xl px-2 text-[11px] font-bold whitespace-nowrap transition-colors sm:text-xs ${
                  scheduleView === 'lessons'
                    ? 'bg-[#111111] text-white'
                    : 'text-[#777174] hover:text-[#111111]'
                }`}
              >
                18 уроков
              </button>
              <button
                type="button"
                onClick={() => setScheduleView('events')}
                className={`min-h-[42px] min-w-0 truncate rounded-xl px-2 text-[11px] font-bold whitespace-nowrap transition-colors sm:text-xs ${
                  scheduleView === 'events'
                    ? 'bg-[#111111] text-white'
                    : 'text-[#777174] hover:text-[#111111]'
                }`}
              >
                <span className="sm:hidden">События</span>
                <span className="hidden sm:inline">Эфиры и события</span>
              </button>
            </div>

            {scheduleView === 'route' && (
              <RouteScreen
                state={state}
                onOpenLesson={setSelectedLessonId}
                onSelectCurrentWeek={setCurrentWeek}
                onSubmitDiagnostic={submitVideo}
                onOpenCuratorStudio={() => openCurator('studio')}
                onStartOnboarding={() => setShowOnboardingPreview(true)}
              />
            )}

            {scheduleView === 'lessons' && (
              <LessonsScreen
                state={state}
                onOpenLesson={setSelectedLessonId}
                onToggleSaved={toggleLessonSaved}
              />
            )}

            {scheduleView === 'events' && (
              <ClubScreen
                state={state}
                initialSubTab="events"
                onToggleEventBooking={toggleEventBooking}
                onTogglePostLike={togglePostLike}
                onAddComment={addPostComment}
                onCreatePost={createCommunityPost}
                onToggleMoodboardSaved={toggleMoodboardSaved}
                onOpenCuratorChat={() => openCurator('chat')}
              />
            )}
          </div>
        )}

        {activeTab === 'community' && (
          <div className="pt-3">
            <ClubScreen
              state={state}
              initialSubTab="community"
              onToggleEventBooking={toggleEventBooking}
              onTogglePostLike={togglePostLike}
              onAddComment={addPostComment}
              onCreatePost={createCommunityPost}
              onToggleMoodboardSaved={toggleMoodboardSaved}
              onOpenCuratorChat={() => openCurator('chat')}
            />
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="pt-3">
            <ProgressProfileScreen
              state={state}
              onOpenLesson={setSelectedLessonId}
              onOpenCurator={openCurator}
              onSetSubscriptionStatus={setSubscriptionStatus}
              onChangeMemberLevel={changeMemberLevel}
              onFinishCycle={finishCurrentCycleAndStartNew}
              onStartOnboarding={() => setShowOnboardingPreview(true)}
              onLogout={logout}
            />
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#E6E1E3] bg-[#F7F5F4]/95 backdrop-blur-md md:hidden pb-safe"
        aria-label="Мобильная навигация"
      >
        <div className="mx-auto grid h-[64px] max-w-xl grid-cols-5 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[#D62868]' : 'text-[#100F11]'
                }`}
              >
                <Icon
                  className="h-[22px] w-[22px]"
                  fill={active && item.id === 'home' ? 'currentColor' : 'none'}
                  strokeWidth={active ? 2.1 : 1.75}
                />
                <span
                  className={`text-[10.5px] leading-none whitespace-nowrap ${
                    active ? 'font-bold text-[#D62868]' : 'font-medium text-[#100F11]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Slide-out Club Menu Drawer (from top-left hamburger icon) */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[#111111]/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Меню клуба"
        >
          <div className="flex h-full w-[300px] max-w-[84vw] flex-col justify-between bg-[#F7F3F2] p-5 shadow-club-floating">
            <div>
              <div className="flex items-center justify-between border-b border-[#E7DFE2] pb-4">
                <div>
                  <p className="font-display text-xl uppercase text-[#111111]">HIGH HEELS CLUB</p>
                  <p className="text-xs text-[#777174]">
                    Набор #1 · Место #{String(state.user.cohortNumber).padStart(3, '0')}/150
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#111111]"
                  aria-label="Закрыть меню"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setShowOnboardingPreview(true);
                  }}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl bg-[#D62868]/10 px-3.5 text-sm font-bold text-[#D62868] hover:bg-[#D62868]/15"
                >
                  <Sparkles className="h-4 w-4 text-[#D62868]" />
                  <span>Определить вектор (онбординг)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetOnboardingForPreview();
                    setActiveTab('home');
                    setMenuOpen(false);
                  }}
                  className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-xs font-bold text-[#6E6A6D] hover:bg-white hover:text-[#100F11]"
                >
                  <Compass className="h-4 w-4 text-[#6E6A6D]" />
                  <span>Режим новой участницы (до онбординга)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('schedule', 'route')}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-bold text-[#111111] hover:bg-white"
                >
                  <Compass className="h-4 w-4 text-[#F20A83]" />
                  <span>Персональный маршрут (12 нед.)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('schedule', 'lessons')}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-bold text-[#111111] hover:bg-white"
                >
                  <BookOpen className="h-4 w-4 text-[#F20A83]" />
                  <span>Библиотека 18 уроков Кристины</span>
                </button>
                <button
                  type="button"
                  onClick={() => openCurator('chat')}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-bold text-[#111111] hover:bg-white"
                >
                  <MessageCircle className="h-4 w-4 text-[#F20A83]" />
                  <span>Чат с куратором ({state.user.curatorName})</span>
                </button>
                <button
                  type="button"
                  onClick={() => openCurator('studio')}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-bold text-[#111111] hover:bg-white"
                >
                  <SlidersHorizontal className="h-4 w-4 text-[#F20A83]" />
                  <span>Панель куратора (демо)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setNotificationsOpen(true);
                  }}
                  className="flex min-h-[46px] w-full items-center justify-between rounded-xl px-3.5 text-sm font-bold text-[#111111] hover:bg-white"
                >
                  <span className="flex items-center gap-3">
                    <Bell className="h-4 w-4 text-[#F20A83]" />
                    <span>Уведомления</span>
                  </span>
                  {unreadCount > 0 && (
                    <span className="font-mono text-xs font-bold text-[#F20A83]">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-[#E7DFE2] pt-4">
              <div className="px-2 text-xs text-[#777174]">
                <p className="font-bold text-[#111111]">
                  {state.user.firstName} ({state.user.username})
                </p>
                <p>Подписка до {state.user.subscriptionValidUntil}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                }}
                className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl bg-white px-3.5 text-xs font-bold text-[#111111] hover:text-[#F20A83]"
              >
                <LogOut className="h-4 w-4" />
                <span>Сменить Telegram-аккаунт / Онбординг</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="flex-1"
            aria-label="Закрыть меню"
          />
        </div>
      )}

      {/* Lesson Detail & Video Submission Modal */}
      <LessonDetailModal
        lesson={selectedLesson}
        assignedWeeks={selectedLesson ? assignedWeekMap[selectedLesson.id] ?? [] : []}
        isWatched={selectedLesson ? state.watchedLessonIds.includes(selectedLesson.id) : false}
        isSaved={selectedLesson ? state.savedLessonIds.includes(selectedLesson.id) : false}
        submissions={state.submissions}
        onClose={() => setSelectedLessonId(null)}
        onToggleWatched={toggleLessonWatched}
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
        messages={state.curatorMessages}
        submissions={state.submissions}
        onClose={() => setCuratorOpen(false)}
        onSendMessage={sendCuratorMessage}
        onReviewSubmission={curatorReviewSubmission}
        onUpdateRoute={curatorUpdateRoute}
        onChangeMemberLevel={changeMemberLevel}
      />

      {/* Notifications Drawer */}
      {notificationsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#111111]/60 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Уведомления"
        >
          <div className="flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-[#F7F3F2] shadow-club-floating sm:rounded-[28px]">
            <div className="flex items-center justify-between border-b border-[#E7DFE2] bg-white px-5 py-4">
              <div>
                <h2 className="font-display text-lg uppercase text-[#111111]">Уведомления</h2>
                <p className="text-xs text-[#777174]">Проверки куратора, маршруты и события</p>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-bold text-[#F20A83] hover:underline"
                  >
                    Прочитать все
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F3F2] text-[#111111]"
                  aria-label="Закрыть уведомления"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {state.notifications.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#777174]">Уведомлений пока нет</p>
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
                        ? 'border-[#E7DFE2] bg-white/75'
                        : 'border-[#F20A83]/40 bg-white shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#777174]">
                      <span className={n.read ? '' : 'font-bold text-[#F20A83]'}>
                        {n.read ? 'Прочитано' : 'Новое'}
                      </span>
                      <span>{n.createdAt}</span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#111111]">{n.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#777174]">{n.body}</p>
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
