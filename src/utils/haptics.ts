type ImpactStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';
type NotificationType = 'error' | 'success' | 'warning';

function getHaptics() {
  if (typeof window === 'undefined') return undefined;
  return window.Telegram?.WebApp?.HapticFeedback;
}

/** Отчётливый лёгкий тактильный клик при выборе опции или делении слайдера */
export function hapticSelection(): void {
  try {
    getHaptics()?.impactOccurred?.('light');
  } catch {
    // Безопасно игнорируем вне Telegram WebApp
  }
}

/** Ощутимый тактильный клик при нажатии кнопок переходов и навигации */
export function hapticImpact(style: ImpactStyle = 'medium'): void {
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
