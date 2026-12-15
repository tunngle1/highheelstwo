import React from 'react';
import { SkillId } from '../types/club';

interface SkillEmblemProps {
  skillId: SkillId;
  className?: string;
}

/**
 * Кастомные минималистичные эмблемы 6 танцевальных навыков (без буквальных иконок библиотек).
 * Выполнены в единой editorial-пластике шпильки, ритма, линии тела, корпуса и сценического взгляда.
 */
export const SkillEmblem: React.FC<SkillEmblemProps> = ({
  skillId,
  className = 'h-5 w-5',
}) => {
  switch (skillId) {
    case 'technique':
      // Архитектурный силуэт каблука-шпильки и вертикальной оси баланса
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <path
            d="M7 9.5C10.5 14 13.8 18.8 17.5 22.8C19.4 24.8 22.2 25.5 25.8 25.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M8.5 12V25.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M23.5 6.5V21"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeDasharray="2.2 2.8"
            opacity="0.72"
          />
          <circle cx="23.5" cy="6.5" r="1.8" fill="currentColor" />
        </svg>
      );

    case 'musicality':
      // Синкопированный ритм-импульс + острый ромб сильной доли
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <path
            d="M6.5 20.5V12.5M11.5 24V8M16.5 19V13M21.5 23V9.5M26 17.5V14.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M16.5 4.2L18.4 6.5L16.5 8.8L14.6 6.5L16.5 4.2Z"
            fill="currentColor"
          />
        </svg>
      );

    case 'plasticity':
      // Текучая каллиграфическая S-линия корпуса и позвоночника
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <path
            d="M21.5 6C14 6.5 10.5 10.5 15.5 14.5C20.5 18.5 18.5 24 9.5 25.8"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M23.5 11.5C18.5 12 17 15 20.5 18C23 20.2 21.5 23.2 17 24.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.6"
          />
          <circle cx="22.5" cy="6" r="1.9" fill="currentColor" />
        </svg>
      );

    case 'strength':
      // Перекрещённые силовые шевроны опоры + центральный ромб кора
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <path
            d="M8 23.5L16 14.5L24 23.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M10.5 14.5L16 8L21.5 14.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16 18.2L19 21.8L16 25.4L13 21.8L16 18.2Z"
            fill="currentColor"
          />
        </svg>
      );

    case 'expression':
      // Сценический кошачий разрез взгляда в камеру + фокус-блик
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <path
            d="M4.5 16.5C8.5 10.2 13 8.8 17 9.4C21.5 10 25 13 27.5 15C24.5 19.8 20.5 22.8 15.5 22.8C10.8 22.8 7 19.8 4.5 16.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M24 12.2L28.5 10.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="15.8" cy="16" r="3" fill="currentColor" />
          <circle cx="14.6" cy="14.8" r="1" fill="#FFFFFF" />
        </svg>
      );

    case 'improvisation':
    default:
      // Свободная асимметричная спираль фристайла с акцентной искрой
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <path
            d="M16.5 15.8C18.5 14.2 21 15.6 20.2 18.2C19.2 21.5 14.5 22.5 11.8 19.6C8.5 16 10.4 9.5 16 8.5C22.4 7.3 26.8 13.5 24.8 20.2"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M8.5 24.5L10.5 22.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M24.5 6.5L25.4 8.6L27.5 9.5L25.4 10.4L24.5 12.5L23.6 10.4L21.5 9.5L23.6 8.6L24.5 6.5Z"
            fill="currentColor"
          />
        </svg>
      );
  }
};
