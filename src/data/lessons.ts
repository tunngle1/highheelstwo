import type {
  ChoreoRoutineItem,
  DanceStatus,
  DirectionId,
  DirectionOption,
  GoalOption,
  LegacyDanceStatus,
  LegacyDirectionId,
  Lesson,
  SkillId,
  SkillMeta,
  WishOption,
} from '../types/club.ts';

export const DANCE_STATUS_OPTIONS: {
  id: DanceStatus;
  label: string;
  subtitle: string;
}[] = [
  {
    id: 'beginner_dancer',
    label: 'Начинающий танцор',
    subtitle: 'Только начинаю путь в High Heels и осваиваю базу на каблуках',
  },
  {
    id: 'continuing_dancer',
    label: 'Продолжающий танцор',
    subtitle: 'Уже танцую, хочу чистоту, стиль и системный рост',
  },
  {
    id: 'beginner_teacher',
    label: 'Начинающий педагог',
    subtitle: 'Начинаю вести классы или готовлюсь к преподаванию',
  },
  {
    id: 'active_teacher',
    label: 'Действующий педагог',
    subtitle: 'Регулярно веду группы и усиливаю собственный танец',
  },
];

export function normalizeDanceStatus(raw?: string | null): DanceStatus | null {
  if (!raw) return null;
  const legacyMap: Record<LegacyDanceStatus, DanceStatus> = {
    beginner: 'beginner_dancer',
    continuing: 'continuing_dancer',
    teacher: 'active_teacher',
  };
  if (raw in legacyMap) return legacyMap[raw as LegacyDanceStatus];
  const valid: DanceStatus[] = [
    'beginner_dancer',
    'continuing_dancer',
    'beginner_teacher',
    'active_teacher',
  ];
  return valid.includes(raw as DanceStatus) ? (raw as DanceStatus) : null;
}

export const CLUB_WISHES: WishOption[] = [
  { id: 'more_plasticity', label: 'Стать пластичнее', skillIds: ['plasticity', 'improvisation'] },
  {
    id: 'body_isolation',
    label: 'Прокачать изоляцию в теле',
    skillIds: ['technique', 'plasticity', 'improvisation'],
  },
  { id: 'more_musical', label: 'Стать музыкальнее', skillIds: ['musicality', 'improvisation'] },
  {
    id: 'free_improv',
    label: 'Свободнее импровизировать',
    skillIds: ['musicality', 'expression', 'improvisation'],
  },
  {
    id: 'own_style',
    label: 'Найти свой узнаваемый стиль',
    skillIds: ['musicality', 'improvisation'],
  },
  {
    id: 'clean_choreo',
    label: 'Качественнее исполнять чужое хорео',
    skillIds: ['technique', 'strength'],
  },
  {
    id: 'memorize_choreo',
    label: 'Быстрее запоминать хорео',
    skillIds: ['musicality'],
  },
  { id: 'stage_presence', label: 'Прокачать подачу', skillIds: ['expression'] },
  {
    id: 'clean_lines',
    label: 'Прокачать линии и чистоту движений',
    skillIds: ['technique', 'plasticity', 'strength', 'expression'],
  },
  {
    id: 'new_forms',
    label: 'Найти новые формы в танце',
    skillIds: ['plasticity', 'improvisation'],
  },
  {
    id: 'stamina',
    label: 'Прокачать физуху и выносливость',
    skillIds: ['technique', 'plasticity', 'strength'],
  },
];

export const DANCE_QUALITIES_OPTIONS: string[] = CLUB_WISHES.map((w) => w.label);

export const DANCE_FEELINGS_OPTIONS: string[] = [];

export const SKILLS: SkillMeta[] = [
  {
    id: 'technique',
    name: 'Техника',
    shortName: 'Техника',
    description: 'Постановка стопы, баланс на каблуках, чистые линии ног и контроль оси.',
    accentHex: '#E91E78',
  },
  {
    id: 'musicality',
    name: 'Музыкальность',
    shortName: 'Музыка',
    description: 'Работа с битом, синкопами, текстурами трека, паузами и вокальными акцентами.',
    accentHex: '#111111',
  },
  {
    id: 'plasticity',
    name: 'Пластика и гибкость',
    shortName: 'Пластика',
    description: 'Изоляции корпуса, волны, амплитуда движений, мягкость кистей и партер.',
    accentHex: '#E91E78',
  },
  {
    id: 'strength',
    name: 'Физуха',
    shortName: 'Физуха',
    description: 'Выносливость, сильный кор, стабильный голеностоп и контроль веса на шпильке.',
    accentHex: '#111111',
  },
  {
    id: 'expression',
    name: 'Подача и эмоции',
    shortName: 'Подача',
    description: 'Взгляд в камеру, уверенность, смена настроения и сценическая харизма.',
    accentHex: '#E91E78',
  },
  {
    id: 'improvisation',
    name: 'Импровизация',
    shortName: 'Фристайл',
    description: 'Свободное движение под незнакомый трек без зажимов и страха ошибки.',
    accentHex: '#111111',
  },
];

export const SKILL_MAP: Record<SkillId, SkillMeta> = SKILLS.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {} as Record<SkillId, SkillMeta>);

export function normalizeDirectionId(raw?: string | null): DirectionId {
  const map: Record<LegacyDirectionId, DirectionId> = {
    organizer: 'artist',
    stage_choreo: 'artist',
    freestyle_freedom: 'freestyler',
    sensual_flow: 'soul_dance',
    heels_base: 'soul_dance',
  };
  if (!raw) return 'artist';
  if (raw in map) return map[raw as LegacyDirectionId];
  const valid: DirectionId[] = [
    'teacher',
    'freestyler',
    'soul_dance',
    'choreographer',
    'artist',
  ];
  return valid.includes(raw as DirectionId) ? (raw as DirectionId) : 'artist';
}

export const DIRECTIONS: DirectionOption[] = [
  {
    id: 'teacher',
    title: 'Педагог',
    subtitle:
      'Собирать полные залы, вдохновлять своим танцем, делиться знаниями и видеть крутые результаты своих учеников.',
    image: '/assets/onboarding/dir_strength.jpg',
    primarySkills: ['technique', 'musicality', 'plasticity'],
    targetProfile: {
      technique: 9,
      musicality: 8,
      plasticity: 8,
      strength: 8,
      expression: 8,
      improvisation: 7,
    },
  },
  {
    id: 'freestyler',
    title: 'Фристайлер',
    subtitle:
      'Свободно танцевать под любую музыку, удивлять своей лексикой, выходить в баттлы и заявлять о себе.',
    image: '/assets/onboarding/dir_expression.jpg',
    primarySkills: ['improvisation', 'musicality', 'expression'],
    targetProfile: {
      improvisation: 9,
      musicality: 9,
      expression: 8,
      plasticity: 8,
      technique: 7,
      strength: 7,
    },
  },
  {
    id: 'soul_dance',
    title: 'Танцую для себя',
    subtitle:
      'Кайфовать от своего танца, чувствовать своё тело, видеть собственный рост и не терять связь с творчеством.',
    image: '/assets/onboarding/dir_plasticity.jpg',
    primarySkills: ['plasticity', 'expression', 'technique'],
    targetProfile: {
      plasticity: 9,
      expression: 9,
      technique: 8,
      musicality: 8,
      strength: 7,
      improvisation: 7,
    },
  },
  {
    id: 'choreographer',
    title: 'Хореограф',
    subtitle:
      'Создавать мощные работы, транслировать своё видение танца, развивать авторский почерк и вдохновлять своим творчеством.',
    image: '/assets/club/card_classes.jpg',
    primarySkills: ['musicality', 'technique', 'expression'],
    targetProfile: {
      technique: 9,
      musicality: 9,
      expression: 9,
      plasticity: 8,
      strength: 7,
      improvisation: 8,
    },
  },
  {
    id: 'artist',
    title: 'Артист',
    subtitle:
      'Танцевать на больших сценах, сниматься в клипах, проходить кастинги и работать в крутых коммерческих проектах.',
    image: '/assets/onboarding/dir_technique.jpg',
    primarySkills: ['technique', 'expression', 'musicality'],
    targetProfile: {
      technique: 9,
      musicality: 9,
      expression: 9,
      plasticity: 8,
      strength: 8,
      improvisation: 6,
    },
  },
];

export const DIRECTION_PORTRAITS: Record<
  DirectionId,
  { title: string; subtitle: string; paragraphs: [string, string] }
> = {
  teacher: {
    title: 'ПЕДАГОГ',
    subtitle: 'вдохновлять и растить других',
    paragraphs: [
      'тебе хочется не просто прокачивать свой танец, но и делиться знаниями, собирать полные залы и видеть крутые результаты своих учеников.',
      'давай расширять твою танцевальную базу и осваивать новые инструменты, которыми ты сможешь делиться с другими.',
    ],
  },
  freestyler: {
    title: 'ФРИСТАЙЛЕР',
    subtitle: 'свобода быть собой в танце',
    paragraphs: [
      'тебе хочется свободно танцевать под любую музыку, удивлять своей лексикой и смело проявляться.',
      'давай экспериментировать, искать новые формы и делать твой танец таким, чтобы в нём было всё больше тебя.',
    ],
  },
  soul_dance: {
    title: 'ТАНЦУЮ ДЛЯ СЕБЯ',
    subtitle: 'кайфовать и расти в своём ритме',
    paragraphs: [
      'тебе хочется кайфовать от своего танца, чувствовать своё тело и видеть собственный рост.',
      'давай пробовать новое, раскрывать возможности своего тела и не терять связь с творчеством.',
    ],
  },
  choreographer: {
    title: 'ХОРЕОГРАФ',
    subtitle: 'творить и транслировать своё видение',
    paragraphs: [
      'тебе хочется создавать мощные работы, развивать авторский почерк и вдохновлять своим творчеством.',
      'давай расширять твою лексику, искать новые формы и инструменты, через которые ты сможешь транслировать своё видение танца.',
    ],
  },
  artist: {
    title: 'АРТИСТ',
    subtitle: 'проявляться и покорять сцены',
    paragraphs: [
      'тебе хочется танцевать на больших сценах, сниматься в клипах, проходить кастинги и работать в крутых проектах.',
      'давай прокачивать твою танцевальную базу, раскрывать индивидуальность и делать твоё исполнение ещё более сильным и цепляющим.',
    ],
  },
};

export const CLUB_GOALS: GoalOption[] = [
  {
    id: 'casting',
    label: 'Пройти кастинг в коммерческий проект',
    isRoutable: true,
    recommendedDirections: ['artist'],
    skillWeights: {
      technique: 3,
      musicality: 2,
      plasticity: 2,
      strength: 2,
      expression: 3,
      improvisation: 1,
    },
  },
  {
    id: 'choreography',
    label: 'Создать сильную постановку: соло, командный номер или видеоработу',
    isRoutable: true,
    recommendedDirections: ['choreographer', 'teacher'],
    skillWeights: {
      technique: 3,
      musicality: 3,
      plasticity: 2,
      strength: 2,
      expression: 2,
      improvisation: 3,
    },
  },
  {
    id: 'battles',
    label: 'Проявиться на баттлах: пройти в сетку, стать финалистом или выиграть',
    isRoutable: true,
    recommendedDirections: ['freestyler'],
    skillWeights: {
      technique: 2,
      musicality: 3,
      plasticity: 2,
      strength: 1,
      expression: 2,
      improvisation: 3,
    },
  },
  {
    id: 'select',
    label: 'Пройти в селект и уверенно исполнить хорео',
    isRoutable: true,
    recommendedDirections: ['artist', 'choreographer'],
    skillWeights: {
      technique: 3,
      musicality: 3,
      plasticity: 3,
      strength: 2,
      expression: 3,
      improvisation: 2,
    },
  },
  {
    id: 'new_level',
    label: 'Выйти на новый уровень в своём танце',
    isRoutable: true,
    recommendedDirections: ['soul_dance', 'teacher', 'artist', 'freestyler', 'choreographer'],
    skillWeights: {
      technique: 3,
      musicality: 3,
      plasticity: 3,
      strength: 3,
      expression: 3,
      improvisation: 3,
    },
  },
  {
    id: 'regular_training',
    label: 'Выстроить регулярные самостоятельные тренировки',
    isRoutable: false,
    recommendedDirections: ['soul_dance', 'freestyler', 'teacher'],
    skillWeights: {
      technique: 0,
      musicality: 0,
      plasticity: 0,
      strength: 0,
      expression: 0,
      improvisation: 0,
    },
  },
  {
    id: 'confidence',
    label: 'Перестать стесняться и смелее проявляться в танце',
    isRoutable: true,
    recommendedDirections: ['soul_dance', 'artist', 'freestyler'],
    skillWeights: {
      technique: 3,
      musicality: 2,
      plasticity: 3,
      strength: 2,
      expression: 3,
      improvisation: 3,
    },
  },
  {
    id: 'teacher_methodology',
    label: 'Усилить свою методическую базу как педагога',
    isRoutable: false,
    recommendedDirections: ['teacher', 'choreographer'],
    skillWeights: {
      technique: 0,
      musicality: 0,
      plasticity: 0,
      strength: 0,
      expression: 0,
      improvisation: 0,
    },
  },
  {
    id: 'teacher_tools',
    label: 'Освоить новые танцевальные инструменты для работы с учениками',
    isRoutable: true,
    recommendedDirections: ['teacher', 'choreographer'],
    skillWeights: {
      technique: 3,
      musicality: 3,
      plasticity: 3,
      strength: 3,
      expression: 3,
      improvisation: 3,
    },
  },
];

export const DIRECTION_GOALS: Record<DirectionId, string[]> = {
  teacher: CLUB_GOALS.filter((g) => g.recommendedDirections.includes('teacher')).map((g) => g.label),
  freestyler: CLUB_GOALS.filter((g) => g.recommendedDirections.includes('freestyler')).map((g) => g.label),
  soul_dance: CLUB_GOALS.filter((g) => g.recommendedDirections.includes('soul_dance')).map((g) => g.label),
  choreographer: CLUB_GOALS.filter((g) => g.recommendedDirections.includes('choreographer')).map((g) => g.label),
  artist: CLUB_GOALS.filter((g) => g.recommendedDirections.includes('artist')).map((g) => g.label),
};

export const DIRECTION_12W_GOALS: Record<DirectionId, { title: string; criterion: string }[]> = {
  artist: [
    {
      title: 'Пройти кастинг в коммерческий проект',
      criterion: 'Готовое видео до 60 сек: чистое исполнение, попадание в музыку и работа на камеру.',
    },
  ],
  freestyler: [
    {
      title: 'Проявиться на баттлах: пройти в сетку, стать финалистом или выиграть',
      criterion: 'Минута уверенной импровизации без остановок и повторений.',
    },
  ],
  teacher: [
    {
      title: 'Выйти на новый уровень в своём танце',
      criterion: 'Чистая демонстрация базовых и усложнённых элементов в видео.',
    },
  ],
  choreographer: [
    {
      title: 'Создать сильную постановку: соло, командный номер или видеоработу',
      criterion: 'Постановка записана целиком, видна логика развития и смена динамики.',
    },
  ],
  soul_dance: [
    {
      title: 'Перестать стесняться и смелее проявляться в танце',
      criterion: 'Записанное видео с уверенной подачей и удовольствием от движения.',
    },
  ],
};

export const DISCIPLINE_DIAGNOSTIC_TASKS: {
  skillId: SkillId;
  title: string;
  duration: string;
  prompt: string;
}[] = [];

export const CHOREO_AND_ROUTINES: ChoreoRoutineItem[] = [];

export function getLessonCoverImage(lesson: Lesson): string {
  const bySkill: Record<SkillId, string[]> = {
    technique: [
      '/assets/onboarding/dir_technique.jpg',
      '/assets/onboarding/pink_heels_stage.jpg',
      '/assets/club/card_classes.jpg',
    ],
    musicality: [
      '/assets/club/card_explore.jpg',
      '/assets/onboarding/legs_bw.jpg',
      '/assets/club/hero_dancer.jpg',
    ],
    plasticity: [
      '/assets/onboarding/dir_plasticity.jpg',
      '/assets/onboarding/dancer_back_bw.jpg',
      '/assets/club/card_community.jpg',
    ],
    strength: [
      '/assets/onboarding/dir_strength.jpg',
      '/assets/onboarding/gloss_heel_dark.jpg',
      '/assets/club/upnext_heels.jpg',
    ],
    expression: [
      '/assets/onboarding/dir_expression.jpg',
      '/assets/onboarding/welcome_sunglasses.jpg',
      '/assets/onboarding/ready_dancer_bw.jpg',
    ],
    improvisation: [
      '/assets/onboarding/polaroid_dancer.jpg',
      '/assets/onboarding/disco_ball.jpg',
      '/assets/club/banner_star.jpg',
    ],
  };
  const arr = bySkill[lesson.skillId];
  return arr[(lesson.level - 1) % arr.length];
}

export function getGoalsForDirections(directionIds: DirectionId[]): string[] {
  const validIds = directionIds.filter((id) => Boolean(DIRECTION_GOALS[id]));
  if (validIds.length === 0) return CLUB_GOALS.map((g) => g.label);

  const prioritized = CLUB_GOALS.filter((g) =>
    validIds.some((dir) => g.recommendedDirections.includes(dir))
  ).map((g) => g.label);
  const rest = CLUB_GOALS.filter((g) => !prioritized.includes(g.label)).map((g) => g.label);
  return [...prioritized, ...rest];
}

export const ONBOARDING_GOALS: string[] = CLUB_GOALS.map((g) => g.label);

export const GOAL_12_WEEKS_TEMPLATES: string[] = CLUB_GOALS.filter((g) => g.isRoutable).map(
  (g) => g.label
);

export const KRISTINA_LESSONS: Lesson[] = [];

export const LESSON_MAP: Record<string, Lesson> = KRISTINA_LESSONS.reduce((acc, lesson) => {
  acc[lesson.id] = lesson;
  return acc;
}, {} as Record<string, Lesson>);
