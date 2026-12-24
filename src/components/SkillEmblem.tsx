import React from 'react';
import { SkillId } from '../types/club';

const SKILL_ICON_SRC: Record<SkillId, string> = {
  technique: '/assets/skills/technique.png',
  musicality: '/assets/skills/musicality.png',
  plasticity: '/assets/skills/plasticity.png',
  strength: '/assets/skills/strength.png',
  expression: '/assets/skills/expression.png?v=2',
  improvisation: '/assets/skills/improvisation.png?v=2',
};

interface SkillEmblemProps {
  skillId: SkillId;
  className?: string;
}

/**
 * 3D-иконки 6 танцевальных навыков в едином стиле жидкого хрома
 * с пыльно-розовыми металлическими бликами.
 */
export const SkillEmblem: React.FC<SkillEmblemProps> = ({
  skillId,
  className = 'h-11 w-11',
}) => (
  <img
    src={SKILL_ICON_SRC[skillId]}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`object-contain select-none ${className}`}
  />
);
