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
import { DanceStatusStep, WelcomeNameStep } from './onboarding/WelcomeOrganicStep';
import { BrandStarSticker, PrintStar } from './EditorialAccents';
import { SketchStar, SketchUnderline } from './Y2KDoodles';
import {
  hapticImpact,
  hapticNotification,
  hapticSelection,
} from '../utils/haptics';
import {
  MAX_POINT_A_CLIP_SECONDS,
  validateVideoFileDuration,
} from '../utils/videoValidation';

interface TelegramEntryProps {
  onLoginExisting?: () => void;
  onLoginNew: (name: string, handle: string) => void;
}

/** Экран входа через Telegram в том же ч/б + розовый editorial стиле */
export const TelegramEntryScreen: React.FC<TelegramEntryProps> = ({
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

        <div className="relative z-10 flex items-start justify-between px-6 pt-tg-header sm:pt-7">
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

function useSecretLogoTap(onUnlock?: () => void) {
  const countRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return () => {
    if (!onUnlock) return;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    countRef.current += 1;
    if (countRef.current >= 10) {
      countRef.current = 0;
      hapticNotification('success');
      onUnlock();
      return;
    }
    timerRef.current = window.setTimeout(() => {
      countRef.current = 0;
      timerRef.current = null;
    }, 1200);
  };
}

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
  onSecretEnterApp?: () => void;
  onBackToPreview?: () => void;
  onLogout: () => void;
}

export const SubscriptionGateScreen: React.FC<SubscriptionPaywallProps> = ({
  user,
  onActivateSubscription,
  onRefreshSubscription,
  onClaimByEmail,
  onStartApiCheckout,
  onSecretEnterApp,
  onBackToPreview,
  onLogout,
}) => {
  const handleLogoTap = useSecretLogoTap(onSecretEnterApp);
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

  const supportUrl = user.supportUrl || 'https://t.me/kkulakova_bot';

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#FAF8F6] sm:bg-[#EAE3E6] sm:p-5">
      <div className="relative flex min-h-[100dvh] w-full max-w-[440px] flex-col justify-between overflow-hidden bg-[#FAF8F6] px-5 py-6 pt-tg-header pb-safe text-[#111111] sm:min-h-[820px] sm:rounded-[32px] sm:border sm:border-[#EAE3E6] sm:shadow-club-floating">
        <PrintStar
          variant="bw-leopard-pink"
          className="pointer-events-none absolute -right-12 bottom-24 z-0 h-44 w-44 rotate-[20deg] opacity-[0.14]"
        />

        {/* Top bar */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div
            onClick={handleLogoTap}
            className="flex cursor-default select-none items-center gap-2 min-w-0"
          >
            <BrandStarSticker className="shrink-0" />
            <span className="font-display truncate text-[20px] leading-none uppercase text-[#111111]">
              HIGH HEELS CLUB
            </span>
          </div>
          {onBackToPreview ? (
            <button
              type="button"
              onClick={onBackToPreview}
              className="shrink-0 rounded-full border border-[#EAE3E6] bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#111111] shadow-club-card transition-colors hover:border-[#E91E78] hover:text-[#E91E78]"
            >
              ← К предпросмотру
            </button>
          ) : (
            <span className="shrink-0 rounded-full border border-[#EAE3E6] bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#6F686C] shadow-club-card">
              Доступ в клуб
            </span>
          )}
        </div>

        {/* Main content */}
        <div className="relative z-10 my-auto space-y-4 py-4">
          {/* Compact editorial photo banner */}
          <div className="relative h-36 shrink-0 overflow-hidden rounded-[22px] bg-[#111111] shadow-club-card">
            <img
              src="/assets/onboarding/pink_heels_stage.jpg"
              alt="High Heels Club"
              className="h-full w-full object-cover object-center opacity-85"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(17,17,17,0.12) 0%, rgba(17,17,17,0.72) 100%)',
              }}
            />
            <PrintStar
              variant="leopard-starburst-pink"
              className="pointer-events-none absolute top-2.5 right-2.5 h-12 w-12 -rotate-[12deg] drop-shadow-[0_4px_12px_rgba(233,30,120,0.4)]"
            />
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#E91E78] px-3 py-1 text-[10.5px] font-extrabold tracking-wide text-white uppercase">
              <Lock className="h-3 w-3" />
              <span>{isNone ? 'Оплата доступа' : 'Подписка'}</span>
            </span>
          </div>

          <div>
            <h1 className="font-display text-[32px] leading-[0.94] uppercase text-[#111111] sm:text-[36px]">
              {isNone ? (
                <>
                  ПОДПИСКА ЕЩЁ <span className="text-[#E91E78]">НЕ НАЙДЕНА</span>
                </>
              ) : user.subscriptionStatus === 'pending_renewal' ? (
                <>
                  ОЖИДАЕТСЯ <span className="text-[#E91E78]">ПРОДЛЕНИЕ</span>
                </>
              ) : (
                <>
                  ДОСТУП <span className="text-[#E91E78]">ПРИОСТАНОВЛЕН</span>
                </>
              )}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#6F686C] sm:text-[13px]">
              {description}
            </p>
          </div>

          {useApiCheckout && !showEmailForm ? (
            <form
              id="gc-api-checkout-form"
              onSubmit={handleApiCheckoutSubmit}
              className="space-y-2.5 rounded-[20px] border border-[#EAE3E6] bg-white p-4 shadow-club-card"
            >
              <label className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#111111] uppercase">
                <Mail className="h-3.5 w-3.5 text-[#E91E78]" />
                <span>Твой email для заказа и чека</span>
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@example.com"
                className="min-h-[44px] w-full rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 text-xs font-semibold text-[#111111] placeholder:text-[#9A9095] focus:border-[#E91E78] focus:bg-white focus:outline-none"
              />
              {lastPaymentLink && (
                <button
                  type="button"
                  onClick={() => openExternalCheckout(lastPaymentLink)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E91E78] underline underline-offset-4 hover:text-[#111111]"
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
                className="space-y-2.5 rounded-[20px] border border-[#EAE3E6] bg-white p-4 shadow-club-card"
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#111111] uppercase">
                    <Mail className="h-3.5 w-3.5 text-[#E91E78]" />
                    <span>Email из заказа GetCourse</span>
                  </label>
                  {useApiCheckout && (
                    <button
                      type="button"
                      onClick={() => setShowEmailForm(false)}
                      className="text-[11px] font-bold text-[#E91E78] underline underline-offset-2 hover:text-[#111111]"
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
                  className="min-h-[44px] w-full rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 text-xs font-semibold text-[#111111] placeholder:text-[#9A9095] focus:border-[#E91E78] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={checking}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] text-xs font-extrabold text-white uppercase transition-colors hover:bg-[#E91E78] disabled:opacity-50"
                >
                  {checking ? 'Проверяем...' : 'Найти и привязать оплату'}
                </button>
              </form>
            )
          )}

          {claimError && (
            <p className="rounded-xl bg-[#D94343]/10 px-3.5 py-2.5 text-xs font-bold text-[#D94343]">
              {claimError}
            </p>
          )}
          {claimNotice && (
            <p className="rounded-xl bg-[#FCD6E7]/55 px-3.5 py-2.5 text-xs font-bold text-[#111111]">
              {claimNotice}
            </p>
          )}
        </div>

        {/* Bottom actions */}
        <div className="relative z-10 space-y-2.5 pt-2">
          {useApiCheckout ? (
            showEmailForm ? (
              <button
                type="button"
                onClick={() => {
                  setShowEmailForm(false);
                  setClaimError(null);
                  setClaimNotice(null);
                }}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] px-6 text-sm font-extrabold text-white uppercase shadow-[0_8px_22px_rgba(233,30,120,0.28)] transition-colors hover:bg-[#c91666]"
              >
                <span>{isNone ? 'Перейти к оплате' : 'Продлить подписку'}</span>
                <ExternalLink className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                form="gc-api-checkout-form"
                disabled={checkoutLoading || checking}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] px-6 text-sm font-extrabold text-white uppercase shadow-[0_8px_22px_rgba(233,30,120,0.28)] transition-colors hover:bg-[#c91666] disabled:opacity-50"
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
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] px-6 text-sm font-extrabold text-white uppercase shadow-[0_8px_22px_rgba(233,30,120,0.28)] transition-colors hover:bg-[#c91666]"
            >
              <span>{isNone ? 'Оплатить подписку' : 'Продлить подписку'}</span>
              <ExternalLink className="h-4 w-4" />
            </button>
          ) : (
            !user.subscriptionEnforced && (
              <button
                type="button"
                onClick={() => onActivateSubscription('active')}
                className="min-h-[52px] w-full rounded-full bg-[#E91E78] px-6 text-sm font-extrabold text-white uppercase shadow-[0_8px_22px_rgba(233,30,120,0.28)] transition-colors hover:bg-[#c91666]"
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
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#EAE3E6] bg-white px-5 text-xs font-bold text-[#111111] uppercase transition-colors hover:border-[#111111]/30 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#E91E78] ${checking ? 'animate-spin' : ''}`} />
              <span>Я уже оплатила — проверить доступ</span>
            </button>
          )}

          {!user.subscriptionEnforced && (
            <button
              type="button"
              disabled={checking || checkoutLoading}
              onClick={() => onActivateSubscription('active')}
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-dashed border-[#E91E78]/45 bg-[#FCD6E7]/35 px-5 text-xs font-extrabold text-[#111111] uppercase transition-colors hover:bg-[#FCD6E7]/60 disabled:opacity-50"
            >
              <span>Тест: оплата прошла</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#E91E78]" />
            </button>
          )}

          {!showEmailForm && onClaimByEmail && (
            <button
              type="button"
              onClick={() => setShowEmailForm(true)}
              className="min-h-[38px] w-full text-center text-xs font-bold text-[#E91E78] underline underline-offset-4 hover:text-[#111111]"
            >
              Покупала с сайта GetCourse — привязать по email
            </button>
          )}

          <div className="flex items-center justify-between pt-1 text-xs">
            <a
              href={supportUrl}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#6F686C] underline underline-offset-4 hover:text-[#111111]"
            >
              Написать в поддержку
            </a>
            <button
              type="button"
              onClick={onLogout}
              className="font-semibold text-[#6F686C] underline underline-offset-4 hover:text-[#111111]"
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
  onSecretEnterApp?: () => void;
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
  onSecretEnterApp,
  onRefreshSubscription,
  onLogout,
}) => {
  const handleLogoTap = useSecretLogoTap(onSecretEnterApp);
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
  const supportUrl = user.supportUrl || 'https://t.me/kkulakova_bot';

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
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#FAF8F6] sm:bg-[#EAE3E6] sm:p-5">
      <div className="relative flex min-h-[100dvh] w-full max-w-[440px] flex-col justify-between overflow-hidden bg-[#FAF8F6] px-5 py-6 pt-tg-header pb-safe text-[#111111] sm:min-h-[820px] sm:rounded-[32px] sm:border sm:border-[#EAE3E6] sm:shadow-club-floating">
        <PrintStar
          variant="bw-leopard-pink"
          className="pointer-events-none absolute -right-12 bottom-24 z-0 h-44 w-44 rotate-[20deg] opacity-[0.14]"
        />

        {/* Top bar */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div
            onClick={handleLogoTap}
            className="flex cursor-default select-none items-center gap-2 min-w-0"
          >
            <BrandStarSticker className="shrink-0" />
            <span className="font-display truncate text-[20px] leading-none uppercase text-[#111111]">
              HIGH HEELS CLUB
            </span>
          </div>
          <span className="shrink-0 rounded-full border border-[#EAE3E6] bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#6F686C] shadow-club-card">
            Закрытый набор
          </span>
        </div>

        {/* Main content */}
        <div className="relative z-10 my-auto py-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCD6E7]/75 px-3 py-1 text-[10.5px] font-extrabold tracking-[0.06em] text-[#E91E78] uppercase">
              <Sparkles className="h-3 w-3 text-[#E91E78]" />
              <span>Подписка активна</span>
            </span>
            <PrintStar
              variant="chrome-burst"
              className="h-9 w-9 shrink-0 rotate-[10deg] drop-shadow-[0_3px_8px_rgba(17,17,17,0.16)]"
            />
          </div>

          <h1 className="font-display mt-3.5 text-[38px] leading-[0.92] uppercase text-[#111111]">
            ДОСТУП ОТКРОЕТСЯ
            <br />
            <span className="text-[#E91E78]">{appOpenLabel}</span>
          </h1>
          <p className="mt-2.5 text-xs leading-relaxed text-[#6F686C] sm:text-sm">
            {user.firstName}, твоё место в закрытом наборе закреплено. Запускаем обратный отсчёт до
            открытия кабинета:
          </p>

          {/* 4-Column Countdown Grid */}
          <div className="mt-4 grid grid-cols-4 gap-2">
            {units.map((unit) => (
              <div
                key={unit.label}
                className="flex flex-col items-center justify-center rounded-[18px] border border-[#EAE3E6] bg-white px-2 py-3 shadow-club-card"
              >
                <span className="font-display text-[32px] leading-none text-[#111111] tabular-nums sm:text-[36px]">
                  {String(unit.value).padStart(2, '0')}
                </span>
                <span className="mt-1 text-[10px] font-bold tracking-wide text-[#E91E78] uppercase">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>

          {/* Two-stage schedule card */}
          <div className="mt-4 space-y-3 rounded-[22px] border border-[#EAE3E6] bg-white p-4 text-xs shadow-club-card">
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FCD6E7]/65 text-[#E91E78]">
                <Clock className="h-4 w-4" />
              </span>
              <div>
                <p className="font-extrabold text-[#111111] uppercase">
                  {appOpenLabel} — вход в Mini App
                </p>
                <p className="mt-0.5 leading-relaxed text-[#6F686C]">
                  Откроется личный кабинет клуба: пройдёшь анкету, соберёшь персональный маршрут и
                  загрузишь видео Точки А.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-[#EAE3E6] pt-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white">
                <Calendar className="h-4 w-4" />
              </span>
              <div>
                <p className="font-extrabold text-[#111111] uppercase">
                  {lessonsStartLabel} — старт уроков и месяца
                </p>
                <p className="mt-0.5 leading-relaxed text-[#6F686C]">
                  Откроется доступ к урокам, и только с {lessonsStartLabel} начнётся твой оплаченный
                  месяц (дни до старта не сгорают).
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom actions */}
        <div className="relative z-10 space-y-2.5 pt-2">
          {canBypassPreview && onBypassPreview && (
            <button
              type="button"
              onClick={onBypassPreview}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-5 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78]"
            >
              <span>Открыть предпросмотр клуба</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {onRefreshSubscription && (
            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#EAE3E6] bg-white px-5 text-xs font-bold text-[#111111] uppercase transition-colors hover:border-[#111111]/30 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#E91E78] ${refreshing ? 'animate-spin' : ''}`} />
              <span>Обновить статус</span>
            </button>
          )}

          {onBackToPaywallTest && (
            <button
              type="button"
              onClick={onBackToPaywallTest}
              className="min-h-[34px] w-full text-center text-xs font-bold text-[#6F686C] underline underline-offset-4 hover:text-[#111111]"
            >
              Вернуться к экрану оплаты (тест)
            </button>
          )}

          <div className="flex items-center justify-between pt-1 text-xs">
            <a
              href={supportUrl}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#6F686C] underline underline-offset-4 hover:text-[#111111]"
            >
              Написать в поддержку
            </a>
            <button
              type="button"
              onClick={onLogout}
              className="font-semibold text-[#6F686C] underline underline-offset-4 hover:text-[#111111]"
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
 * 10-экранный онбординг HIGH HEELS CLUB с сохранением черновика (ONB-13)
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
    // Не восстанавливаем на шаг 8/9/10 до пересчёта evaluation — возвращаем максимум на 7-й (шкалы)
    return saved > 7 ? 7 : Math.max(1, saved);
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

  const [choreoVideoFile, setChoreoVideoFile] = useState<File | null>(null);
  const [choreoFileName, setChoreoFileName] = useState('');
  const [choreoDurationLabel, setChoreoDurationLabel] = useState<string | undefined>(undefined);
  const [choreoError, setChoreoError] = useState<string | null>(null);
  const [choreoPreviewUrl, setChoreoPreviewUrl] = useState<string | undefined>(undefined);
  const [choreoLink, setChoreoLink] = useState('');

  const [improvVideoFile, setImprovVideoFile] = useState<File | null>(null);
  const [improvFileName, setImprovFileName] = useState('');
  const [improvDurationLabel, setImprovDurationLabel] = useState<string | undefined>(undefined);
  const [improvError, setImprovError] = useState<string | null>(null);
  const [improvPreviewUrl, setImprovPreviewUrl] = useState<string | undefined>(undefined);
  const [improvLink, setImprovLink] = useState('');

  const [videoUploadError, setVideoUploadError] = useState<string | null>(null);
  const [uploadingIntroVideo, setUploadingIntroVideo] = useState(false);
  const [introUploadProgress, setIntroUploadProgress] = useState(0);
  const [introUploadStage, setIntroUploadStage] = useState('');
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
      advanceStep(7, 8);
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
      advanceStep(7, 8);
    } finally {
      setEvaluatingLevel(false);
    }
  };

  const handlePointAFileChange = async (
    kind: 'choreo' | 'improv',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoUploadError(null);
    const check = await validateVideoFileDuration(file, MAX_POINT_A_CLIP_SECONDS);
    if (kind === 'choreo') {
      if (!check.valid) {
        hapticNotification('warning');
        setChoreoError(check.error || 'Видео длиннее 1 минуты.');
        setChoreoVideoFile(null);
        setChoreoFileName('');
        setChoreoPreviewUrl(undefined);
        setChoreoDurationLabel(undefined);
        return;
      }
      setChoreoError(null);
      setChoreoVideoFile(file);
      setChoreoFileName(file.name);
      setChoreoDurationLabel(check.durationLabel);
      setChoreoPreviewUrl(URL.createObjectURL(file));
      return;
    }

    if (!check.valid) {
      hapticNotification('warning');
      setImprovError(check.error || 'Видео длиннее 1 минуты.');
      setImprovVideoFile(null);
      setImprovFileName('');
      setImprovPreviewUrl(undefined);
      setImprovDurationLabel(undefined);
      return;
    }
    setImprovError(null);
    setImprovVideoFile(file);
    setImprovFileName(file.name);
    setImprovDurationLabel(check.durationLabel);
    setImprovPreviewUrl(URL.createObjectURL(file));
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

  const finalizeStep8VideoSubmit = (
    choreoMeta?: {
      videoId?: string;
      embedUrl?: string;
      playUrl?: string;
      status?: string;
      posterUrl?: string;
    },
    improvMeta?: {
      videoId?: string;
      embedUrl?: string;
      playUrl?: string;
      status?: string;
      posterUrl?: string;
    }
  ) => {
    persistOnboardingNow();
    const noteText =
      videoComment.trim() ||
      'Стартовые видео Точки А для проверки маршрута куратором.';

    if (onSubmitIntroVideo) {
      if (choreoFileName || choreoLink.trim()) {
        onSubmitIntroVideo({
          title: `Точка А · Хореография${choreoFileName ? ` (${choreoFileName})` : ''}`,
          sourceType: choreoFileName ? 'file' : 'link',
          videoUrl:
            choreoMeta?.playUrl ||
            choreoMeta?.embedUrl ||
            choreoPreviewUrl ||
            choreoLink.trim() ||
            undefined,
          kinescopeVideoId: choreoMeta?.videoId,
          kinescopeEmbedUrl: choreoMeta?.embedUrl,
          kinescopePlayUrl: choreoMeta?.playUrl,
          kinescopeStatus: choreoMeta?.status,
          posterUrl: choreoMeta?.posterUrl,
          durationLabel: choreoDurationLabel || '01:00',
          comment: noteText,
        });
      }
      if (improvFileName || improvLink.trim()) {
        onSubmitIntroVideo({
          title: `Точка А · Импровизация${improvFileName ? ` (${improvFileName})` : ''}`,
          sourceType: improvFileName ? 'file' : 'link',
          videoUrl:
            improvMeta?.playUrl ||
            improvMeta?.embedUrl ||
            improvPreviewUrl ||
            improvLink.trim() ||
            undefined,
          kinescopeVideoId: improvMeta?.videoId,
          kinescopeEmbedUrl: improvMeta?.embedUrl,
          kinescopePlayUrl: improvMeta?.playUrl,
          kinescopeStatus: improvMeta?.status,
          posterUrl: improvMeta?.posterUrl,
          durationLabel: improvDurationLabel || '01:00',
          comment: noteText,
        });
      }
    }
    hapticNotification('success');
    setVideoSubmitted(true);
  };

  const handleVideoSubmitOnStep8 = async (skipCloudUpload = false) => {
    if (uploadingIntroVideo) return;
    setVideoUploadError(null);

    const filesToUpload = [
      ...(choreoVideoFile ? [{ kind: 'choreo' as const, file: choreoVideoFile, label: 'Хореография' }] : []),
      ...(improvVideoFile ? [{ kind: 'improv' as const, file: improvVideoFile, label: 'Импровизация' }] : []),
    ];

    if (filesToUpload.length > 0 && !skipCloudUpload) {
      setUploadingIntroVideo(true);
      setIntroUploadProgress(2);
      const metas: Partial<
        Record<
          'choreo' | 'improv',
          {
            videoId?: string;
            embedUrl?: string;
            playUrl?: string;
            status?: string;
            posterUrl?: string;
          }
        >
      > = {};

      for (let i = 0; i < filesToUpload.length; i += 1) {
        const item = filesToUpload[i];
        const basePct = Math.round((i / filesToUpload.length) * 100);
        const spanPct = 100 / filesToUpload.length;
        setIntroUploadStage(`Загружаем «${item.label}» в Kinescope (${i + 1}/${filesToUpload.length})...`);
        const uploadRes = await uploadVideoToKinescope({
          file: item.file,
          title: `${memberName.trim() || user.firstName} · Точка А · ${item.label} · ${item.file.name}`,
          description: videoComment.trim(),
          onProgress: (pct, stage) => {
            setIntroUploadProgress(Math.min(100, Math.round(basePct + (pct / 100) * spanPct)));
            if (stage) setIntroUploadStage(`${item.label}: ${stage}`);
          },
        });
        if (!uploadRes.ok) {
          setUploadingIntroVideo(false);
          hapticNotification('warning');
          trackMetricEvent('action_error', user.telegramId, {
            action: 'diagnostic_a_submitted',
            errorCode: 'kinescope_upload_failed',
          });
          setVideoUploadError(
            uploadRes.error || `Не удалось загрузить видео «${item.label}» в Kinescope.`
          );
          return;
        }
        metas[item.kind] = {
          videoId: uploadRes.videoId,
          embedUrl: uploadRes.embedUrl,
          playUrl: uploadRes.playUrl,
          status: uploadRes.status,
          posterUrl: uploadRes.posterUrl,
        };
      }

      setUploadingIntroVideo(false);
      finalizeStep8VideoSubmit(metas.choreo, metas.improv);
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

  // ЭКРАН 1 (1/10): «БУДЕМ РАСТИ ВМЕСТЕ?»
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

  // ЭКРАН 2 (2/10): «ДАВАЙ ЗНАКОМИТЬСЯ!» (Имя)
  if (step === 2) {
    return (
      <WelcomeNameStep
        memberName={memberName}
        canCancel={canCancel}
        onChangeName={setMemberName}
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

  // ЭКРАН 3 (3/10): «КТО ТЫ СЕЙЧАС?» (4 статуса)
  if (step === 3) {
    return (
      <DanceStatusStep
        danceStatus={danceStatus}
        canCancel={canCancel}
        onSelectStatus={setDanceStatus}
        onBack={() => {
          hapticImpact('light');
          setStep(2);
        }}
        onCancel={onCancel}
        onNext={() => {
          hapticImpact('medium');
          advanceStep(3, 4);
        }}
      />
    );
  }

  // ЭКРАН 4 (4/10): «КЕМ ТЫ ХОЧЕШЬ СТАТЬ В ТАНЦАХ?» (5 направлений, до 2)
  if (step === 4) {
    return (
      <DirectionLiquidStep
        selectedDirections={selectedDirections}
        stepIndexLabel="4/10"
        canCancel={canCancel}
        onToggleDirection={handleToggleDirection}
        onMakePrimary={handleMakePrimaryDirection}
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

  // ЭКРАН 5 (5/10): «К ЧЕМУ БУДЕМ ИДТИ?» (9 целей, до 3 + основная)
  if (step === 5) {
    return (
      <GoalsOrganicStep
        selectedGoalIds={selectedGoalIds}
        primaryGoalId={primaryGoalId}
        selectedDirections={selectedDirections}
        directionTitle={directionTitle}
        stepIndexLabel="5/10"
        canCancel={canCancel}
        onToggleGoal={handleToggleGoal}
        onMakePrimaryGoal={handleMakePrimaryGoal}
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

  // ЭКРАН 6 (6/10): «ЧТО ХОЧЕТСЯ ПРОКАЧАТЬ В СВОЁМ ТАНЦЕ?» (11 пожеланий, до 3)
  if (step === 6) {
    return (
      <QualitiesFeelingsStep
        selectedWishes={selectedWishes}
        stepIndexLabel="6/10"
        canCancel={canCancel}
        onToggleWish={handleToggleWish}
        onBack={() => {
          hapticImpact('light');
          setStep(5);
        }}
        onNext={() => {
          hapticImpact('medium');
          advanceStep(6, 7);
        }}
        onCancel={onCancel}
      />
    );
  }

  // ЭКРАН 7 (7/10): «А ТЕПЕРЬ ОПРЕДЕЛИМ ТВОЮ ТЕКУЩУЮ ТОЧКУ» (6 шкал 0–10)
  if (step === 7) {
    return (
      <SkillsOrganicStep
        draftScores={draftScores}
        initialScoresOverride={initialScoresOverride}
        ratedCount={ratedCount}
        allSixRated={allSixRated}
        evaluatingLevel={evaluatingLevel}
        evalError={evalError}
        stepIndexLabel="7/10"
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
          setStep(6);
        }}
        onCancel={onCancel}
      />
    );
  }

  // ЭКРАН 8 (8/10): «КАК ТЕБЕ КОМФОРТНЕЕ ДВИГАТЬСЯ К СВОЕЙ ЦЕЛИ?» (ONB-16)
  if (step === 8) {
    return (
      <SupportPreferenceStep
        value={supportPreference}
        stepIndexLabel="8/10"
        canCancel={canCancel}
        onChange={(pref) => {
          hapticSelection();
          setSupportPreference(pref);
        }}
        onBack={() => {
          hapticImpact('light');
          setStep(7);
        }}
        onNext={() => {
          if (!supportPreference) return;
          hapticImpact('medium');
          advanceStep(8, 9);
        }}
        onCancel={onCancel}
      />
    );
  }

  // ЭКРАН 9 (9/10): «ТВОЙ МАРШРУТ ГОТОВ!» (Единый экран результата до отправки видео)
  if (step === 9) {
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
        stepIndexLabel="9/10"
        canCancel={canCancel}
        onFixPointA={() => {
          hapticImpact('medium');
          persistOnboardingNow();
          advanceStep(9, 10);
        }}
        onDeferToClub={() => {
          hapticNotification('success');
          persistOnboardingNow();
          trackMetricEvent('onboarding_step_completed', user.telegramId, { step: 9 });
          exitWizardToClub();
        }}
        onBack={() => {
          hapticImpact('light');
          setStep(8);
        }}
        onCancel={onCancel}
      />
    );
  }

  // ЭКРАН 10 (10/10): «ДАВАЙ ЗАФИКСИРУЕМ ТВОЮ ТОЧКУ А» (2 видео до 1 мин каждое)
  return (
    <DiagnosticVideoOrganicStep
      curatorName={user.curatorName}
      choreoClip={{
        fileName: choreoFileName,
        durationLabel: choreoDurationLabel,
        error: choreoError,
        previewUrl: choreoPreviewUrl,
        link: choreoLink,
      }}
      improvClip={{
        fileName: improvFileName,
        durationLabel: improvDurationLabel,
        error: improvError,
        previewUrl: improvPreviewUrl,
        link: improvLink,
      }}
      videoUploadError={videoUploadError}
      uploading={uploadingIntroVideo}
      uploadProgress={introUploadProgress}
      uploadStage={introUploadStage}
      videoComment={videoComment}
      submitted={videoSubmitted}
      stepIndexLabel="10/10"
      canCancel={canCancel}
      onChoreoFileChange={(e) => void handlePointAFileChange('choreo', e)}
      onImprovFileChange={(e) => void handlePointAFileChange('improv', e)}
      onChangeChoreoLink={(val) => {
        setChoreoLink(val);
        setChoreoError(null);
      }}
      onChangeImprovLink={(val) => {
        setImprovLink(val);
        setImprovError(null);
      }}
      onChangeVideoComment={setVideoComment}
      onSubmitVideo={() => void handleVideoSubmitOnStep8(false)}
      onFallbackLocalSubmit={() => void handleVideoSubmitOnStep8(true)}
      onFinishToRoute={() => {
        hapticImpact('medium');
        trackMetricEvent('onboarding_step_completed', user.telegramId, { step: 10 });
        exitWizardToClub();
      }}
      onSkipToRoute={() => {
        persistOnboardingNow();
        exitWizardToClub();
      }}
      onBack={() => {
        hapticImpact('light');
        setStep(9);
      }}
      onCancel={onCancel}
    />
  );
};

interface PointAUploadModalProps {
  user: TelegramUserProfile;
  onSubmitVideo: (video: DiagnosticVideoPayload) => void;
  onClose: () => void;
}

/**
 * Отдельный экран загрузки Точки А (переиспользует 10-й экран онбординга один в один).
 */
export const PointAUploadModal: React.FC<PointAUploadModalProps> = ({
  user,
  onSubmitVideo,
  onClose,
}) => {
  const [choreoVideoFile, setChoreoVideoFile] = useState<File | null>(null);
  const [choreoFileName, setChoreoFileName] = useState('');
  const [choreoDurationLabel, setChoreoDurationLabel] = useState<string | undefined>(undefined);
  const [choreoError, setChoreoError] = useState<string | null>(null);
  const [choreoPreviewUrl, setChoreoPreviewUrl] = useState<string | undefined>(undefined);
  const [choreoLink, setChoreoLink] = useState('');

  const [improvVideoFile, setImprovVideoFile] = useState<File | null>(null);
  const [improvFileName, setImprovFileName] = useState('');
  const [improvDurationLabel, setImprovDurationLabel] = useState<string | undefined>(undefined);
  const [improvError, setImprovError] = useState<string | null>(null);
  const [improvPreviewUrl, setImprovPreviewUrl] = useState<string | undefined>(undefined);
  const [improvLink, setImprovLink] = useState('');

  const [videoUploadError, setVideoUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState('');
  const [videoComment, setVideoComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleFileChange = async (
    kind: 'choreo' | 'improv',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoUploadError(null);
    const check = await validateVideoFileDuration(file, MAX_POINT_A_CLIP_SECONDS);
    if (kind === 'choreo') {
      if (!check.valid) {
        hapticNotification('warning');
        setChoreoError(check.error || 'Видео длиннее 1 минуты.');
        setChoreoVideoFile(null);
        setChoreoFileName('');
        setChoreoPreviewUrl(undefined);
        setChoreoDurationLabel(undefined);
        return;
      }
      setChoreoError(null);
      setChoreoVideoFile(file);
      setChoreoFileName(file.name);
      setChoreoDurationLabel(check.durationLabel);
      setChoreoPreviewUrl(URL.createObjectURL(file));
      return;
    }
    if (!check.valid) {
      hapticNotification('warning');
      setImprovError(check.error || 'Видео длиннее 1 минуты.');
      setImprovVideoFile(null);
      setImprovFileName('');
      setImprovPreviewUrl(undefined);
      setImprovDurationLabel(undefined);
      return;
    }
    setImprovError(null);
    setImprovVideoFile(file);
    setImprovFileName(file.name);
    setImprovDurationLabel(check.durationLabel);
    setImprovPreviewUrl(URL.createObjectURL(file));
  };

  const finalize = (
    choreoMeta?: {
      videoId?: string;
      embedUrl?: string;
      playUrl?: string;
      status?: string;
      posterUrl?: string;
    },
    improvMeta?: {
      videoId?: string;
      embedUrl?: string;
      playUrl?: string;
      status?: string;
      posterUrl?: string;
    }
  ) => {
    const noteText =
      videoComment.trim() || 'Стартовые видео Точки А для проверки маршрута куратором.';
    if (choreoFileName || choreoLink.trim()) {
      onSubmitVideo({
        title: `Точка А · Хореография${choreoFileName ? ` (${choreoFileName})` : ''}`,
        sourceType: choreoFileName ? 'file' : 'link',
        videoUrl:
          choreoMeta?.playUrl ||
          choreoMeta?.embedUrl ||
          choreoPreviewUrl ||
          choreoLink.trim() ||
          undefined,
        kinescopeVideoId: choreoMeta?.videoId,
        kinescopeEmbedUrl: choreoMeta?.embedUrl,
        kinescopePlayUrl: choreoMeta?.playUrl,
        kinescopeStatus: choreoMeta?.status,
        posterUrl: choreoMeta?.posterUrl,
        durationLabel: choreoDurationLabel || '01:00',
        comment: noteText,
      });
    }
    if (improvFileName || improvLink.trim()) {
      onSubmitVideo({
        title: `Точка А · Импровизация${improvFileName ? ` (${improvFileName})` : ''}`,
        sourceType: improvFileName ? 'file' : 'link',
        videoUrl:
          improvMeta?.playUrl ||
          improvMeta?.embedUrl ||
          improvPreviewUrl ||
          improvLink.trim() ||
          undefined,
        kinescopeVideoId: improvMeta?.videoId,
        kinescopeEmbedUrl: improvMeta?.embedUrl,
        kinescopePlayUrl: improvMeta?.playUrl,
        kinescopeStatus: improvMeta?.status,
        posterUrl: improvMeta?.posterUrl,
        durationLabel: improvDurationLabel || '01:00',
        comment: noteText,
      });
    }
    setSubmitted(true);
    hapticNotification('success');
  };

  const handleSubmit = async (skipCloud = false) => {
    const hasChoreo = Boolean(choreoFileName || choreoLink.trim());
    const hasImprov = Boolean(improvFileName || improvLink.trim());
    if (!hasChoreo || !hasImprov) {
      setVideoUploadError('Добавь оба видео (хореографию и импровизацию) или ссылки на них.');
      return;
    }
    if (uploading) return;
    setVideoUploadError(null);

    const filesToUpload = [
      ...(choreoVideoFile ? [{ kind: 'choreo' as const, file: choreoVideoFile, label: 'Хореография' }] : []),
      ...(improvVideoFile ? [{ kind: 'improv' as const, file: improvVideoFile, label: 'Импровизация' }] : []),
    ];

    if (!skipCloud && filesToUpload.length > 0) {
      setUploading(true);
      setUploadProgress(2);
      const metas: Partial<
        Record<
          'choreo' | 'improv',
          { videoId?: string; embedUrl?: string; playUrl?: string; status?: string; posterUrl?: string }
        >
      > = {};
      for (let i = 0; i < filesToUpload.length; i += 1) {
        const item = filesToUpload[i];
        const basePct = Math.round((i / filesToUpload.length) * 100);
        const spanPct = 100 / filesToUpload.length;
        setUploadStage(`Загружаем «${item.label}» (${i + 1}/${filesToUpload.length})...`);
        const res = await uploadVideoToKinescope({
          file: item.file,
          title: `${user.firstName} · Точка А · ${item.label} · ${item.file.name}`,
          description: videoComment.trim(),
          onProgress: (pct, stage) => {
            setUploadProgress(Math.min(100, Math.round(basePct + (pct / 100) * spanPct)));
            if (stage) setUploadStage(`${item.label}: ${stage}`);
          },
        });
        if (!res.ok) {
          setUploading(false);
          setVideoUploadError(res.error || `Не удалось загрузить видео «${item.label}».`);
          return;
        }
        metas[item.kind] = {
          videoId: res.videoId,
          embedUrl: res.embedUrl,
          playUrl: res.playUrl,
          status: res.status,
          posterUrl: res.posterUrl,
        };
      }
      setUploading(false);
      finalize(metas.choreo, metas.improv);
      return;
    }

    finalize();
  };

  return (
    <DiagnosticVideoOrganicStep
      curatorName={user.curatorName}
      choreoClip={{
        fileName: choreoFileName,
        durationLabel: choreoDurationLabel,
        error: choreoError,
        previewUrl: choreoPreviewUrl,
        link: choreoLink,
      }}
      improvClip={{
        fileName: improvFileName,
        durationLabel: improvDurationLabel,
        error: improvError,
        previewUrl: improvPreviewUrl,
        link: improvLink,
      }}
      videoUploadError={videoUploadError}
      uploading={uploading}
      uploadProgress={uploadProgress}
      uploadStage={uploadStage}
      videoComment={videoComment}
      submitted={submitted}
      stepIndexLabel="ТОЧКА А"
      canCancel={true}
      onChoreoFileChange={(e) => void handleFileChange('choreo', e)}
      onImprovFileChange={(e) => void handleFileChange('improv', e)}
      onChangeChoreoLink={(val) => {
        setChoreoLink(val);
        setChoreoError(null);
      }}
      onChangeImprovLink={(val) => {
        setImprovLink(val);
        setImprovError(null);
      }}
      onChangeVideoComment={setVideoComment}
      onSubmitVideo={() => void handleSubmit(false)}
      onFallbackLocalSubmit={() => void handleSubmit(true)}
      onFinishToRoute={onClose}
      onSkipToRoute={onClose}
      onBack={onClose}
      onCancel={onClose}
    />
  );
};
