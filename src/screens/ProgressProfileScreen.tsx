import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  History,
  MessageCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { EmptyStateStar, OrbitStar, PrintStar, StickerPill } from '../components/EditorialAccents';
import { getStatusLabel } from '../components/LessonDetailModal';
import { SkillEmblem } from '../components/SkillEmblem';
import { SkillRadar } from '../components/SkillRadar';
import { UserAvatar } from '../components/UserAvatar';
import type { LegalDocId } from '../data/legalDocs';
import {
  DANCE_STATUS_OPTIONS,
  DIRECTIONS,
  normalizeDanceStatus,
  SKILLS,
} from '../data/lessons';
import { resolveCatalogLesson } from '../engine/routeEngine';
import {
  DancerLevelAssessment,
  DifficultyLevel,
  Lesson,
  LevelChangeHistoryEntry,
  LevelChangeSource,
  MemberState,
  SubscriptionStatus,
} from '../types/club';

interface ProgressProfileScreenProps {
  state: MemberState;
  catalogLessons?: Lesson[];
  onOpenLesson: (lessonId: string) => void;
  onOpenCurator: (mode?: 'chat' | 'studio' | 'stats') => void;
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
  canRetakeOnboarding?: boolean;
  onResetOnboardingPreview?: () => void;
  onOpenLegalDoc?: (docId: LegalDocId) => void;
  onLogout: () => void;
}

type ProfilePanel = 'skills' | 'answers' | 'history';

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
    });
  } catch {
    return iso;
  }
}

function formatShortDateDot(raw?: string): string {
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yy = String(d.getFullYear()).slice(-2);
      return `${dd}.${mm}.${yy}`;
    }
  }
  const m = raw.match(/(\d{1,2})\.(\d{1,2})\.(\d{2,4})/);
  if (m) {
    return `${m[1].padStart(2, '0')}.${m[2].padStart(2, '0')}.${m[3].slice(-2)}`;
  }
  return raw;
}

export const ProgressProfileScreen: React.FC<ProgressProfileScreenProps> = ({
  state,
  catalogLessons,
  onOpenLesson,
  onStartOnboarding,
  canRetakeOnboarding = false,
  onOpenLegalDoc,
}) => {
  const [openPanel, setOpenPanel] = useState<ProfilePanel | null>(() =>
    state.route?.pointBScores ? 'skills' : null
  );

  const togglePanel = (panel: ProfilePanel) =>
    setOpenPanel((prev) => (prev === panel ? null : panel));

  const legalDocsSection = onOpenLegalDoc ? (
    <section className="rounded-[18px] border border-[#E8E3E5] bg-[#F5F2F3] px-4 py-3 text-[11.5px] text-[#8E8589]">
      <p className="text-[10.5px] font-bold tracking-wide text-[#9A9195] uppercase">
        Документы
      </p>
      <div className="mt-2 divide-y divide-[#E5DFE2]">
        <button
          type="button"
          onClick={() => onOpenLegalDoc('offer')}
          className="flex min-h-[38px] w-full items-center justify-between gap-2 text-left font-medium text-[#7B7276] transition-colors hover:text-[#3E393C]"
        >
          <span>Публичная оферта</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#A8A0A4]" />
        </button>
        <button
          type="button"
          onClick={() => onOpenLegalDoc('privacy')}
          className="flex min-h-[38px] w-full items-center justify-between gap-2 text-left font-medium text-[#7B7276] transition-colors hover:text-[#3E393C]"
        >
          <span>Политика обработки персональных данных</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#A8A0A4]" />
        </button>
      </div>
    </section>
  ) : null;

  const {
    user,
    onboarding,
    route,
    confirmedScores,
    watchedLessonIds,
    lessonWatchMetrics,
    submissions,
    completedCycles,
  } = state;
  if (!user) return null;

  const watchMetricValues = Object.values(lessonWatchMetrics);
  const avgWatchPercent =
    watchMetricValues.length > 0
      ? Math.round(
          watchMetricValues.reduce((s, m) => s + m.maxWatchPercent, 0) / watchMetricValues.length
        )
      : 0;
  const tariffShort = user.tariffLabel.split('·')[0].trim();

  // Compact empty state before onboarding
  if (!onboarding || !route) {
    return (
      <div className="space-y-4 pb-8">
        <section className="relative overflow-hidden rounded-[20px] border border-[#E2DADD] bg-white p-4">
          <div className="pointer-events-none absolute top-3 right-3 z-0">
            <OrbitStar
              variant="steel-six"
              orbitStyle="ribbon"
              starClassName="h-14 w-14 rotate-[6deg] sm:h-16 sm:w-16"
            />
          </div>
          <div className="relative z-10 flex items-center gap-3.5 pr-16 sm:pr-20">
            <UserAvatar
              photoUrl={user.photoUrl}
              firstName={user.firstName}
              fallbackMode="image"
              className="h-16 w-16 shrink-0 ring-2 ring-[#E91E78]"
            />
            <div className="min-w-0 flex-1">
              <h1 className="font-display truncate text-[26px] leading-none uppercase text-[#111111]">
                {user.firstName} {user.lastName}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <StickerPill variant="pink" size="xs">
                  Участница · {tariffShort}
                </StickerPill>
                <span className="text-[11px] text-[#6F686C]">{user.username}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="hhc-tape relative -rotate-[1deg] px-5 pt-4 pb-5">
          <PrintStar
            variant="chrome-burst"
            className="pointer-events-none absolute top-2.5 right-4 h-10 w-10 rotate-6 drop-shadow-[0_3px_8px_rgba(17,17,17,0.18)]"
          />
          <p className="text-[11px] font-extrabold tracking-[0.06em] text-[#111111]/75 uppercase">
            Твой прогресс и карта навыков
          </p>
          <h2 className="font-display mt-1 pb-0.5 text-[28px] leading-[0.94] uppercase text-[#111111]">
            НАСТРОЙ СВОЮ ПРОГРАММУ
          </h2>
          <p className="mt-1.5 text-xs font-semibold leading-relaxed text-[#111111]/85">
            После анкеты здесь появятся твой уровень, радар из 6 навыков и прогресс Точка А → Точка Б.
          </p>
          {onStartOnboarding && (
            <button
              type="button"
              onClick={onStartOnboarding}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#111111] px-5 text-xs font-extrabold text-white uppercase transition-colors hover:bg-[#E91E78]"
            >
              Пройти анкету →
            </button>
          )}
        </section>

        <section className="divide-y divide-[#EAE3E6] overflow-hidden rounded-[20px] border border-[#E2DADD] bg-white">
          <a
            href={user.curatorChatLink || 'https://t.me/kkulakova_bot'}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-[54px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[#FAF8F6]"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#EDE4FA] text-[#7C3AED]">
                <MessageCircle className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-extrabold text-[#111111]">
                  Чат с куратором
                </span>
                <span className="block truncate text-[11px] text-[#6F686C]">{user.curatorName}</span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
          </a>
          <a
            href={user.communityChatLink || 'https://t.me/+TysMDnO3WbozOGMy'}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => {
              const url = user.communityChatLink || 'https://t.me/+TysMDnO3WbozOGMy';
              const tg = window.Telegram?.WebApp;
              if (url.startsWith('https://t.me/') && typeof tg?.openTelegramLink === 'function') {
                e.preventDefault();
                tg.openTelegramLink(url);
              }
            }}
            className="flex min-h-[54px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[#FAF8F6]"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#FCD6E7]/85 text-[#E91E78]">
                <Sparkles className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-extrabold text-[#111111]">
                  Канал клуба
                </span>
                <span className="block truncate text-[11px] text-[#6F686C]">
                  Новости, анонсы и эфиры клуба
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
          </a>
        </section>

        {legalDocsSection}
      </div>
    );
  }

  const primaryDirTitle =
    DIRECTIONS.find((d) => d.id === onboarding.directionId)?.title ?? 'Направление';
  const secondaryDirTitle = onboarding.secondaryDirectionId
    ? DIRECTIONS.find((d) => d.id === onboarding.secondaryDirectionId)?.title
    : null;
  const directionTitle = secondaryDirTitle
    ? `${primaryDirTitle} + ${secondaryDirTitle}`
    : primaryDirTitle;
  const normalizedStatus = normalizeDanceStatus(onboarding.danceStatus);
  const statusLabel =
    DANCE_STATUS_OPTIONS.find((s) => s.id === normalizedStatus)?.label ?? 'Участница';

  const avgStart =
    SKILLS.reduce((acc, s) => acc + (onboarding.initialScores[s.id] ?? 0), 0) / SKILLS.length;
  const avgConfirmed =
    SKILLS.reduce((acc, s) => acc + (confirmedScores[s.id] ?? 0), 0) / SKILLS.length;
  const totalDelta = +(avgConfirmed - avgStart).toFixed(1);

  return (
    <div className="space-y-4 pb-8">
      {/* 1. COMPACT HORIZONTAL PROFILE HERO */}
      <section className="relative overflow-hidden rounded-[20px] border border-[#E2DADD] bg-white p-4">
        <div className="pointer-events-none absolute top-3 right-3 z-0">
          <OrbitStar
            variant="steel-six"
            orbitStyle="ribbon"
            starClassName="h-14 w-14 rotate-[6deg] sm:h-16 sm:w-16"
          />
        </div>
        <div className="relative z-10 flex items-center gap-3.5 pr-16 sm:pr-20">
          <div className="relative h-16 w-16 shrink-0">
            <UserAvatar
              photoUrl={user.photoUrl}
              firstName={user.firstName}
              fallbackMode="image"
              className="h-16 w-16 ring-2 ring-[#E91E78]"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="font-display truncate text-[26px] leading-none uppercase text-[#111111]">
              {user.firstName} {user.lastName}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <StickerPill variant="pink" size="xs">
                Участница · {tariffShort}
              </StickerPill>
              <span className="text-[11px] font-medium text-[#6F686C]">
                {user.isPreLaunch
                  ? `месяц с ${user.billingStartLabel || '11 января'} · до ${user.subscriptionValidUntil}`
                  : `до ${user.subscriptionValidUntil}`}
              </span>
            </div>
            <p className="mt-1 truncate text-[11.5px] text-[#6F686C]">
              {user.username} · Куратор: {user.curatorName}
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-3.5 grid grid-cols-2 divide-x divide-[#EAE3E6] rounded-[14px] border border-[#EAE3E6] bg-[#FAF8F6] py-2.5 text-center">
          <div className="px-2">
            <p className="text-[19px] font-extrabold leading-none text-[#111111] tabular-nums">
              {watchedLessonIds.length}
            </p>
            <p className="mt-1 text-[10.5px] font-semibold text-[#6F686C]">уроков</p>
          </div>
          <div className="px-2">
            <p className="text-[19px] font-extrabold leading-none text-[#E91E78] tabular-nums">
              {avgWatchPercent}%
            </p>
            <p className="mt-1 text-[10.5px] font-semibold text-[#6F686C]">просмотрено</p>
          </div>
        </div>
      </section>

      {/* 2. UNIFIED ACCORDION & MENU («Мой клуб») */}
      <section className="divide-y divide-[#EAE3E6] overflow-hidden rounded-[20px] border border-[#E2DADD] bg-white">
        {/* Row 1: Карта 6 навыков */}
        <div>
          <button
            type="button"
            onClick={() => togglePanel('skills')}
            aria-expanded={openPanel === 'skills'}
            className="flex min-h-[54px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[#FAF8F6]"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#FCD6E7]/85 text-[#E91E78]">
                <Activity className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-extrabold text-[#111111]">
                  Карта 6 навыков
                </span>
                <span className="block truncate text-[11px] text-[#6F686C]">
                  Точка А → текущий прогресс {route.pointBScores ? '→ Б' : ''}
                </span>
              </span>
            </span>

            <span className="flex shrink-0 items-center gap-2">
              <StickerPill variant="pink" size="xs" className="tabular-nums">
                {totalDelta >= 0 ? `+${totalDelta}` : totalDelta}
              </StickerPill>
              <ChevronDown
                className={`h-4 w-4 text-[#6F686C] transition-transform duration-200 ${
                  openPanel === 'skills' ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {openPanel === 'skills' && (() => {
            const baselineScores = route.pointBScores
              ? route.curatorDiagnosticScores ?? onboarding.initialScores
              : onboarding.initialScores;
            const comparisonScores = route.pointBScores ?? confirmedScores;
            return (
            <div className="space-y-4 border-t border-[#EAE3E6] bg-[#FAF8F6]/70 px-4 py-4">
              <div className="flex justify-center">
                <SkillRadar
                  startScores={baselineScores}
                  currentScores={comparisonScores}
                  startLabel={route.pointBScores ? 'Было (Точка А)' : 'Старт (Точка А)'}
                  currentLabel={route.pointBScores ? 'Стало (Точка Б)' : 'Факт куратора'}
                  size={195}
                />
              </div>

              <div className="space-y-2">
                {SKILLS.map((skill) => {
                  const startVal = baselineScores[skill.id] ?? 0;
                  const nowVal = comparisonScores[skill.id] ?? 0;
                  const diff = nowVal - startVal;
                  return (
                    <div key={skill.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-bold text-[#111111]">
                          <SkillEmblem skillId={skill.id} className="h-5 w-5 shrink-0" />
                          <span>{skill.name}</span>
                        </span>
                        <span className="tabular-nums">
                          <span className="text-[#6F686C]">{startVal}</span>
                          <span className="mx-1 text-[#EAE3E6]">→</span>
                          <strong className="text-[#111111]">{nowVal}/10</strong>
                          {diff > 0 && (
                            <span className="ml-1.5 font-bold text-[#2F855A]">+{diff}</span>
                          )}
                        </span>
                      </div>
                      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#EAE3E6]">
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-[#111111]/20"
                          style={{ width: `${startVal * 10}%` }}
                        />
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-[#E91E78] transition-all"
                          style={{ width: `${nowVal * 10}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-[#6F686C]">
                Прогресс виден только тебе и куратору, отдельно от просмотров уроков.
              </p>
            </div>
            );
          })()}
        </div>

        {/* Row 2: Мои цели и анкета (HOME-06) */}
        <div>
          <button
            type="button"
            onClick={() => togglePanel('answers')}
            aria-expanded={openPanel === 'answers'}
            className="flex min-h-[54px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[#FAF8F6]"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#E91E78] text-white">
                <Sparkles className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-extrabold text-[#111111]">
                  Мои цели и анкета
                </span>
                <span className="block truncate text-[11px] text-[#6F686C]">{directionTitle}</span>
              </span>
            </span>

            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#6F686C] transition-transform duration-200 ${
                openPanel === 'answers' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openPanel === 'answers' && (
            <div className="space-y-3 border-t border-[#EAE3E6] bg-[#FAF8F6]/70 px-4 py-4 text-xs">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-[#EAE3E6] bg-white p-3">
                  <span className="text-[11px] text-[#6F686C]">Статус и направление</span>
                  <p className="mt-0.5 font-bold text-[#111111]">
                    {statusLabel} · {directionTitle}
                  </p>
                </div>
                <div className="rounded-xl border border-[#EAE3E6] bg-white p-3">
                  <span className="text-[11px] text-[#6F686C]">Основная цель</span>
                  <p className="mt-0.5 font-bold text-[#111111]">
                    {onboarding.primaryGoal || onboarding.goal12Weeks}
                  </p>
                </div>
              </div>

              {(onboarding.selectedQualities?.length ?? 0) > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {(onboarding.selectedQualities ?? []).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[#FCD6E7]/75 px-2.5 py-0.5 text-[11px] font-bold text-[#111111]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-[#6F686C]">
                  Заполнено {onboarding.completedAt}
                </span>
                {canRetakeOnboarding && onStartOnboarding && (
                  <button
                    type="button"
                    onClick={onStartOnboarding}
                    className="rounded-full bg-[#111111] px-4 py-2 text-[11px] font-bold text-white transition-colors hover:bg-[#E91E78]"
                  >
                    Пройти анкету за новый месяц
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Row 3: Чат с куратором напрямую в Telegram (FB-01–03, 05) */}
        <a
          href={user.curatorChatLink || 'https://t.me/kkulakova_bot'}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-[54px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[#FAF8F6]"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#EDE4FA] text-[#7C3AED]">
              <MessageCircle className="h-4 w-4" strokeWidth={1.9} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-extrabold text-[#111111]">
                Чат с куратором
              </span>
              <span className="block truncate text-[11px] text-[#6F686C]">{user.curatorName}</span>
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
        </a>

        <a
          href={user.communityChatLink || 'https://t.me/+TysMDnO3WbozOGMy'}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => {
            const url = user.communityChatLink || 'https://t.me/+TysMDnO3WbozOGMy';
            const tg = window.Telegram?.WebApp;
            if (url.startsWith('https://t.me/') && typeof tg?.openTelegramLink === 'function') {
              e.preventDefault();
              tg.openTelegramLink(url);
            }
          }}
          className="flex min-h-[54px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[#FAF8F6]"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#FCD6E7]/85 text-[#E91E78]">
              <Sparkles className="h-4 w-4" strokeWidth={1.9} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-extrabold text-[#111111]">
                Канал клуба
              </span>
              <span className="block truncate text-[11px] text-[#6F686C]">
                Новости, анонсы и эфиры клуба
              </span>
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
        </a>

        {/* Row 4: История проверок и цикл */}
        <div>
          <button
            type="button"
            onClick={() => togglePanel('history')}
            aria-expanded={openPanel === 'history'}
            className="flex min-h-[54px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[#FAF8F6]"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#DDF868] text-[#111111]">
                <History className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-extrabold text-[#111111]">
                  История проверок
                </span>
                <span className="block truncate text-[11px] text-[#6F686C] tabular-nums">
                  {submissions.length} работ
                </span>
              </span>
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#6F686C] transition-transform duration-200 ${
                openPanel === 'history' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openPanel === 'history' && (
            <div className="space-y-4 border-t border-[#EAE3E6] bg-[#FAF8F6]/70 px-4 py-4 text-xs">
              {submissions.length > 0 ? (
                <div className="space-y-2">
                  {submissions.map((sub) => {
                    const st = getStatusLabel(sub.status);
                    const lesson = sub.lessonId
                      ? resolveCatalogLesson(sub.lessonId, catalogLessons)
                      : null;
                    const typeLabel =
                      sub.type === 'diagnostic'
                        ? 'Точка А'
                        : sub.type === 'point_b'
                        ? 'Точка Б'
                        : sub.type === 'checkpoint'
                        ? `Контроль · Нед. ${sub.weekNumber ?? 4}`
                        : 'Практика';
                    const dateLabel = formatShortDateDot(
                      (sub as { updatedAtIso?: string }).updatedAtIso || sub.reviewedAt || sub.submittedAt
                    );
                    const shortStatus =
                      sub.status === 'approved'
                        ? 'Проверено'
                        : sub.status === 'more_video_needed'
                        ? 'Повторная загрузка'
                        : sub.status === 'revision_needed'
                        ? 'На доработке'
                        : sub.status === 'in_review'
                        ? 'На проверке'
                        : 'Отправлено';
                    return (
                      <div
                        key={sub.id}
                        className="rounded-xl border border-[#EAE3E6] bg-white p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-bold text-[#111111]">
                            {typeLabel}
                            {dateLabel ? ` · ${dateLabel}` : ''}
                          </span>
                          <span className={`shrink-0 font-bold ${st.colorClass}`}>
                            {shortStatus}
                          </span>
                        </div>
                        {sub.curatorFeedback && (
                          <p className="mt-1 line-clamp-2 text-[#6F686C]">{sub.curatorFeedback}</p>
                        )}
                        {sub.status === 'revision_needed' && lesson && (
                          <button
                            type="button"
                            onClick={() => onOpenLesson(lesson.id)}
                            className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#E91E78] px-3 py-1 text-[11px] font-bold text-white"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>Пересдать</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-[16px] border border-[#EAE3E6] bg-white px-4 py-6 text-center">
                  <EmptyStateStar variant="leopard-pink" size="md" />
                  <p className="mt-2 text-xs font-extrabold text-[#111111]">
                    Отправленных видео пока нет
                  </p>
                  <p className="mt-1 text-[11px] text-[#6F686C]">
                    Загрузи видео Точки А или практики в уроке — здесь появится разбор куратора.
                  </p>
                </div>
              )}

              {completedCycles.length > 0 && (
                <div className="space-y-1 border-t border-[#EAE3E6] pt-3">
                  <p className="font-bold text-[#111111]">Архив циклов</p>
                  {completedCycles.map((arc) => (
                    <div
                      key={arc.cycleNumber}
                      className="flex items-center gap-2 text-[#111111]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#2F855A]" />
                      <span>
                        Цикл #{arc.cycleNumber}: {arc.goal12Weeks}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
      {/* 3. SUBSCRIPTION 3-DATE BLOCK & AUTO-RENEWAL STATUS (PAY-01–02, PAY-04) */}
      <section className="rounded-[20px] border border-[#E2DADD] bg-white p-4 text-xs">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[18px] leading-none uppercase text-[#111111]">
            Подписка и доступ
          </h2>
          <StickerPill
            variant={user.subscriptionStatus === 'active' ? 'lime' : 'pink'}
            size="xs"
          >
            {user.subscriptionStatus === 'active'
              ? 'Активна'
              : user.subscriptionStatus === 'past_due'
              ? 'Льготный период'
              : user.subscriptionStatus === 'expired'
              ? 'Истекла'
              : user.subscriptionStatus === 'pending_renewal'
              ? 'Ожидает продления'
              : 'Не оформлена'}
          </StickerPill>
        </div>
        <div className="mt-3 space-y-1.5 text-[11.5px] text-[#3E393C]">
          <div className="flex items-center justify-between">
            <span className="text-[#6F686C]">Оплаченный период</span>
            <strong className="font-bold text-[#111111]">11 января — 11 февраля 2027</strong>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#6F686C]">Фактический доступ до</span>
            <strong className="font-bold text-[#111111]">
              {user.accessUntilIso ? formatIsoRu(user.accessUntilIso) : '1 марта 2027'}
            </strong>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#6F686C]">Следующее списание</span>
            <strong className="font-bold text-[#111111]">
              {user.nextBillingIso ? formatIsoRu(user.nextBillingIso) : '1 марта 2027'}
            </strong>
          </div>
          <div className="flex items-center justify-between border-t border-[#EAE3E6] pt-2">
            <span className="text-[#6F686C]">Автопродление</span>
            <strong className="font-bold text-[#111111]">
              {user.autoRenewStatus === 'enabled'
                ? 'Включено'
                : user.autoRenewStatus === 'disabled'
                ? 'Отключено'
                : 'Неизвестно'}
            </strong>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            const url =
              user.manageSubscriptionUrl &&
              !user.manageSubscriptionUrl.includes('/sales/control/userProduct/my')
                ? user.manageSubscriptionUrl
                : 'https://kkulakovaa.online/user/my/profile';
            const tgOpen = window.Telegram?.WebApp?.openLink;
            if (typeof tgOpen === 'function') {
              tgOpen(url);
            } else {
              window.open(url, '_blank', 'noopener,noreferrer');
            }
          }}
          className="mt-3 flex min-h-[38px] w-full items-center justify-center rounded-full border border-[#E2DADD] bg-[#FAF8F6] px-4 text-[11px] font-bold text-[#111111] transition-colors hover:border-[#E91E78]"
        >
          Управление автопродлением в GetCourse ↗
        </button>
        <button
          type="button"
          onClick={() => {
            const url = 'https://getcourse.ru/blog/1198702';
            const tgOpen = window.Telegram?.WebApp?.openLink;
            if (typeof tgOpen === 'function') {
              tgOpen(url);
            } else {
              window.open(url, '_blank', 'noopener,noreferrer');
            }
          }}
          className="mt-2 flex w-full items-center justify-center text-[10.5px] font-medium text-[#8E8589] underline decoration-[#CFC7CB] underline-offset-2 transition-colors hover:text-[#3E393C]"
        >
          Инструкция по отмене автопродления ↗
        </button>
      </section>

      {legalDocsSection}
    </div>
  );
};
