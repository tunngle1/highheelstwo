import React, { useEffect, useState } from 'react';

interface UserAvatarProps {
  photoUrl?: string;
  firstName: string;
  fallbackMode?: 'initial' | 'image';
  className?: string;
}

/**
 * Аватар участницы: берет реальное фото из Telegram WebApp (photo_url),
 * а при отсутствии или ошибке загрузки мягко переключается на инициал или обложку.
 */
export const UserAvatar: React.FC<UserAvatarProps> = ({
  photoUrl,
  firstName,
  fallbackMode = 'initial',
  className = 'h-9 w-9',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photoUrl]);

  const initial = (firstName || 'К').trim().slice(0, 1).toUpperCase();

  if (photoUrl && !failed) {
    return (
      <span className={`inline-flex shrink-0 overflow-hidden rounded-full bg-[#E91E78] ${className}`}>
        <img
          src={photoUrl}
          alt={firstName}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  if (fallbackMode === 'image') {
    return (
      <span className={`inline-flex shrink-0 overflow-hidden rounded-full bg-[#111111] ${className}`}>
        <img
          src="/assets/club/avatar.jpg"
          alt={firstName}
          className="h-full w-full object-cover grayscale contrast-115"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#E91E78] text-xs font-extrabold text-white ${className}`}
    >
      {initial}
    </span>
  );
};
