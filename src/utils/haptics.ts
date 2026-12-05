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
