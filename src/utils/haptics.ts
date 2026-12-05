type ImpactStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';
type NotificationType = 'error' | 'success' | 'warning';

function getHaptics() {
  if (typeof window === 'undefined') return undefined;
  return window.Telegram?.WebApp?.HapticFeedback;
}

/** Лёгкий тактильный щелчок при выборе опции или делении слайдера */
export function hapticSelection(): void {
  try {
    getHaptics()?.selectionChanged?.();
  } catch {
    // Безопасно игнорируем вне Telegram WebApp
  }
}

/** Мягкий удар при нажатии кнопок переходов и навигации */
export function hapticImpact(style: ImpactStyle = 'light'): void {
  try {
    getHaptics()?.impactOccurred?.(style);
  } catch {
    // Безопасно игнорируем вне Telegram WebApp
  }
}

/** Тактильный сигнал результата действия (успех, предупреждение, ошибка) */
export function hapticNotification(type: NotificationType): void {
  try {
    getHaptics()?.notificationOccurred?.(type);
  } catch {
    // Безопасно игнорируем вне Telegram WebApp
  }
}

const ONBOARDING_PULSE_PROFILE: { intervalMs: number; style: ImpactStyle }[] = [
  { intervalMs: 900, style: 'soft' },   // Шаг 0: мягкий стартовый пульс
  { intervalMs: 740, style: 'soft' },   // Шаг 1
  { intervalMs: 580, style: 'light' },  // Шаг 2
  { intervalMs: 440, style: 'light' },  // Шаг 3
  { intervalMs: 320, style: 'medium' }, // Шаг 4
  { intervalMs: 230, style: 'medium' }, // Шаг 5
  { intervalMs: 165, style: 'heavy' },  // Шаг 6
  { intervalMs: 120, style: 'rigid' },  // Шаг 7: предкульминационный пик
];

/**
 * Экспериментальный нарастающий пульс вибрации по мере прохождения шагов 0 → 7.
 * Автоматически ставится на паузу при сворачивании окна. Возвращает функцию остановки.
 */
export function startOnboardingPulse(step: number): () => void {
  if (typeof window === 'undefined') return () => {};
  const clamped = Math.max(0, Math.min(ONBOARDING_PULSE_PROFILE.length - 1, step));
  const { intervalMs, style } = ONBOARDING_PULSE_PROFILE[clamped];

  const trigger = () => {
    if (typeof document !== 'undefined' && document.hidden) return;
    hapticImpact(style);
  };

  trigger();
  const id = window.setInterval(trigger, intervalMs);
  return () => {
    window.clearInterval(id);
  };
}

let activeExplosionTimers: number[] = [];

/**
 * Экспериментальный финальный «взрыв» и затухание после завершения онбординга (~1.1 сек).
 */
export function playOnboardingExplosionHaptic(): void {
  if (typeof window === 'undefined') return;
  activeExplosionTimers.forEach((id) => window.clearTimeout(id));
  activeExplosionTimers = [];

  const sequence: { delayMs: number; fn: () => void }[] = [
    // Пик («взрыв»)
    { delayMs: 0, fn: () => hapticImpact('rigid') },
    { delayMs: 65, fn: () => hapticImpact('heavy') },
    { delayMs: 130, fn: () => hapticImpact('rigid') },
    { delayMs: 195, fn: () => hapticImpact('heavy') },
    { delayMs: 260, fn: () => hapticNotification('success') },
    // Затухающие волны
    { delayMs: 360, fn: () => hapticImpact('heavy') },
    { delayMs: 480, fn: () => hapticImpact('medium') },
    { delayMs: 630, fn: () => hapticImpact('medium') },
    { delayMs: 810, fn: () => hapticImpact('light') },
    { delayMs: 1020, fn: () => hapticImpact('soft') },
  ];

  activeExplosionTimers = sequence.map(({ delayMs, fn }) =>
    window.setTimeout(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fn();
    }, delayMs)
  );
}
