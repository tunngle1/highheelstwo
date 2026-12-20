import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Calendar, Clock, ExternalLink, Lock, Mail, RefreshCw, Sparkles } from 'lucide-react';
import { uploadVideoToKinescope } from '../api/videoUploadApi';
import { evaluateLevelOnServer, saveMemberAssessmentOnServer } from '../api/levelApi';
import { syncMemberProfileApi } from '../api/adminApi';
import { trackMetricEvent } from '../api/metricsApi';
import { openExternalCheckout } from '../api/subscriptionApi';
import {
  CLUB_GOALS,
  CLUB_WISHES,
  DIRECTIONS,
  normalizeDanceStatus,
  normalizeDirectionId,
  SKILLS,
} from '../data/lessons';
import {
  buildDancerLevelAssessment,
  evaluateDancerLevel,
  type LevelEvaluationResult,
  skillRecordToAssessmentInputs,
} from '../engine/levelEngine';
import { generatePersonalRoute } from '../engine/routeEngine';
import {
  DancerLevelAssessment,
  DanceStatus,
  DifficultyLevel,
  DirectionId,
  LevelChangeHistoryEntry,
  SkillId,
  SubscriptionStatus,
  SupportPreference,
  TelegramUserProfile,
} from '../types/club';
import { DirectionLiquidStep } from './DirectionLiquidStep';
import { DiagnosticVideoOrganicStep } from './onboarding/DiagnosticVideoOrganicStep';
import { GoalsOrganicStep } from './onboarding/GoalsOrganicStep';
import { IntroWelcomeStep } from './onboarding/IntroWelcomeStep';
import { QualitiesFeelingsStep } from './onboarding/QualitiesFeelingsStep';
import { RouteResultStep } from './onboarding/RouteResultStep';
import { SkillsOrganicStep } from './onboarding/SkillsOrganicStep';
import { SupportPreferenceStep } from './onboarding/SupportPreferenceStep';
import { WelcomeOrganicStep } from './onboarding/WelcomeOrganicStep';
import { SketchStar, SketchUnderline } from './Y2KDoodles';
import {
  hapticImpact,
  hapticNotification,
  hapticSelection,
} from '../utils/haptics';
import {
  MAX_DIAGNOSTIC_VIDEO_SECONDS,
  validateVideoFileDuration,
} from '../utils/videoValidation';

interface TelegramEntryProps {
  onLoginExisting: () => void;
  onLoginNew: (name: string, handle: string) => void;
}

/** Экран входа через Telegram в том же ч/б + розовый editorial стиле */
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

        <div className="relative z-10 px-6 pb-8 pt-24">
          <p className="font-mono text-[10.5px] font-bold tracking-[0.12em] text-[#FCD6E7] uppercase">
            1-Й ЗАКРЫТЫЙ НАБОР · 150 УЧАСТНИЦ · ЯНВАРЬ 2027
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
  onRefreshSubscription?: () => Promise<boolean>;
  onClaimByEmail?: (email: string) => Promise<{ ok: boolean; error?: string }>;
  onStartApiCheckout?: (
    email: string,
    phone?: string
  ) => Promise<{
    ok: boolean;
    paymentLink?: string;
    dealId?: string;
    dealNumber?: string;
    error?: string;
  }>;
  onLogout: () => void;
}

export const SubscriptionGateScreen: React.FC<SubscriptionPaywallProps> = ({
  user,
  onActivateSubscription,
  onRefreshSubscription,
  onClaimByEmail,
  onStartApiCheckout,
  onLogout,
}) => {
  const useApiCheckout = Boolean(user.apiCheckoutEnabled && onStartApiCheckout);
  const [checking, setChecking] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [lastPaymentLink, setLastPaymentLink] = useState<string | null>(null);
  const [showEmailForm, setShowEmailForm] = useState(
    !useApiCheckout && user.subscriptionStatus === 'none'
  );
  const [emailInput, setEmailInput] = useState(user.email || '');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimNotice, setClaimNotice] = useState<string | null>(null);

  const isNone = user.subscriptionStatus === 'none';
  const headline = isNone
    ? 'ПОДПИСКА ЕЩЁ НЕ НАЙДЕНА'
    : user.subscriptionStatus === 'pending_renewal'
      ? 'ОЖИДАЕТСЯ ПРОДЛЕНИЕ ПОДПИСКИ'
      : 'ДОСТУП К КЛУБУ ПРИОСТАНОВЛЕН';

  const description = isNone
    ? `${user.firstName} (${user.username}), мы не нашли активную оплату для твоего Telegram. ${
        useApiCheckout
          ? 'Введи свой email — мы сразу создадим заказ в GetCourse и откроем оплату.'
          : 'Если ты уже оплатила на сайте GetCourse, привяжи покупку по email или открой страницу оплаты.'
      }`
    : `${user.firstName} (${user.username}), текущая подписка неактивна (${user.subscriptionValidUntil}). Анкета, маршрут и все разборы куратора сохранены.`;

  const handleRefresh = async () => {
    if (!onRefreshSubscription) return;
    setChecking(true);
    setClaimError(null);
    setClaimNotice(null);
    const active = await onRefreshSubscription();
    setChecking(false);
    if (!active) {
      setClaimNotice(
        'Оплата пока не поступила. Попробуй снова через пару секунд или привяжи по email.'
      );
    }
  };

  const handleApiCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onStartApiCheckout || !emailInput.trim()) return;
    setCheckoutLoading(true);
    setClaimError(null);
    setClaimNotice(null);
    const res = await onStartApiCheckout(emailInput.trim());
    setCheckoutLoading(false);
    if (!res.ok || !res.paymentLink) {
      setClaimError(res.error || 'Не удалось создать заказ в GetCourse.');
      return;
    }
    setLastPaymentLink(res.paymentLink);
    setClaimNotice(
      'Ссылка на оплату готова! Оплати заказ в открывшемся окне, а затем нажми «Я уже оплатила».'
    );
    openExternalCheckout(res.paymentLink);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onClaimByEmail || !emailInput.trim()) return;
    setChecking(true);
    setClaimError(null);
    setClaimNotice(null);
    const res = await onClaimByEmail(emailInput.trim());
    setChecking(false);
    if (!res.ok) {
      setClaimError(res.error || 'Оплата с этим email не найдена.');
    } else {
      setClaimNotice('Оплата подтверждена! Открываем доступ...');
    }
  };

  const supportUrl = user.supportUrl || 'https://t.me/highheelsclub_support';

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

        <div className="relative z-10 my-auto py-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F20A83] text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-display mt-4 text-4xl leading-[0.94] uppercase">{headline}</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/80">{description}</p>

          {useApiCheckout && !showEmailForm ? (
            <form
              id="gc-api-checkout-form"
              onSubmit={handleApiCheckoutSubmit}
              className="mt-4 space-y-2.5 rounded-[20px] border border-white/15 bg-white/10 p-3.5"
            >
              <label className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-white/85 uppercase">
                <Mail className="h-3.5 w-3.5 text-[#FCD6E7]" />
                <span>Твой email для заказа и чека</span>
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@example.com"
                className="min-h-[42px] w-full rounded-xl border border-white/20 bg-black/45 px-3.5 text-xs font-semibold text-white placeholder:text-white/45 focus:border-[#F20A83] focus:outline-none"
              />
              {lastPaymentLink && (
                <button
                  type="button"
                  onClick={() => openExternalCheckout(lastPaymentLink)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FCD6E7] underline underline-offset-4 hover:text-white"
                >
                  <span>Ссылка на оплату создана — открыть снова</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
              )}
            </form>
          ) : (
            showEmailForm &&
            onClaimByEmail && (
              <form
                onSubmit={handleEmailSubmit}
                className="mt-4 space-y-2.5 rounded-[20px] border border-white/15 bg-white/10 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-white/85 uppercase">
                    <Mail className="h-3.5 w-3.5 text-[#FCD6E7]" />
                    <span>Email из заказа GetCourse</span>
                  </label>
                  {useApiCheckout && (
                    <button
                      type="button"
                      onClick={() => setShowEmailForm(false)}
                      className="text-[11px] font-semibold text-[#FCD6E7] underline underline-offset-2 hover:text-white"
                    >
                      К оплате
                    </button>
                  )}
                </div>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-[42px] w-full rounded-xl border border-white/20 bg-black/45 px-3.5 text-xs font-semibold text-white placeholder:text-white/45 focus:border-[#F20A83] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={checking}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full bg-white text-xs font-extrabold text-[#111111] uppercase transition-colors hover:bg-[#FCD6E7] disabled:opacity-50"
                >
                  {checking ? 'Проверяем...' : 'Найти и привязать оплату'}
                </button>
              </form>
            )
          )}

          {claimError && (
            <p className="mt-3 rounded-xl bg-[#D94343]/25 px-3 py-2 text-xs font-semibold text-[#FCA5A5]">
              {claimError}
            </p>
          )}
          {claimNotice && (
            <p className="mt-3 rounded-xl bg-white/12 px-3 py-2 text-xs font-semibold text-[#FCD6E7]">
              {claimNotice}
            </p>
          )}
        </div>

        <div className="relative z-10 space-y-2.5">
          {useApiCheckout ? (
            showEmailForm ? (
              <button
                type="button"
                onClick={() => {
                  setShowEmailForm(false);
                  setClaimError(null);
                  setClaimNotice(null);
                }}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#F20A83] px-6 text-sm font-extrabold text-white uppercase shadow-[0_8px_24px_rgba(242,10,131,0.4)] hover:bg-[#d80774]"
              >
                <span>{isNone ? 'Перейти к оплате' : 'Продлить подписку'}</span>
                <ExternalLink className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                form="gc-api-checkout-form"
                disabled={checkoutLoading || checking}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#F20A83] px-6 text-sm font-extrabold text-white uppercase shadow-[0_8px_24px_rgba(242,10,131,0.4)] hover:bg-[#d80774] disabled:opacity-50"
              >
                <span>
                  {checkoutLoading
                    ? 'Создаём заказ...'
                    : isNone
                      ? 'Оплатить подписку'
                      : 'Продлить подписку'}
                </span>
                <ExternalLink className="h-4 w-4" />
              </button>
            )
          ) : user.checkoutUrl ? (
            <button
              type="button"
              onClick={() => openExternalCheckout(user.checkoutUrl!)}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#F20A83] px-6 text-sm font-extrabold text-white uppercase shadow-[0_8px_24px_rgba(242,10,131,0.4)] hover:bg-[#d80774]"
            >
              <span>{isNone ? 'Оплатить подписку' : 'Продлить подписку'}</span>
              <ExternalLink className="h-4 w-4" />
            </button>
          ) : (
            !user.subscriptionEnforced && (
              <button
                type="button"
                onClick={() => onActivateSubscription('active')}
                className="min-h-[52px] w-full rounded-full bg-[#F20A83] px-6 text-sm font-extrabold text-white uppercase shadow-[0_8px_24px_rgba(242,10,131,0.4)] hover:bg-[#d80774]"
              >
                Продлить и открыть доступ (демо)
              </button>
            )
          )}

          {onRefreshSubscription && (
            <button
              type="button"
              disabled={checking || checkoutLoading}
              onClick={handleRefresh}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-xs font-bold text-white uppercase hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
              <span>Я уже оплатила — проверить доступ</span>
            </button>
          )}

          <button
            type="button"
            disabled={checking || checkoutLoading}
            onClick={() => onActivateSubscription('active')}
            className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-dashed border-[#FCD6E7]/55 bg-[#F20A83]/15 px-5 text-xs font-extrabold text-[#FCD6E7] uppercase transition-colors hover:bg-[#F20A83]/25 disabled:opacity-50"
          >
            <span>Тест: оплата прошла</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          {!showEmailForm && onClaimByEmail && (
            <button
              type="button"
              onClick={() => setShowEmailForm(true)}
              className="min-h-[38px] w-full text-center text-xs font-semibold text-[#FCD6E7] underline underline-offset-4 hover:text-white"
            >
              Покупала с сайта GetCourse — привязать по email
            </button>
          )}

          <div className="flex items-center justify-between pt-1 text-xs">
            <a
              href={supportUrl}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-white/75 underline underline-offset-4 hover:text-white"
            >
              Написать в поддержку
            </a>
            <button
              type="button"
              onClick={onLogout}
              className="font-semibold text-white/75 underline underline-offset-4 hover:text-white"
            >
              Сменить аккаунт
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function pluralizeRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const mod10 = abs % 10;
  if (abs >= 11 && abs <= 19) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

interface PreAccessCountdownProps {
  user: TelegramUserProfile;
  canBypassPreview?: boolean;
  onBypassPreview?: () => void;
  onBackToPaywallTest?: () => void;
  onRefreshSubscription?: () => Promise<boolean>;
  onLogout: () => void;
}

/**
 * Экран ожидания после оплаты: обратный отсчёт до 4 января (вход в приложение),
 * с пояснением, что уроки и оплаченный месяц стартуют 11 января.
 */
export const PreAccessCountdownScreen: React.FC<PreAccessCountdownProps> = ({
  user,
  canBypassPreview = false,
  onBypassPreview,
  onBackToPaywallTest,
  onRefreshSubscription,
  onLogout,
}) => {
  const parsedTarget = Date.parse(user.appOpenIso || '2027-01-04T00:00:00+03:00');
  const targetMs = Number.isFinite(parsedTarget)
    ? parsedTarget
    : Date.parse('2027-01-04T00:00:00+03:00');

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [refreshing, setRefreshing] = useState(false);
  const autoRefreshedRef = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const remainingMs = Math.max(0, targetMs - nowMs);
  useEffect(() => {
    if (remainingMs <= 0 && !autoRefreshedRef.current) {
      autoRefreshedRef.current = true;
      void onRefreshSubscription?.();
    }
  }, [remainingMs, onRefreshSubscription]);

  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  const appOpenLabel = user.appOpenLabel || '4 января';
  const lessonsStartLabel = user.lessonsStartLabel || '11 января';
  const supportUrl = user.supportUrl || 'https://t.me/highheelsclub_support';

  const units = [
    { value: days, label: pluralizeRu(days, 'день', 'дня', 'дней') },
    { value: hours, label: pluralizeRu(hours, 'час', 'часа', 'часов') },
    { value: minutes, label: pluralizeRu(minutes, 'минута', 'минуты', 'минут') },
    { value: seconds, label: pluralizeRu(seconds, 'секунда', 'секунды', 'секунд') },
  ];

  const handleRefresh = async () => {
    if (!onRefreshSubscription) return;
    setRefreshing(true);
    await onRefreshSubscription();
    setRefreshing(false);
  };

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
              'linear-gradient(180deg, rgba(13,9,11,0.72) 0%, rgba(13,9,11,0.92) 60%, #0D090B 100%)',
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <span className="font-display text-lg uppercase">HIGH HEELS CLUB</span>
          <SketchStar className="h-11 w-11" />
        </div>

        <div className="relative z-10 my-auto py-5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E91E78]/45 bg-[#E91E78]/20 px-3 py-1 text-[10.5px] font-extrabold tracking-[0.08em] text-[#FCD6E7] uppercase">
            <Sparkles className="h-3 w-3 text-[#E91E78]" />
            <span>Подписка активна · добро пожаловать</span>
          </span>

          <h1 className="font-display mt-3.5 text-[38px] leading-[0.94] uppercase">
            ДОСТУП ОТКРОЕТСЯ{' '}
            <span className="text-[#F20A83]">{appOpenLabel}</span>
          </h1>
          <p className="mt-2.5 text-xs leading-relaxed text-white/80 sm:text-sm">
            {user.firstName}, твоё место в закрытом наборе закреплено. Запускаем обратный отсчёт до
            открытия кабинета:
          </p>

          {/* 4-Column Countdown Grid */}
          <div className="mt-4 grid grid-cols-4 gap-2">
            {units.map((unit) => (
              <div
                key={unit.label}
                className="flex flex-col items-center justify-center rounded-[16px] border border-white/15 bg-white/10 px-2 py-3 backdrop-blur-sm"
              >
                <span className="font-display text-[32px] leading-none text-white tabular-nums sm:text-[36px]">
                  {String(unit.value).padStart(2, '0')}
                </span>
                <span className="mt-1 text-[10px] font-bold tracking-wide text-[#FCD6E7] uppercase">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>

          {/* Two-stage schedule card */}
          <div className="mt-4 space-y-3 rounded-[20px] border border-white/15 bg-white/10 p-4 text-xs">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#F20A83]" />
              <div>
                <p className="font-extrabold text-white uppercase">
                  {appOpenLabel} — вход в Mini App
                </p>
                <p className="mt-0.5 leading-relaxed text-white/75">
                  Откроется личный кабинет клуба: пройдёшь анкету, соберёшь персональный маршрут и
                  загрузишь видео Точки А.
                </p>
              </div>
            </div>

            <div className="border-t border-white/10 pt-3 flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#FCD6E7]" />
              <div>
                <p className="font-extrabold text-[#FCD6E7] uppercase">
                  {lessonsStartLabel} — старт уроков и месяца
                </p>
                <p className="mt-0.5 leading-relaxed text-white/75">
                  Откроется доступ к урокам, и только с {lessonsStartLabel} начнётся твой оплаченный
                  месяц (дни до старта не сгорают).
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-2.5">
          {onRefreshSubscription && (
            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-xs font-bold text-white uppercase transition-colors hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Обновить статус</span>
            </button>
          )}

          {canBypassPreview && onBypassPreview && (
            <button
              type="button"
              onClick={onBypassPreview}
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-[#F20A83] px-5 text-xs font-extrabold text-white uppercase shadow-[0_6px_18px_rgba(242,10,131,0.35)] hover:bg-[#d80774]"
            >
              <span>Открыть предпросмотр клуба</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}

          {onBackToPaywallTest && (
            <button
              type="button"
              onClick={onBackToPaywallTest}
              className="min-h-[34px] w-full text-center text-xs font-semibold text-[#FCD6E7] underline underline-offset-4 hover:text-white"
            >
              Вернуться к экрану оплаты (тест)
            </button>
          )}

          <div className="flex items-center justify-between pt-1 text-xs">
            <a
              href={supportUrl}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-white/75 underline underline-offset-4 hover:text-white"
            >
              Написать в поддержку
            </a>
            <button
              type="button"
              onClick={onLogout}
              className="font-semibold text-white/75 underline underline-offset-4 hover:text-white"
            >
              Сменить аккаунт
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export interface OnboardingCompletionPayload {
  memberName?: string;
  danceStatus?: DanceStatus;
  directionId: DirectionId;
  secondaryDirectionId?: DirectionId | null;
  primaryGoalId: string;
  primaryGoal: string;
  selectedGoals: string[];
  selectedQualities?: string[];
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
    kinescopeVideoId?: string;
    kinescopeEmbedUrl?: string;
    kinescopePlayUrl?: string;
    kinescopeStatus?: string;
    posterUrl?: string;
    durationLabel?: string;
    comment: string;
  } | null;
}

export interface DiagnosticVideoPayload {
  title: string;
  sourceType: 'file' | 'link' | 'demo';
  videoUrl?: string;
  kinescopeVideoId?: string;
  kinescopeEmbedUrl?: string;
  kinescopePlayUrl?: string;
  kinescopeStatus?: string;
  posterUrl?: string;
  durationLabel?: string;
  comment: string;
}

interface OnboardingWizardProps {
  user: TelegramUserProfile;
  cycleNumber: number;
  initialScoresOverride?: Record<SkillId, number>;
  canCancel?: boolean;
  onCancel?: () => void;
  onSaveOnboarding?: (params: OnboardingCompletionPayload) => void;
  onSubmitIntroVideo?: (video: DiagnosticVideoPayload) => void;
  onFinishWizard?: () => void;
  onComplete?: (params: OnboardingCompletionPayload) => void;
}

interface OnboardingDraft {
  step: number;
  memberName: string;
  danceStatus: DanceStatus | null;
  selectedDirections: DirectionId[];
  selectedGoalIds: string[];
  primaryGoalId: string | null;
  selectedWishes: string[];
  supportPreference?: SupportPreference | null;
  draftScores: Record<SkillId, number | null>;
}

function getDraftStorageKey(tgId: string): string {
  return `hhc_onboarding_draft_v4_${tgId}`;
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

export function hasOnboardingDraft(tgId: string): boolean {
  const draft = loadDraft(tgId);
  if (!draft) return false;
  return (
    draft.step > 1 ||
    draft.danceStatus !== null ||
    draft.selectedDirections.length > 0 ||
    draft.selectedGoalIds.length > 0 ||
    draft.selectedWishes.length > 0
  );
}

/**
 * 8-экранный онбординг HIGH HEELS CLUB по ТЗ ред. 4 (10.12.2026) с сохранением черновика (ONB-13)
 */
export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  user,
  cycleNumber,
  initialScoresOverride,
  canCancel = false,
  onCancel,
  onSaveOnboarding,
  onSubmitIntroVideo,
  onFinishWizard,
  onComplete,
}) => {
  const initialDraft = useMemo(() => loadDraft(user.telegramId), [user.telegramId]);

  const [step, setStep] = useState<number>(() => {
    const saved = initialDraft?.step ?? 1;
    // Не восстанавливаем на шаг 7/8 до пересчёта evaluation — возвращаем максимум на 6-й (шкалы)
    return saved > 6 ? 6 : Math.max(1, saved);
  });

  const [memberName, setMemberName] = useState<string>(
    () => initialDraft?.memberName ?? user.firstName ?? ''
  );
  const [danceStatus, setDanceStatus] = useState<DanceStatus | null>(
    () => normalizeDanceStatus(initialDraft?.danceStatus) ?? null
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const [selectedDirections, setSelectedDirections] = useState<DirectionId[]>(() =>
    (initialDraft?.selectedDirections ?? [])
      .map((d) => normalizeDirectionId(d))
      .slice(0, 2)
  );
  const directionId: DirectionId = selectedDirections[0] ?? 'artist';
  const secondaryDirectionId: DirectionId | null = selectedDirections[1] ?? null;

  const directionTitle = useMemo(() => {
    if (selectedDirections.length === 0) return '';
    const primary = DIRECTIONS.find((d) => d.id === selectedDirections[0])?.title ?? '';
    const secondary = selectedDirections[1]
      ? DIRECTIONS.find((d) => d.id === selectedDirections[1])?.title
      : '';
    return secondary ? `${primary} + ${secondary}` : primary;
  }, [selectedDirections]);

  const [selectedGoalIds, setSelectedGoalIds] = useState<string[]>(
    () => initialDraft?.selectedGoalIds ?? []
  );
  const [primaryGoalId, setPrimaryGoalId] = useState<string | null>(
    () => initialDraft?.primaryGoalId ?? null
  );
  const [selectedWishes, setSelectedWishes] = useState<string[]>(
    () => initialDraft?.selectedWishes ?? []
  );
  const [supportPreference, setSupportPreference] = useState<SupportPreference | null>(
    () => initialDraft?.supportPreference ?? null
  );
  const onboardingStartedRef = useRef(false);
  const maxStepViewedRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (!onboardingStartedRef.current) {
      onboardingStartedRef.current = true;
      trackMetricEvent('onboarding_started', user.telegramId);
    }
    if (!maxStepViewedRef.current.has(step)) {
      maxStepViewedRef.current.add(step);
      trackMetricEvent('onboarding_step_viewed', user.telegramId, { step });
    }
  }, [step, user.telegramId]);

  const advanceStep = (completedStep: number, nextStep: number) => {
    trackMetricEvent('onboarding_step_completed', user.telegramId, { step: completedStep });
    setStep(nextStep);
  };

  // По умолчанию все 6 навыков не оценены (null) — ноль валидный ответ, автопроставление запрещено (ONB-08)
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

  const [onboardingPersisted, setOnboardingPersisted] = useState(false);

  // Автосохранение черновика анкеты в localStorage (ONB-13)
  useEffect(() => {
    if (onboardingPersisted) return;
    const draft: OnboardingDraft = {
      step,
      memberName,
      danceStatus,
      selectedDirections,
      selectedGoalIds,
      primaryGoalId,
      selectedWishes,
      supportPreference,
      draftScores,
    };
    try {
      localStorage.setItem(getDraftStorageKey(user.telegramId), JSON.stringify(draft));
    } catch {
      // ignore quota errors
    }
  }, [
    onboardingPersisted,
    user.telegramId,
    step,
    memberName,
    danceStatus,
    selectedDirections,
    selectedGoalIds,
    primaryGoalId,
    selectedWishes,
    supportPreference,
    draftScores,
  ]);

  const [evaluation, setEvaluation] = useState<LevelEvaluationResult | null>(null);
  const [evaluatingLevel, setEvaluatingLevel] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  const [introVideoFile, setIntroVideoFile] = useState<File | null>(null);
  const [videoFileName, setVideoFileName] = useState('');
  const [videoDurationLabel, setVideoDurationLabel] = useState<string | undefined>(undefined);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoUploadError, setVideoUploadError] = useState<string | null>(null);
  const [uploadingIntroVideo, setUploadingIntroVideo] = useState(false);
  const [introUploadProgress, setIntroUploadProgress] = useState(0);
  const [introUploadStage, setIntroUploadStage] = useState('');
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | undefined>(undefined);
  const [videoLink, setVideoLink] = useState('');
  const [videoComment, setVideoComment] = useState('');
  const [videoSubmitted, setVideoSubmitted] = useState(false);

  useEffect(() => {
    const backBtn = window.Telegram?.WebApp?.BackButton;
    if (!backBtn) return;

    if (step <= 1 || videoSubmitted) {
      backBtn.hide();
      return;
    }

    const handleTgBack = () => {
      hapticImpact('light');
      setStep((s) => Math.max(1, s - 1));
    };

    backBtn.show();
    backBtn.onClick(handleTgBack);
    return () => {
      backBtn.offClick(handleTgBack);
      backBtn.hide();
    };
  }, [step, videoSubmitted]);

  const handleToggleDirection = (id: DirectionId) => {
    hapticSelection();
    setSelectedDirections((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 2) return prev;
      return [...prev, id];
    });
  };

  const handleMakePrimaryDirection = (id: DirectionId) => {
    setSelectedDirections((prev) => {
      if (!prev.includes(id)) return prev;
      return [id, ...prev.filter((item) => item !== id)];
    });
  };

  const handleToggleGoal = (goalId: string) => {
    setSelectedGoalIds((prev) => {
      if (prev.includes(goalId)) {
        const next = prev.filter((id) => id !== goalId);
        if (primaryGoalId === goalId) {
          const nextRoutable = next.find(
            (id) => CLUB_GOALS.find((g) => g.id === id)?.isRoutable
          );
          setPrimaryGoalId(nextRoutable ?? null);
        }
        return next;
      }
      if (prev.length >= 3) return prev;
      const next = [...prev, goalId];
      const goalObj = CLUB_GOALS.find((g) => g.id === goalId);
      if (goalObj?.isRoutable && (!primaryGoalId || !next.includes(primaryGoalId))) {
        setPrimaryGoalId(goalId);
      }
      return next;
    });
  };

  const handleMakePrimaryGoal = (goalId: string) => {
    const goalObj = CLUB_GOALS.find((g) => g.id === goalId);
    if (!goalObj?.isRoutable) return;
    setPrimaryGoalId(goalId);
  };

  const handleToggleWish = (wishId: string) => {
    setSelectedWishes((prev) => {
      if (prev.includes(wishId)) return prev.filter((id) => id !== wishId);
      if (prev.length >= 3) return prev;
      return [...prev, wishId];
    });
  };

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

  const handleRateSkill = (skillId: SkillId, value: number) => {
    if (draftScores[skillId] !== value) {
      hapticSelection();
    }
    setEvalError(null);
    setDraftScores((prev) => ({ ...prev, [skillId]: value }));
  };

  const resolvedPrimaryGoal = useMemo(() => {
    const matched = CLUB_GOALS.find((g) => g.id === primaryGoalId && g.isRoutable);
    return matched ?? CLUB_GOALS[0];
  }, [primaryGoalId]);

  const wishLabels = useMemo(
    () =>
      selectedWishes.map(
        (idOrLabel) =>
          CLUB_WISHES.find((w) => w.id === idOrLabel || w.label === idOrLabel)?.label ?? idOrLabel
      ),
    [selectedWishes]
  );

  const previewRoute = useMemo(
    () =>
      generatePersonalRoute({
        directionId,
        primaryGoalId: resolvedPrimaryGoal.id,
        primaryGoal: resolvedPrimaryGoal.label,
        selectedWishes,
        scores: completeNumericScores,
        selectedLevel: evaluation?.calculated_level,
        cycleNumber,
        currentWeek: 1,
        isPreliminary: true,
      }),
    [
      directionId,
      resolvedPrimaryGoal.id,
      resolvedPrimaryGoal.label,
      selectedWishes,
      completeNumericScores,
      evaluation?.calculated_level,
      cycleNumber,
    ]
  );

  const handleEvaluateLevel = async () => {
    if (!allSixRated) {
      hapticNotification('warning');
      setEvalError(`Оцени все 6 навыков перед расчётом маршрута (осталось: ${6 - ratedCount}).`);
      return;
    }

    setEvaluatingLevel(true);
    setEvalError(null);
    const inputs = skillRecordToAssessmentInputs(draftScores);

    try {
      const serverEval = await evaluateLevelOnServer(inputs);
      setEvaluation(serverEval);
      hapticNotification('success');
      advanceStep(6, 7);
    } catch {
      const localEval = evaluateDancerLevel(inputs);
      if (!localEval.valid) {
        hapticNotification('warning');
        setEvalError(localEval.error);
        setEvaluatingLevel(false);
        return;
      }
      setEvaluation(localEval);
      hapticNotification('success');
      advanceStep(6, 7);
    } finally {
      setEvaluatingLevel(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoError(null);
    setVideoUploadError(null);
    const check = await validateVideoFileDuration(file, MAX_DIAGNOSTIC_VIDEO_SECONDS);
    if (!check.valid) {
      hapticNotification('warning');
      setVideoError(check.error || 'Видео превышает допустимую длительность.');
      setIntroVideoFile(null);
      setVideoFileName('');
      setVideoPreviewUrl(undefined);
      setVideoDurationLabel(undefined);
      return;
    }
    setIntroVideoFile(file);
    setVideoFileName(file.name);
    setVideoDurationLabel(check.durationLabel);
    setVideoPreviewUrl(URL.createObjectURL(file));
  };

  const buildPayload = (introVideo: DiagnosticVideoPayload | null): OnboardingCompletionPayload => {
    const evalObj =
      evaluation ??
      (evaluateDancerLevel(skillRecordToAssessmentInputs(completeNumericScores)) as Extract<
        LevelEvaluationResult,
        { valid: true }
      >);
    const serverAssessment = buildDancerLevelAssessment(evalObj, evalObj.calculated_level);
    const goalLabels = selectedGoalIds.map(
      (id) => CLUB_GOALS.find((g) => g.id === id)?.label ?? id
    );

    return {
      memberName: memberName.trim() || user.firstName,
      danceStatus: danceStatus ?? 'continuing_dancer',
      directionId,
      secondaryDirectionId,
      primaryGoalId: resolvedPrimaryGoal.id,
      primaryGoal: resolvedPrimaryGoal.label,
      selectedGoals: goalLabels.length ? goalLabels : [resolvedPrimaryGoal.label],
      selectedQualities: wishLabels,
      supportPreference: supportPreference ?? undefined,
      initialScores: completeNumericScores,
      selectedLevel: evalObj.calculated_level,
      levelAssessment: serverAssessment,
      goal12Weeks: resolvedPrimaryGoal.label,
      introVideo,
    };
  };

  /**
   * Сохраняет анкету и предварительный маршрут ДО отправки видео (ONB-12)
   */
  const persistOnboardingNow = () => {
    if (onboardingPersisted) return;
    const payload = buildPayload(null);

    try {
      localStorage.removeItem(getDraftStorageKey(user.telegramId));
    } catch {
      // ignore
    }

    setOnboardingPersisted(true);
    trackMetricEvent('onboarding_completed', user.telegramId, {
      supportPreference: payload.supportPreference,
    });
    trackMetricEvent('preliminary_route_created', user.telegramId, {
      primaryGoalId: payload.primaryGoalId,
      directionId: payload.directionId,
    });
    void syncMemberProfileApi({
      telegramId: user.telegramId,
      name: payload.memberName || user.firstName,
      username: user.username,
      email: user.email,
      goalLabel: payload.primaryGoal,
      directionId: payload.directionId,
      supportPreference: payload.supportPreference,
      routeStatus: 'preliminary_demo',
      initialScores: payload.initialScores,
    });
    saveMemberAssessmentOnServer({
      telegramId: user.telegramId,
      displayName: payload.memberName || user.firstName,
      inputs: skillRecordToAssessmentInputs(completeNumericScores),
      selected_level: payload.selectedLevel,
    }).catch(() => {
      // silent offline fallback
    });

    if (onSaveOnboarding) {
      onSaveOnboarding(payload);
    } else if (onComplete) {
      onComplete(payload);
    }
  };

  const finalizeStep8VideoSubmit = (kinescopeMeta?: {
    videoId?: string;
    embedUrl?: string;
    playUrl?: string;
    status?: string;
    posterUrl?: string;
  }) => {
    persistOnboardingNow();
    const video: DiagnosticVideoPayload = {
      title: videoFileName || 'Точка А · Стартовое видео (ссылка)',
      sourceType: videoFileName ? 'file' : 'link',
      videoUrl:
        kinescopeMeta?.playUrl ||
        kinescopeMeta?.embedUrl ||
        videoPreviewUrl ||
        videoLink.trim() ||
        undefined,
      kinescopeVideoId: kinescopeMeta?.videoId,
      kinescopeEmbedUrl: kinescopeMeta?.embedUrl,
      kinescopePlayUrl: kinescopeMeta?.playUrl,
      kinescopeStatus: kinescopeMeta?.status,
      posterUrl: kinescopeMeta?.posterUrl,
      durationLabel: videoDurationLabel || '01:00',
      comment:
        videoComment.trim() ||
        'Стартовое видео Точки А для проверки маршрута куратором.',
    };

    if (onSubmitIntroVideo) {
      onSubmitIntroVideo(video);
    }
    hapticNotification('success');
    setVideoSubmitted(true);
  };

  const handleVideoSubmitOnStep8 = async (skipCloudUpload = false) => {
    if (uploadingIntroVideo) return;
    setVideoUploadError(null);

    if (introVideoFile && !skipCloudUpload) {
      setUploadingIntroVideo(true);
      setIntroUploadProgress(2);
      setIntroUploadStage('Загружаем видео в Kinescope...');
      const uploadRes = await uploadVideoToKinescope({
        file: introVideoFile,
        title: `${memberName.trim() || user.firstName} · Точка А · ${introVideoFile.name}`,
        description: videoComment.trim(),
        onProgress: (pct, stage) => {
          setIntroUploadProgress(pct);
          if (stage) setIntroUploadStage(stage);
        },
      });
      setUploadingIntroVideo(false);
      if (!uploadRes.ok) {
        hapticNotification('warning');
        trackMetricEvent('action_error', user.telegramId, {
          action: 'diagnostic_a_submitted',
          errorCode: 'kinescope_upload_failed',
        });
        setVideoUploadError(uploadRes.error || 'Не удалось загрузить видео в Kinescope.');
        return;
      }
      finalizeStep8VideoSubmit({
        videoId: uploadRes.videoId,
        embedUrl: uploadRes.embedUrl,
        playUrl: uploadRes.playUrl,
        status: uploadRes.status,
        posterUrl: uploadRes.posterUrl,
      });
      return;
    }

    finalizeStep8VideoSubmit();
  };

  const exitWizardToClub = () => {
    if (onFinishWizard) {
      onFinishWizard();
    } else if (onCancel) {
      onCancel();
    }
  };

  // ЭКРАН 1 (1/9): «БУДЕМ РАСТИ ВМЕСТЕ?»
  if (step === 1) {
    return (
      <IntroWelcomeStep
        cycleNumber={cycleNumber}
        canCancel={canCancel}
        onCancel={onCancel}
        onStart={() => {
          hapticImpact('medium');
          advanceStep(1, 2);
        }}
      />
    );
  }

  // ЭКРАН 2 (2/9): «ДАВАЙ ЗНАКОМИТЬСЯ!» (Имя + 4 статуса)
  if (step === 2) {
    return (
      <WelcomeOrganicStep
        memberName={memberName}
        danceStatus={danceStatus}
        canCancel={canCancel}
        onChangeName={setMemberName}
        onSelectStatus={setDanceStatus}
        onBack={() => {
          hapticImpact('light');
          setStep(1);
        }}
        onCancel={onCancel}
        onNext={() => {
          hapticImpact('medium');
          advanceStep(2, 3);
        }}
      />
    );
  }

  // ЭКРАН 3 (3/9): «КЕМ ТЫ ХОЧЕШЬ СТАТЬ В ТАНЦАХ?» (5 направлений, до 2)
  if (step === 3) {
    return (
      <DirectionLiquidStep
        selectedDirections={selectedDirections}
        stepIndexLabel="3/9"
        canCancel={canCancel}
        onToggleDirection={handleToggleDirection}
        onMakePrimary={handleMakePrimaryDirection}
        onBack={() => {
          hapticImpact('light');
          setStep(2);
        }}
        onNext={() => {
          hapticImpact('medium');
          advanceStep(3, 4);
        }}
        onCancel={onCancel}
      />
    );
  }

  // ЭКРАН 4 (4/9): «К ЧЕМУ БУДЕМ ИДТИ?» (9 целей, до 3 + основная)
  if (step === 4) {
    return (
      <GoalsOrganicStep
        selectedGoalIds={selectedGoalIds}
        primaryGoalId={primaryGoalId}
        selectedDirections={selectedDirections}
        directionTitle={directionTitle}
        stepIndexLabel="4/9"
        canCancel={canCancel}
        onToggleGoal={handleToggleGoal}
        onMakePrimaryGoal={handleMakePrimaryGoal}
        onBack={() => {
          hapticImpact('light');
          setStep(3);
        }}
        onNext={() => {
          hapticImpact('medium');
          advanceStep(4, 5);
        }}
        onCancel={onCancel}
      />
    );
  }

  // ЭКРАН 5 (5/9): «ЧТО ХОЧЕТСЯ ПРОКАЧАТЬ В СВОЁМ ТАНЦЕ?» (11 пожеланий, до 3)
  if (step === 5) {
    return (
      <QualitiesFeelingsStep
        selectedWishes={selectedWishes}
        stepIndexLabel="5/9"
        canCancel={canCancel}
        onToggleWish={handleToggleWish}
        onBack={() => {
          hapticImpact('light');
          setStep(4);
        }}
        onNext={() => {
          hapticImpact('medium');
          advanceStep(5, 6);
        }}
        onCancel={onCancel}
      />
    );
  }

  // ЭКРАН 6 (6/9): «А ТЕПЕРЬ ОПРЕДЕЛИМ ТВОЮ ТЕКУЩУЮ ТОЧКУ» (6 шкал 0–10)
  if (step === 6) {
    return (
      <SkillsOrganicStep
        draftScores={draftScores}
        initialScoresOverride={initialScoresOverride}
        ratedCount={ratedCount}
        allSixRated={allSixRated}
        evaluatingLevel={evaluatingLevel}
        evalError={evalError}
        stepIndexLabel="6/9"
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
          setStep(5);
        }}
        onCancel={onCancel}
      />
    );
  }

  // ЭКРАН 7 (7/9): «КАК ТЕБЕ КОМФОРТНЕЕ ДВИГАТЬСЯ К СВОЕЙ ЦЕЛИ?» (ONB-16)
  if (step === 7) {
    return (
      <SupportPreferenceStep
        value={supportPreference}
        stepIndexLabel="7/9"
        canCancel={canCancel}
        onChange={(pref) => {
          hapticSelection();
          setSupportPreference(pref);
        }}
        onBack={() => {
          hapticImpact('light');
          setStep(6);
        }}
        onNext={() => {
          if (!supportPreference) return;
          hapticImpact('medium');
          advanceStep(7, 8);
        }}
        onCancel={onCancel}
      />
    );
  }

  // ЭКРАН 8 (8/9): «ТВОЙ МАРШРУТ ГОТОВ!» (Единый экран результата до отправки видео)
  if (step === 8) {
    const secondaryTitle = secondaryDirectionId
      ? DIRECTIONS.find((d) => d.id === secondaryDirectionId)?.title
      : undefined;

    return (
      <RouteResultStep
        memberName={memberName.trim() || user.firstName}
        directionId={directionId}
        secondaryDirectionTitle={secondaryTitle}
        primaryGoalLabel={resolvedPrimaryGoal.label}
        previewRoute={previewRoute}
        stepIndexLabel="8/9"
        canCancel={canCancel}
        onFixPointA={() => {
          hapticImpact('medium');
          persistOnboardingNow();
          advanceStep(8, 9);
        }}
        onDeferToClub={() => {
          hapticNotification('success');
          persistOnboardingNow();
          trackMetricEvent('onboarding_step_completed', user.telegramId, { step: 8 });
          exitWizardToClub();
        }}
        onBack={() => {
          hapticImpact('light');
          setStep(7);
        }}
        onCancel={onCancel}
      />
    );
  }

  // ЭКРАН 9 (9/9): «ДАВАЙ ЗАФИКСИРУЕМ ТВОЮ ТОЧКУ А» (до 1,5 мин / 90 сек)
  return (
    <DiagnosticVideoOrganicStep
      curatorName={user.curatorName}
      videoFileName={videoFileName}
      videoDurationLabel={videoDurationLabel}
      videoError={videoError}
      videoUploadError={videoUploadError}
      uploading={uploadingIntroVideo}
      uploadProgress={introUploadProgress}
      uploadStage={introUploadStage}
      videoPreviewUrl={videoPreviewUrl}
      videoLink={videoLink}
      videoComment={videoComment}
      submitted={videoSubmitted}
      stepIndexLabel="9/9"
      canCancel={canCancel}
      onFileChange={handleFileChange}
      onChangeVideoLink={(val) => {
        setVideoLink(val);
        setVideoError(null);
      }}
      onChangeVideoComment={setVideoComment}
      onSubmitVideo={() => void handleVideoSubmitOnStep8(false)}
      onFallbackLocalSubmit={() => void handleVideoSubmitOnStep8(true)}
      onFinishToRoute={() => {
        hapticImpact('medium');
        trackMetricEvent('onboarding_step_completed', user.telegramId, { step: 9 });
        exitWizardToClub();
      }}
      onSkipToRoute={() => {
        persistOnboardingNow();
        exitWizardToClub();
      }}
      onBack={() => {
        hapticImpact('light');
        setStep(8);
      }}
      onCancel={onCancel}
    />
  );
};
