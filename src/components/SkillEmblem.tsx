import React from 'react';
import { SkillId } from '../types/club';

interface SkillEmblemProps {
  skillId: SkillId;
  className?: string;
}

/**
 * Чистые узнаваемые editorial-иконки для 6 танцевальных навыков:
 * шпилька (техника), ноты (музыкальность), волна ленты (пластика),
 * гантель (физуха), кошачий взгляд (подача), россыпь искр (импровизация).
 */
export const SkillEmblem: React.FC<SkillEmblemProps> = ({
  skillId,
  className = 'h-5 w-5',
}) => {
  switch (skillId) {
    case 'technique':
      // Узнаваемый силуэт туфли на шпильке
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <path
            d="M5.5 11.5L8.2 9.5C11.4 13.8 14.3 19.2 19.6 21.8C22 23 24.7 22.8 26.8 22C27.2 22.9 26.8 24 25.6 24.2H18.5C14.8 24.2 12.1 20.5 9.8 16.5L8.2 14.5V24.2"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M6.2 24.2H10.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M17.5 24.2H26"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.55"
          />
        </svg>
      );

    case 'musicality':
      // Две восьмые ноты под общим ребром
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <path
            d="M12.5 21.5V9.5L24.5 7V19"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12.5 13.2L24.5 10.7"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            opacity="0.7"
          />
          <ellipse cx="9.6" cy="22.1" rx="3.4" ry="2.7" transform="rotate(-16 9.6 22.1)" fill="currentColor" />
          <ellipse cx="21.6" cy="19.6" rx="3.4" ry="2.7" transform="rotate(-16 21.6 19.6)" fill="currentColor" />
        </svg>
      );

    case 'plasticity':
      // Две плавные пересекающиеся волны-ленты
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <path
            d="M5 18.5C8.5 10.5 13.5 10.5 16 16C18.5 21.5 23.5 21.5 27 13.5"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M7 22.8C10.5 16.2 14.5 16.5 17 20.5C19.5 24.5 23 23.8 26 18.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.58"
          />
          <circle cx="27" cy="10.2" r="1.8" fill="currentColor" />
          <circle cx="5.2" cy="14" r="1.4" fill="currentColor" opacity="0.7" />
        </svg>
      );

    case 'strength':
      // Минималистичная гантель по диагонали
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <g transform="rotate(-45 16 16)">
            <path d="M9.5 16H22.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <rect x="6.5" y="10.5" width="3.8" height="11" rx="1.6" fill="currentColor" />
            <rect x="21.7" y="10.5" width="3.8" height="11" rx="1.6" fill="currentColor" />
            <rect x="3.2" y="12.5" width="2.4" height="7" rx="1.1" fill="currentColor" opacity="0.78" />
            <rect x="26.4" y="12.5" width="2.4" height="7" rx="1.1" fill="currentColor" opacity="0.78" />
          </g>
        </svg>
      );

    case 'expression':
      // Выразительный кошачий взгляд со стрелкой
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <path
            d="M4.5 16.5C8.5 10.5 13 9 17 9.6C21.2 10.2 24.4 13 26.8 15.2C24.2 19.6 20.4 22.6 15.6 22.6C10.8 22.6 7 19.8 4.5 16.5Z"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M23.5 12.2L28 10.2"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="15.8" cy="16.1" r="3.2" fill="currentColor" />
          <circle cx="14.6" cy="14.9" r="1.1" fill="#FFFFFF" />
        </svg>
      );

    case 'improvisation':
    default:
      // Три динамичные 4-лучевые искры фристайла
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <path
            d="M14.5 5.5L16.3 12.2L23 14L16.3 15.8L14.5 22.5L12.7 15.8L6 14L12.7 12.2L14.5 5.5Z"
            fill="currentColor"
          />
          <path
            d="M23.5 18L24.5 21.5L28 22.5L24.5 23.5L23.5 27L22.5 23.5L19 22.5L22.5 21.5L23.5 18Z"
            fill="currentColor"
            opacity="0.82"
          />
          <path
            d="M24 5.5L24.7 8L27.2 8.7L24.7 9.4L24 11.9L23.3 9.4L20.8 8.7L23.3 8L24 5.5Z"
            fill="currentColor"
            opacity="0.65"
          />
        </svg>
      );
  }
};
