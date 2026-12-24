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
  { id: 'more_plasticity', label: 'Стать пластичнее', skillIds: ['plasticity'] },
  { id: 'body_isolation', label: 'Прокачать изоляцию в теле', skillIds: ['plasticity'] },
  { id: 'more_musical', label: 'Стать музыкальнее', skillIds: ['musicality'] },
  { id: 'free_improv', label: 'Свободнее импровизировать', skillIds: ['improvisation'] },
  {
    id: 'own_style',
    label: 'Найти свой узнаваемый стиль',
    skillIds: ['expression', 'improvisation'],
  },
  { id: 'clean_choreo', label: 'Качественнее исполнять чужое хорео', skillIds: ['technique'] },
  {
    id: 'memorize_choreo',
    label: 'Быстрее запоминать хорео',
    skillIds: ['technique', 'musicality'],
  },
  { id: 'stage_presence', label: 'Прокачать подачу', skillIds: ['expression'] },
  { id: 'clean_lines', label: 'Прокачать линии и чистоту движений', skillIds: ['technique'] },
  {
    id: 'new_forms',
    label: 'Найти новые формы в танце',
    skillIds: ['improvisation', 'plasticity'],
  },
  { id: 'stamina', label: 'Прокачать физуху и выносливость', skillIds: ['strength'] },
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
      plasticity: 1.5,
      strength: 1,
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
      technique: 2.5,
      musicality: 3,
      plasticity: 2,
      strength: 1,
      expression: 2.5,
      improvisation: 1.5,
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
      plasticity: 1.5,
      strength: 1.5,
      expression: 2.5,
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
      musicality: 2.5,
      plasticity: 1.5,
      strength: 1.5,
      expression: 3,
      improvisation: 1,
    },
  },
  {
    id: 'new_level',
    label: 'Выйти на новый уровень в своём танце',
    isRoutable: true,
    recommendedDirections: ['soul_dance', 'teacher', 'artist', 'freestyler', 'choreographer'],
    skillWeights: {
      technique: 2.5,
      musicality: 2,
      plasticity: 2,
      strength: 2,
      expression: 2,
      improvisation: 1.5,
    },
  },
  {
    id: 'regular_training',
    label: 'Выстроить регулярные самостоятельные тренировки',
    isRoutable: true,
    recommendedDirections: ['soul_dance', 'freestyler', 'teacher'],
    skillWeights: {
      technique: 2.5,
      musicality: 1.5,
      plasticity: 2,
      strength: 2.5,
      expression: 1.5,
      improvisation: 1,
    },
  },
  {
    id: 'confidence',
    label: 'Перестать стесняться и смелее проявляться в танце',
    isRoutable: true,
    recommendedDirections: ['soul_dance', 'artist', 'freestyler'],
    skillWeights: {
      technique: 1.5,
      musicality: 2,
      plasticity: 2,
      strength: 1,
      expression: 3,
      improvisation: 2.5,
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
}[] = [
  {
    skillId: 'technique',
    title: 'Спецзадание · Техника и ось',
    duration: '60 сек',
    prompt: '2 проходки на камеру, 2 поворота на полупальцах и фиксация финальной позы на каблуках.',
  },
  {
    skillId: 'musicality',
    title: 'Спецзадание · Музыкальность',
    duration: '45 сек',
    prompt: 'Связка под R&B-трек с выделением сильной доли, синкопы и 2 контрастных пауз.',
  },
  {
    skillId: 'plasticity',
    title: 'Спецзадание · Пластика и волны',
    duration: '45 сек',
    prompt: 'Серия изоляций корпуса, 2 волны и переход в нижний уровень с мягким выходом.',
  },
  {
    skillId: 'expression',
    title: 'Спецзадание · Подача и камера',
    duration: '60 сек',
    prompt: 'Цельное сольное исполнение на камеру: контакт взглядом, смена ракурсов и финал.',
  },
];

export const CHOREO_AND_ROUTINES: ChoreoRoutineItem[] = [
  {
    id: 'cr-1',
    kind: 'choreo',
    title: 'Femme Fatale Choreo',
    subtitle: 'Авторская связка Кристины на 4 восьмёрки с акцентом на взгляд и острые точки',
    durationMinutes: 32,
    levelLabel: 'Все уровни',
    image: '/assets/club/card_classes.jpg',
    teacher: 'Кристина Кулакова',
    bpm: '96 BPM',
    description:
      'Отдельная хореография первого набора без привязки к прошлой библиотеке: пошаговый разбор счёта, ракурсов и финальной подачи.',
    lessonId: 'exp-2',
  },
  {
    id: 'cr-2',
    kind: 'routine',
    title: 'Рутина · Стопа и шпилька 10 см',
    subtitle: '12-минутный разогрев и укрепление голеностопа перед любой практикой',
    durationMinutes: 12,
    levelLabel: 'База',
    image: '/assets/onboarding/dir_strength.jpg',
    teacher: 'Кристина Кулакова',
    bpm: '90 BPM',
    description:
      'Техническая рутина на каждый день: стабилизация голеностопа, вытяжение подъёма и профилактика завала стопы.',
    lessonId: 'str-1',
  },
  {
    id: 'cr-3',
    kind: 'choreo',
    title: 'All Eyes On Me · Backstage',
    subtitle: 'Сценическая хореография на динамике и контрасте скоростей',
    durationMinutes: 38,
    levelLabel: 'Уверенный',
    image: '/assets/onboarding/pink_heels_stage.jpg',
    teacher: 'Кристина Кулакова',
    bpm: '104 BPM',
    description:
      'Работа с широкой амплитудой, проходкой на зрителя и чёткими стопами в темпе оригинального трека.',
    lessonId: 'tech-2',
  },
  {
    id: 'cr-4',
    kind: 'routine',
    title: 'Рутина · Волны и изоляции',
    subtitle: 'Комплекс на текучесть спины, грудной клетки и мягкость кистей',
    durationMinutes: 15,
    levelLabel: 'База',
    image: '/assets/onboarding/dir_plasticity.jpg',
    teacher: 'Кристина Кулакова',
    bpm: '84 BPM',
    description:
      'Короткая пластическая рутина для разогрева корпуса перед съёмкой хореографии или фристайла.',
    lessonId: 'plas-1',
  },
];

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

export const KRISTINA_LESSONS: Lesson[] = [
  // ==================== 1. ТЕХНИКА (3 уровня) ====================
  {
    id: 'tech-1',
    skillId: 'technique',
    level: 1,
    levelLabel: 'Уровень 1 · База',
    title: 'Ось, стопа и уверенный шаг на каблуках',
    subtitle: 'Фундамент High Heels: как держать вес и идти красиво без завала стопы',
    teacher: 'Кристина',
    durationMinutes: 28,
    bpm: '92 BPM',
    heelsHeight: '7–9 см',
    description:
      'Разбираем анатомию шага на каблуке, перенос центра тяжести с пятки на подушечку стопы, вытяжение колена и работу бёдер в проходке.',
    practiceTask:
      'Запишите видео длительностью 45–60 секунд: 2 проходки на камеру с разворотом на полупальцах и фиксацией финальной позы.',
    criteria: [
      'Колени полностью дотягиваются в момент опоры',
      'Стопа не заваливается внутрь при шаге',
      'Корпус остаётся вытянутым, плечи опущены',
      'Пауза в финальной позе удерживается ровно 2 счёта',
    ],
    chapters: [
      { timecode: '00:00', title: 'Разминка стоп и голеностопа', durationSec: 360 },
      { timecode: '06:00', title: 'Биомеханика подиумного шага', durationSec: 540 },
      { timecode: '15:00', title: 'Перенос веса и работа бёдер', durationSec: 480 },
      { timecode: '23:00', title: 'Проходка под музыку в двух темпах', durationSec: 300 },
    ],
    visualTheme: 'noir',
    issueCode: 'TEC · 01',
  },
  {
    id: 'tech-2',
    skillId: 'technique',
    level: 2,
    levelLabel: 'Уровень 2 · Уверенный',
    title: 'Повороты, переносы веса и чистые линии',
    subtitle: 'Точные пируэты, работа точки взгляда и острые геометричные акценты ног',
    teacher: 'Кристина',
    durationMinutes: 36,
    bpm: '104 BPM',
    heelsHeight: '9–11 см',
    description:
      'Отрабатываем подготовку к повороту на высокой шпильке, удержание точки (spotting), быстрые смены ракурсов и дотянутые стопы в выпадах.',
    practiceTask:
      'Запишите связку на 4 восьмёрки с двумя поворотами на 360°, акцентом в полуприседе и выходом в чистую диагональ.',
    criteria: [
      'Уверенный поворот без дополнительного шага при выходе',
      'Точка взгляда сохраняется на протяжении всего вращения',
      'Чистая линия подъёма стопы в выпадах',
      'Соблюдён ровный темп без ускорения на сложной связке',
    ],
    chapters: [
      { timecode: '00:00', title: 'Активация баланса на полупальцах', durationSec: 420 },
      { timecode: '07:00', title: 'Техника точки и сбора корпуса в поворот', durationSec: 660 },
      { timecode: '18:00', title: 'Разбор связки на 4 восьмёрки', durationSec: 720 },
      { timecode: '30:00', title: 'Прогон под трек с ракурсом на камеру', durationSec: 360 },
    ],
    visualTheme: 'hot_pink',
    issueCode: 'TEC · 02',
  },
  {
    id: 'tech-3',
    skillId: 'technique',
    level: 3,
    levelLabel: 'Уровень 3 · Продвинутый',
    title: 'Скоростная техника, партер и сложные переходы',
    subtitle: 'Сценический уровень: быстрая смена уровней и чистота стоп в динамике',
    teacher: 'Кристина',
    durationMinutes: 44,
    bpm: '116 BPM',
    heelsHeight: '10–11 см',
    description:
      'Высокоскоростная хореография с переходом из стойки в партер, двойными сменами оси и контролем баланса на минимальной площади опоры.',
    practiceTask:
      'Запишите полную связку под оригинальный темп трека (100% скорости) с чистым спуском в партер и подъёмом без опоры на кисти.',
    criteria: [
      'Бесшумный контролируемый спуск на колени/партер',
      'Чистота всех мелких шагов в темпе 116 BPM',
      'Контроль стопы и натянутый носок в партерных элементах',
      'Уверенный подъём без потери музыкального счёта',
    ],
    chapters: [
      { timecode: '00:00', title: 'Интенсивная подготовка суставов', durationSec: 480 },
      { timecode: '08:00', title: 'Скоростные переступания и акценты', durationSec: 780 },
      { timecode: '21:00', title: 'Техника спуска и перекатов в партере', durationSec: 840 },
      { timecode: '35:00', title: 'Финальная хореография на 100% темпа', durationSec: 540 },
    ],
    visualTheme: 'crimson',
    issueCode: 'TEC · 03',
  },

  // ==================== 2. МУЗЫКАЛЬНОСТЬ (3 уровня) ====================
  {
    id: 'mus-1',
    skillId: 'musicality',
    level: 1,
    levelLabel: 'Уровень 1 · База',
    title: 'Счёт, бит и базовые акценты трека',
    subtitle: 'Как перестать догонять музыку и начать управлять ритмом движением',
    teacher: 'Кристина',
    durationMinutes: 25,
    bpm: '96 BPM',
    heelsHeight: '7–9 см',
    description:
      'Учимся слышать структуру восьмёрок, сильные и слабые доли, разделять бит и мелодию и ставить чёткие телесные точки в ударные акценты.',
    practiceTask:
      'Запишите 30-секундную комбинацию под предложенный R&B-трек, выделив акцентами счёты 2, 4 и «и-7».',
    criteria: [
      'Стабильное попадание в сильную долю без спешки',
      'Чёткая фиксация тела на паузах (стоп-кадр)',
      'Разделение резкого акцента и плавного доведения',
    ],
    chapters: [
      { timecode: '00:00', title: 'Анатомия трека: бит, бас, вокал', durationSec: 360 },
      { timecode: '06:00', title: 'Упражнение на внутренний метроном', durationSec: 420 },
      { timecode: '13:00', title: 'Связка с акцентами на 2 и 4', durationSec: 480 },
      { timecode: '21:00', title: 'Отработка под два разных трека', durationSec: 240 },
    ],
    visualTheme: 'blush',
    issueCode: 'MUS · 01',
  },
  {
    id: 'mus-2',
    skillId: 'musicality',
    level: 2,
    levelLabel: 'Уровень 2 · Уверенный',
    title: 'Синкопы, замедления и игра со скоростью',
    subtitle: 'Контраст slow-motion и резких срывов, который гипнотизирует зрителя',
    teacher: 'Кристина',
    durationMinutes: 34,
    bpm: '98 BPM',
    heelsHeight: '9–11 см',
    description:
      'Работаем с контрастом текстур: вязкое натяжение в замедлении, моментальный выстрел в синкопу и точное попадание в бэк-вокал.',
    practiceTask:
      'Снимите 45-секундный фрагмент хореографии с двумя контрастными переходами: из вязкого slow-mo в острый двойной акцент.',
    criteria: [
      'Ощутимая разница скоростей между вязкой и резкой фазой',
      'Движение не обрывается раньше окончания звука',
      'Точные синкопированные акценты корпусом и головой',
    ],
    chapters: [
      { timecode: '00:00', title: 'Контроль натяжения в slow-motion', durationSec: 480 },
      { timecode: '08:00', title: 'Синкопы и неожиданные паузы', durationSec: 600 },
      { timecode: '18:00', title: 'Комбинация с игрой динамики', durationSec: 660 },
      { timecode: '29:00', title: 'Разбор типичных ошибок тайминга', durationSec: 300 },
    ],
    visualTheme: 'lilac',
    issueCode: 'MUS · 02',
  },
  {
    id: 'mus-3',
    skillId: 'musicality',
    level: 3,
    levelLabel: 'Уровень 3 · Продвинутый',
    title: 'Многослойная музыкальность и текст вокала',
    subtitle: 'Обыгрываем скрытые слои аранжировки, дыхание певца и лирику',
    teacher: 'Кристина',
    durationMinutes: 40,
    bpm: '108 BPM',
    heelsHeight: '10–11 см',
    description:
      'Создаём сложную музыкальную картину: переключение между басовой линией, перкуссией и оттенками вокала в рамках одного квадрата.',
    practiceTask:
      'Запишите две версии одной связки (по 35 сек): первая — строго в бит, вторая — в вокальную линию и скрытые эффекты трека.',
    criteria: [
      'Явное отличие музыкальной раскладки между версией 1 и версией 2',
      'Обыграно минимум 3 вокальных или атмосферных микро-звука',
      'Сохранена чистота техники при сложной смене ритма',
    ],
    chapters: [
      { timecode: '00:00', title: 'Слушаем трек как саунд-продюсер', durationSec: 480 },
      { timecode: '08:00', title: 'Карта слоёв хореографии', durationSec: 720 },
      { timecode: '20:00', title: 'Разбор сложной музыкальной фразы', durationSec: 780 },
      { timecode: '33:00', title: 'Финальный прогон в двух интерпретациях', durationSec: 420 },
    ],
    visualTheme: 'noir',
    issueCode: 'MUS · 03',
  },

  // ==================== 3. ПЛАСТИКА И ГИБКОСТЬ (3 уровня) ====================
  {
    id: 'plas-1',
    skillId: 'plasticity',
    level: 1,
    levelLabel: 'Уровень 1 · База',
    title: 'Изоляции корпуса, волны и мягкость рук',
    subtitle: 'Убираем угловатость и делаем каждую линию рук и спины текучей',
    teacher: 'Кристина',
    durationMinutes: 30,
    bpm: '86 BPM',
    heelsHeight: '7–9 см',
    description:
      'Базовая подвижность грудной клетки, плавная волна телом сверху вниз и снизу вверх, эстетика кистей и шеи в стиле High Heels.',
    practiceTask:
      'Запишите видео на 45 секунд: серия из 4 изоляций грудной клетки, две полные волны корпусом и прорисовка рук у лица.',
    criteria: [
      'Плечи не поднимаются к ушам во время изоляций',
      'Волна проходит последовательно через грудь, живот и таз',
      'Кисти и пальцы доведены мягко, без напряжения',
    ],
    chapters: [
      { timecode: '00:00', title: 'Раскрытие грудного отдела и плеч', durationSec: 420 },
      { timecode: '07:00', title: 'Точки изоляции корпуса', durationSec: 540 },
      { timecode: '16:00', title: 'Прямая и обратная волна телом', durationSec: 540 },
      { timecode: '25:00', title: 'Мягкая связка на пластику под медленный трек', durationSec: 300 },
    ],
    visualTheme: 'blush',
    issueCode: 'PLS · 01',
  },
  {
    id: 'plas-2',
    skillId: 'plasticity',
    level: 2,
    levelLabel: 'Уровень 2 · Уверенный',
    title: 'Амплитуда, прогибы и текучесть переходов',
    subtitle: 'Бесшовное соединение элементов, глубокие бэкбенды и эстетика спины',
    teacher: 'Кристина',
    durationMinutes: 38,
    bpm: '90 BPM',
    heelsHeight: '9–11 см',
    description:
      'Увеличиваем амплитуду корпуса без дискомфорта в пояснице, учимся соединять позы единым дыханием и создавать эффект непрерывного потока.',
    practiceTask:
      'Снимите связку с глубоким прогибом, переходом через волну в низкий уровень и мягким выходом через спину.',
    criteria: [
      'Прогиб выполняется через раскрытие грудного отдела, без залома поясницы',
      'Нет резких «швов» между соседними движениями',
      'Работа дыханием поддерживает плавность амплитуды',
    ],
    chapters: [
      { timecode: '00:00', title: 'Безопасная мобилизация спины и таза', durationSec: 540 },
      { timecode: '09:00', title: 'Техника глубоких прогибов на каблуках', durationSec: 600 },
      { timecode: '19:00', title: 'Секрет бесшовных переходов', durationSec: 720 },
      { timecode: '31:00', title: 'Связка на текучесть в полный рост', durationSec: 420 },
    ],
    visualTheme: 'hot_pink',
    issueCode: 'PLS · 02',
  },
  {
    id: 'plas-3',
    skillId: 'plasticity',
    level: 3,
    levelLabel: 'Уровень 3 · Продвинутый',
    title: 'Сценическая пластика и контроль в партере',
    subtitle: 'Выразительные партерные волны, растянутые линии ног и гипнотический flow',
    teacher: 'Кристина',
    durationMinutes: 42,
    bpm: '88 BPM',
    heelsHeight: '10–11 см',
    description:
      'Продвинутая работа с партером на каблуках: перекаты через плечо, высокие растяжки ног в партере и контроль пластичности на предельной амплитуде.',
    practiceTask:
      'Запишите партерный этюд на 50 секунд с двумя перекатами, линией ноги вверх и плавным подъёмом на каблуки.',
    criteria: [
      'Чистые вытянутые линии ног и носков в партере',
      'Контролируемые перекаты без удара коленями и бёдрами',
      'Сохранена выразительная пластика рук до последней секунды',
    ],
    chapters: [
      { timecode: '00:00', title: 'Глубокий стретчинг и подготовка спины', durationSec: 540 },
      { timecode: '09:00', title: 'Партерные волны и линии ног', durationSec: 780 },
      { timecode: '22:00', title: 'Сборка партерного этюда', durationSec: 780 },
      { timecode: '35:00', title: 'Съёмочные ракурсы для партера', durationSec: 420 },
    ],
    visualTheme: 'lilac',
    issueCode: 'PLS · 03',
  },

  // ==================== 4. СИЛА ТЕЛА (3 уровня) ====================
  {
    id: 'str-1',
    skillId: 'strength',
    level: 1,
    levelLabel: 'Уровень 1 · База',
    title: 'Стабилизация кора и укрепление голеностопа',
    subtitle: 'Специальный силовой комплекс для устойчивости на шпильке без усталости',
    teacher: 'Кристина',
    durationMinutes: 26,
    bpm: '100 BPM',
    heelsHeight: 'Без каблуков / 7 см',
    description:
      'Целевая силовая тренировка для танцовщиц High Heels: укрепляем мелкие мышцы-стабилизаторы стопы, внутреннюю поверхность бедра и глубокий кор.',
    practiceTask:
      'Запишите тестовый блок (40 сек): подъёмы на высокие полупальцы с паузой 5 сек + контроль баланса на одной ноге по 10 сек.',
    criteria: [
      'Удержание высоких полупальцев без дрожи и завала на мизинец',
      'Таз остаётся ровным при балансе на одной ноге',
      'Корпус собран, дыхание ровное без задержки',
    ],
    chapters: [
      { timecode: '00:00', title: 'Диагностика стабильности стоп', durationSec: 300 },
      { timecode: '05:00', title: 'Силовой блок на голеностоп и икры', durationSec: 540 },
      { timecode: '14:00', title: 'Глубокий кор и фиксация оси', durationSec: 480 },
      { timecode: '22:00', title: 'Заминка и расслабление стоп', durationSec: 240 },
    ],
    visualTheme: 'editorial_bw',
    issueCode: 'STR · 01',
  },
  {
    id: 'str-2',
    skillId: 'strength',
    level: 2,
    levelLabel: 'Уровень 2 · Уверенный',
    title: 'Силовые приседания, удержания и контроль оси',
    subtitle: 'Красивые низкие уровни, медленные подъёмы и статика на высокой шпильке',
    teacher: 'Кристина',
    durationMinutes: 35,
    bpm: '96 BPM',
    heelsHeight: '9–11 см',
    description:
      'Учимся садиться в глубокий присед на каблуках и подниматься за счёт силы ног и кора, а не рывка поясницы. Тренируем статические позы.',
    practiceTask:
      'Запишите силовую танцевальную связку на 45 сек с медленным спуском на 4 счёта, удержанием нижней точки и чистым подъёмом.',
    criteria: [
      'Спуск в нижний уровень идёт плавно на все 4 счёта без падения',
      'Колени направлены чётко по линии стоп',
      'Подъём выполнен с ровной спиной и уверенной опорой',
    ],
    chapters: [
      { timecode: '00:00', title: 'Разогрев бёдер и ягодиц', durationSec: 420 },
      { timecode: '07:00', title: 'Техника медленных приседаний на шпильке', durationSec: 660 },
      { timecode: '18:00', title: 'Статические позы и перенос веса', durationSec: 600 },
      { timecode: '28:00', title: 'Танцевальная связка с низким уровнем', durationSec: 420 },
    ],
    visualTheme: 'noir',
    issueCode: 'STR · 02',
  },
  {
    id: 'str-3',
    skillId: 'strength',
    level: 3,
    levelLabel: 'Уровень 3 · Продвинутый',
    title: 'Выносливость в связке и силовые элементы',
    subtitle: 'Танцуем 90 секунд в полную силу без потери лёгкости на лице',
    teacher: 'Кристина',
    durationMinutes: 42,
    bpm: '112 BPM',
    heelsHeight: '10–11 см',
    description:
      'Развиваем сценическую выносливость: стойки в партере, силовые выходы на каблук, контроль дыхания и лёгкость подачи под высокой нагрузкой.',
    practiceTask:
      'Запишите непрерывный прогон силовой комбинации (60–75 сек) с сохранением амплитуды на финальных восьмёрках.',
    criteria: [
      'Амплитуда в конце видео не падает по сравнению с началом',
      'Силовые переходы выглядят лёгкими и контролируемыми',
      'Лицо и взгляд остаются спокойными и выразительными',
    ],
    chapters: [
      { timecode: '00:00', title: 'Интервальный разогрев всего тела', durationSec: 480 },
      { timecode: '08:00', title: 'Силовые партерные выходы на каблук', durationSec: 780 },
      { timecode: '21:00', title: 'Связка на выносливость 60+ секунд', durationSec: 840 },
      { timecode: '35:00', title: 'Восстановление и растяжка ног', durationSec: 420 },
    ],
    visualTheme: 'crimson',
    issueCode: 'STR · 03',
  },

  // ==================== 5. ПОДАЧА И ЭМОЦИИ (3 уровня) ====================
  {
    id: 'exp-1',
    skillId: 'expression',
    level: 1,
    levelLabel: 'Уровень 1 · База',
    title: 'Взгляд, осанка и работа с камерой',
    subtitle: 'Как перестать прятать глаза и влюбиться в себя в кадре',
    teacher: 'Кристина',
    durationMinutes: 24,
    bpm: '90 BPM',
    heelsHeight: '7–9 см',
    description:
      'Работаем с фокусом взгляда в объектив, уверенной осанкой, микромимикой и первыми шагами перед включённой камерой без стеснения.',
    practiceTask:
      'Запишите 35-секундный этюд лицом к камере: удержание взгляда, 3 смены ракурса плеч и уверенная финальная точка.',
    criteria: [
      'Взгляд осознанный и не бегает в пол при смене движения',
      'Подбородок и шея вытянуты, осанка открыта',
      'Есть контакт с камерой в ключевых точках трека',
    ],
    chapters: [
      { timecode: '00:00', title: 'Почему мы зажимаемся перед камерой', durationSec: 300 },
      { timecode: '05:00', title: 'Техника магнитного взгляда и работы шеей', durationSec: 480 },
      { timecode: '13:00', title: 'Ракурсы тела и свет для съёмки дома', durationSec: 360 },
      { timecode: '19:00', title: 'Практический этюд на камеру', durationSec: 300 },
    ],
    visualTheme: 'hot_pink',
    issueCode: 'EXP · 01',
  },
  {
    id: 'exp-2',
    skillId: 'expression',
    level: 2,
    levelLabel: 'Уровень 2 · Уверенный',
    title: 'Контраст образов: дерзость и мягкость',
    subtitle: 'Переключаем состояние внутри одного танца как в глянцевом клипе',
    teacher: 'Кристина',
    durationMinutes: 33,
    bpm: '98 BPM',
    heelsHeight: '9–11 см',
    description:
      'Изучаем два полярных состояния в High Heels — дерзкую уверенность и притягательную мягкость — и учимся переключаться между ними по музыке.',
    practiceTask:
      'Запишите 45-секундную связку, показав смену состояния на припеве: первые 2 восьмёрки мягко и интимно, следующие 2 — дерзко и масштабно.',
    criteria: [
      'Зрительно считывается смена характера между частями трека',
      'Энергия рук и взгляда соответствует выбранному образу',
      'Нет «каменного» лица во время технических элементов',
    ],
    chapters: [
      { timecode: '00:00', title: 'Телесные коды дерзости и мягкости', durationSec: 420 },
      { timecode: '07:00', title: 'Актёрская разминка перед зеркалом', durationSec: 480 },
      { timecode: '15:00', title: 'Хореография на контрасте состояний', durationSec: 660 },
      { timecode: '26:00', title: 'Прогон на камеру и разбор подачи', durationSec: 420 },
    ],
    visualTheme: 'crimson',
    issueCode: 'EXP · 02',
  },
  {
    id: 'exp-3',
    skillId: 'expression',
    level: 3,
    levelLabel: 'Уровень 3 · Продвинутый',
    title: 'Сценический магнетизм и драматургия номера',
    subtitle: 'Выстраиваем полноценную мини-историю с кульминацией и стилем',
    teacher: 'Кристина',
    durationMinutes: 40,
    bpm: '102 BPM',
    heelsHeight: '10–11 см',
    description:
      'Работа над сольной постановкой как над fashion-клипом: подбор образа, построение драматургии, работа с пространством и финальной эмоцией.',
    practiceTask:
      'Запишите сольный номер (60 сек) в выбранном образе с продуманным началом, кульминацией и сильной финальной точкой.',
    criteria: [
      'Продуманы начало, развитие и кульминация танца',
      'Образ и подача гармонично поддерживают выбранный трек',
      'Высокий уровень присутствия и уверенности от старта до финала',
    ],
    chapters: [
      { timecode: '00:00', title: 'Драматургия сольного видео', durationSec: 480 },
      { timecode: '08:00', title: 'Работа с пространством и приближением к камере', durationSec: 660 },
      { timecode: '19:00', title: 'Разбор сценической хореографии', durationSec: 840 },
      { timecode: '33:00', title: 'Чек-лист идеальной финальной съёмки', durationSec: 420 },
    ],
    visualTheme: 'noir',
    issueCode: 'EXP · 03',
  },

  // ==================== 6. ИМПРОВИЗАЦИЯ (3 уровня) ====================
  {
    id: 'imp-1',
    skillId: 'improvisation',
    level: 1,
    levelLabel: 'Уровень 1 · База',
    title: 'Снятие зажимов и базовые паттерны фристайла',
    subtitle: 'Как танцевать свободно, когда в голове «белый лист»',
    teacher: 'Кристина',
    durationMinutes: 27,
    bpm: '92 BPM',
    heelsHeight: '7–9 см',
    description:
      'Осваиваем конструктор из 5 базовых опорных движений, который позволяет свободно двигаться под любой трек без пауз и паники.',
    practiceTask:
      'Запишите 45 секунд свободной импровизации под незнакомый трек, используя 5 базовых паттернов и минимум 2 остановки.',
    criteria: [
      'Нет ступора и обрыва движения на протяжении 45 секунд',
      'Использованы разные части тела (корпус, руки, шаг)',
      'Сохранено ощущение удовольствия и контакта с музыкой',
    ],
    chapters: [
      { timecode: '00:00', title: 'Снимаем страх ошибки во фристайле', durationSec: 360 },
      { timecode: '06:00', title: '5 опорных паттернов High Heels', durationSec: 540 },
      { timecode: '15:00', title: 'Практика переключения по таймеру', durationSec: 480 },
      { timecode: '23:00', title: 'Первая свободная минута под музыку', durationSec: 240 },
    ],
    visualTheme: 'lilac',
    issueCode: 'IMP · 01',
  },
  {
    id: 'imp-2',
    skillId: 'improvisation',
    level: 2,
    levelLabel: 'Уровень 2 · Уверенный',
    title: 'Смена уровней и свободная реакция на музыку',
    subtitle: 'Уходим от однообразия: работаем с высотой, ракурсами и паузами',
    teacher: 'Кристина',
    durationMinutes: 35,
    bpm: '98 BPM',
    heelsHeight: '9–11 см',
    description:
      'Расширяем словарь движений: учимся спонтанно уходить в средний и нижний уровень, менять ракурс спиной к камере и ловить неожиданные акценты.',
    practiceTask:
      'Запишите 60 секунд импровизации, включив минимум один переход в средний/нижний уровень и смену ракурса на 180°.',
    criteria: [
      'Использованы минимум два уровня пространства (верх и низ)',
      'Спонтанная реакция на музыкальные переходы трека',
      'Движения не повторяются по кругу',
    ],
    chapters: [
      { timecode: '00:00', title: 'Три уровня пространства в кадре', durationSec: 480 },
      { timecode: '08:00', title: 'Импровизация через ограничения', durationSec: 660 },
      { timecode: '19:00', title: 'Работа со сменой ракурсов и спиной', durationSec: 600 },
      { timecode: '29:00', title: 'Фристайл-сессия с заданиями Кристины', durationSec: 360 },
    ],
    visualTheme: 'blush',
    issueCode: 'IMP · 02',
  },
  {
    id: 'imp-3',
    skillId: 'improvisation',
    level: 3,
    levelLabel: 'Уровень 3 · Продвинутый',
    title: 'Авторский стиль и непрерывный фристайл 2 минуты',
    subtitle: 'Ваш узнаваемый почерк, уверенность и целостность сольной импровизации',
    teacher: 'Кристина',
    durationMinutes: 42,
    bpm: 'Любой BPM',
    heelsHeight: '10–11 см',
    description:
      'Собираем личный танцевальный почерк: фирменные фишки, работа с текстурой одежды/волос и выдерживание драматургии в двухминутном сольном фристайле.',
    practiceTask:
      'Запишите цельную сольную импровизацию от 90 до 120 секунд под трек, который отражает ваш личный стиль.',
    criteria: [
      'Цельная композиция от начала до финальной точки',
      'Узнаваемый авторский характер и разнообразие текстур',
      'Уверенное владение техникой, музыкой и подачей одновременно',
    ],
    chapters: [
      { timecode: '00:00', title: 'Поиск личного танцевального почерка', durationSec: 480 },
      { timecode: '08:00', title: 'Фирменные акценты и работа с деталями', durationSec: 720 },
      { timecode: '20:00', title: 'Как держать внимание зрителя 2 минуты', durationSec: 780 },
      { timecode: '33:00', title: 'Финальный двухминутный челлендж', durationSec: 540 },
    ],
    visualTheme: 'editorial_bw',
    issueCode: 'IMP · 03',
  },
];

export const LESSON_MAP: Record<string, Lesson> = KRISTINA_LESSONS.reduce((acc, lesson) => {
  acc[lesson.id] = lesson;
  return acc;
}, {} as Record<string, Lesson>);
