import {
  ClubEvent,
  ClubMediaItem,
  ClubNotification,
  CommunityPost,
  CuratorMessage,
  CuratorRosterItem,
  DifficultyLevel,
  MoodboardItem,
  PracticeSubmission,
  TelegramUserProfile,
} from '../types/club';

export const CURATORS_BY_LEVEL: Record<DifficultyLevel, CuratorRosterItem> = {
  1: {
    id: 'cur-lvl-1',
    level: 1,
    name: 'Алина Соколова',
    handle: '@alina_curator',
    groupLabel: 'Группа Ур. 1 · База',
    chatLink: 'https://t.me/highheelsclub_lvl1',
    capacity: 50,
    scaleCapacity: 30,
    assignedMembers: 50,
    activeMembers: 46,
    incomingChecks: 38,
    reviewedChecks: 33,
    pendingDiagnostics: 3,
    pendingPractices: 2,
    avgFeedbackHours: 14.5,
    overdueCount: 0,
    slaHours: 24,
  },
  2: {
    id: 'cur-lvl-2',
    level: 2,
    name: 'Мария Громова',
    handle: '@masha_curator',
    groupLabel: 'Группа Ур. 2 · Усложнённый',
    chatLink: 'https://t.me/highheelsclub_lvl2',
    capacity: 50,
    scaleCapacity: 30,
    assignedMembers: 50,
    activeMembers: 47,
    incomingChecks: 44,
    reviewedChecks: 39,
    pendingDiagnostics: 2,
    pendingPractices: 3,
    avgFeedbackHours: 16.2,
    overdueCount: 1,
    slaHours: 24,
  },
  3: {
    id: 'cur-lvl-3',
    level: 3,
    name: 'Дарья Волкова',
    handle: '@daria_curator',
    groupLabel: 'Группа Ур. 3 · PRO',
    chatLink: 'https://t.me/highheelsclub_lvl3',
    capacity: 50,
    scaleCapacity: 30,
    assignedMembers: 50,
    activeMembers: 45,
    incomingChecks: 41,
    reviewedChecks: 38,
    pendingDiagnostics: 1,
    pendingPractices: 2,
    avgFeedbackHours: 11.8,
    overdueCount: 0,
    slaHours: 24,
  },
};

export interface CuratorMemberQueueRow {
  id: string;
  memberName: string;
  handle: string;
  level: DifficultyLevel;
  curatorName: string;
  lastFeedbackAt: string;
  unreviewedTasks: number;
  diagnosticStatus: 'Подтверждена' | 'Ожидает проверки' | 'Не отправлена';
}

export const CURATOR_MEMBER_QUEUE_DEMO: CuratorMemberQueueRow[] = [
  {
    id: 'mq-1',
    memberName: 'Анна К.',
    handle: '@anna_k',
    level: 1,
    curatorName: 'Алина Соколова',
    lastFeedbackAt: 'Сегодня, 11:10',
    unreviewedTasks: 1,
    diagnosticStatus: 'Ожидает проверки',
  },
  {
    id: 'mq-2',
    memberName: 'Полина М.',
    handle: '@polina_heels',
    level: 2,
    curatorName: 'Мария Громова',
    lastFeedbackAt: 'Вчера, 19:40',
    unreviewedTasks: 2,
    diagnosticStatus: 'Подтверждена',
  },
  {
    id: 'mq-3',
    memberName: 'Екатерина В.',
    handle: '@katya_v',
    level: 3,
    curatorName: 'Дарья Волкова',
    lastFeedbackAt: 'Сегодня, 09:25',
    unreviewedTasks: 0,
    diagnosticStatus: 'Подтверждена',
  },
  {
    id: 'mq-4',
    memberName: 'София Р.',
    handle: '@sofia_r',
    level: 1,
    curatorName: 'Алина Соколова',
    lastFeedbackAt: 'Нет ответа (26 ч)',
    unreviewedTasks: 1,
    diagnosticStatus: 'Ожидает проверки',
  },
];

export const SINGLE_TARIFF_LABEL = 'Базовый тариф · кураторское сопровождение';

export interface LessonRetentionStat {
  lessonId: string;
  title: string;
  uniqueViewers: number;
  starts: number;
  avgWatchPercent: number;
  completedOver80: number;
  manualMarks: number;
}

export const DEMO_LESSON_RETENTION_STATS: LessonRetentionStat[] = [
  {
    lessonId: 'tech-1',
    title: 'TEC · 01 · Ось, стопа и уверенный шаг',
    uniqueViewers: 124,
    starts: 141,
    avgWatchPercent: 86,
    completedOver80: 98,
    manualMarks: 109,
  },
  {
    lessonId: 'mus-2',
    title: 'MUS · 02 · Синкопы, замедления и скорость',
    uniqueViewers: 108,
    starts: 122,
    avgWatchPercent: 79,
    completedOver80: 81,
    manualMarks: 88,
  },
  {
    lessonId: 'str-1',
    title: 'STR · 01 · Стабилизация кора и голеностоп',
    uniqueViewers: 96,
    starts: 112,
    avgWatchPercent: 72,
    completedOver80: 64,
    manualMarks: 74,
  },
  {
    lessonId: 'exp-1',
    title: 'EXP · 01 · Взгляд, осанка и камера',
    uniqueViewers: 119,
    starts: 133,
    avgWatchPercent: 91,
    completedOver80: 104,
    manualMarks: 112,
  },
];

export const CLUB_EVENTS: ClubEvent[] = [
  {
    id: 'evt-launch-live',
    title: 'Открытие 1-го закрытого набора и разбор маршрутов',
    host: 'Кристина + команда кураторов',
    category: 'Эфир с Кристиной',
    dateLabel: '20 декабря 2026',
    dayShort: 'ВС',
    dayNumber: '20',
    monthShort: 'ДЕК',
    time: '19:00 МСК',
    format: 'Внешний эфир в закрытом Telegram-канале · запись добавим в клуб',
    spotsTotal: 150,
    spotsBooked: 118,
    description:
      'Старт 12-недельного цикла для первых 150 участниц: расписание по понедельникам (2 урока в ПН, 4-я неделя — контроль) и диагностика Точки А.',
    visualTheme: 'hot_pink',
  },
  {
    id: 'evt-tech-lab',
    title: 'Лаборатория баланса: каблуки 10 см без боли',
    host: 'Кристина',
    category: 'Мастер-класс',
    dateLabel: '24 декабря 2026',
    dayShort: 'ЧТ',
    dayNumber: '24',
    monthShort: 'ДЕК',
    time: '20:00 МСК',
    format: 'Внешний Zoom-разбор · запись загрузим в клуб',
    spotsTotal: 60,
    spotsBooked: 47,
    description:
      'Живой технический разбор постановки стопы, подбора колодки и упражнений на голеностоп. Занимаемся вместе на внешней площадке, а запись выложим в приложение.',
    visualTheme: 'noir',
  },
  {
    id: 'evt-curator-clinic',
    title: 'Групповой разбор видео: Точка А и взгляд в камеру',
    host: 'Алина Соколова (куратор)',
    category: 'Разбор куратора',
    dateLabel: '27 декабря 2026',
    dayShort: 'ВС',
    dayNumber: '27',
    monthShort: 'ДЕК',
    time: '18:00 МСК',
    format: 'Zoom-сессия кураторской группы · запись сохраним в клубе',
    spotsTotal: 25,
    spotsBooked: 19,
    description:
      'Разбираем реальные видео участниц первого набора: как снять специальное диагностическое видео по дисциплинам без стеснения.',
    visualTheme: 'crimson',
  },
  {
    id: 'evt-newyear-party',
    title: 'Backstage-встреча: съёмка праздничного видео',
    host: 'Сообщество HIGH HEELS CLUB',
    category: 'Встреча набора',
    dateLabel: '3 января 2027',
    dayShort: 'ВС',
    dayNumber: '03',
    monthShort: 'ЯНВ',
    time: '17:00 МСК',
    format: 'Общий челлендж и онлайн-показ',
    spotsTotal: 150,
    spotsBooked: 84,
    description:
      'Делимся образами, плейлистами и короткими танцевальными этюдами в закрытом комьюнити. Поддержка без конкуренции и давления.',
    visualTheme: 'lilac',
  },
];

export const INITIAL_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 'post-1',
    authorName: 'Кристина',
    authorHandle: '@kristina_heels',
    authorBadge: 'Основатель клуба',
    isPinned: true,
    publishedAt: 'Сегодня, 11:20',
    category: 'Анонс',
    text: 'Девочки, первый закрытый набор почти собран — с нами уже 138 из 150 участниц! Стартуем 20 декабря. На этой неделе обязательно загрузите стартовую диагностику, чтобы ваш куратор успел тонко настроить маршрут на 12 недель.',
    visualTheme: 'noir',
    visualCaption: 'FIRST COHORT · 150 MEMBERS · 20.12.2026',
    likesCount: 94,
    likedByMe: true,
    comments: [
      {
        id: 'c-1',
        authorName: 'Мария К.',
        authorHandle: '@masha_dance',
        role: 'Участница',
        text: 'Уже отправила стартовое видео! Очень жду разбор от Алины.',
        createdAt: '11:45',
      },
      {
        id: 'c-2',
        authorName: 'Алина Соколова',
        authorHandle: '@alina_curator',
        role: 'Куратор',
        text: 'Маша, уже смотрю твоё видео, сегодня вечером пришлю разбор и обновлю приоритеты!',
        createdAt: '12:02',
      },
    ],
  },
  {
    id: 'post-2',
    authorName: 'Екатерина В.',
    authorHandle: '@katya_v',
    authorBadge: 'Участница · #019',
    publishedAt: 'Вчера, 21:15',
    category: 'Практика',
    text: 'После урока «Ось, стопа и уверенный шаг» впервые прошла всю комнату на 10 см без дрожи в коленях. Оказывается, всё дело было в переносе веса до шага!',
    visualTheme: 'hot_pink',
    visualCaption: 'WEEK 02 · BALANCE BREAKTHROUGH',
    likesCount: 41,
    likedByMe: false,
    comments: [
      {
        id: 'c-3',
        authorName: 'Полина М.',
        authorHandle: '@polina_heels',
        role: 'Участница',
        text: 'Тоже словила этот инсайт! Как будто каблуки стали ниже на 3 см.',
        createdAt: '21:40',
      },
    ],
  },
  {
    id: 'post-3',
    authorName: 'Алина Соколова',
    authorHandle: '@alina_curator',
    authorBadge: 'Куратор группы B',
    publishedAt: '2 дня назад',
    category: 'Backstage',
    text: 'Мини-шпаргалка перед съёмкой практики: ставьте телефон чуть ниже уровня груди, направьте мягкий свет на лицо и оставьте 1,5 метра запаса по краям кадра. И помните — мы смотрим на рост, а не ищем идеальность.',
    visualTheme: 'lilac',
    visualCaption: 'BACKSTAGE GUIDE · FILMING PRACTICE',
    likesCount: 67,
    likedByMe: false,
    comments: [],
  },
];

export const CLUB_MEDIA_LIBRARY: ClubMediaItem[] = [
  {
    id: 'med-pod-1',
    type: 'podcast',
    title: 'Подкаст #01: Как перестать сравнивать себя с другими в зале и на видео',
    speaker: 'Кристина',
    duration: '18 мин',
    publishedAt: 'Декабрь 2026',
    description:
      'Откровенный разговор о внутреннем критике, страхе камеры и о том, почему персональный темп всегда побеждает гонку за чужой картинкой.',
    theme: 'hot_pink',
    available: true,
  },
  {
    id: 'med-pod-2',
    type: 'podcast',
    title: 'Подкаст #02: Выбор первых идеальных хилсов и уход за стопами',
    speaker: 'Кристина и Алина',
    duration: '24 мин',
    publishedAt: 'Декабрь 2026',
    description:
      'Разбираем высоту шпильки, фиксацию щиколотки, замшевую подошву и ритуалы восстановления после тренировки.',
    theme: 'noir',
    available: true,
  },
  {
    id: 'med-rep-1',
    type: 'replay',
    title: 'Запись эфира: Разбор музыкальных текстур в R&B и slow-jam треках',
    speaker: 'Кристина',
    duration: '47 мин',
    publishedAt: 'Запись · 12 декабря',
    description:
      'Пошагово слушаем 3 трека и раскладываем их на акценты, замедления и вокальные переходы.',
    theme: 'crimson',
    available: true,
  },
  {
    id: 'med-bon-1',
    type: 'bonus',
    title: 'Дополнительный урок: Экспресс-разминка за 7 минут перед съёмкой',
    speaker: 'Кристина',
    duration: '07 мин',
    publishedAt: 'Скоро · Пополнение января',
    description:
      'Короткий разогрев для стоп, плеч и шеи, когда нужно быстро включиться в танец. Появится в библиотеке после новогоднего эфира.',
    theme: 'lilac',
    available: false,
  },
];

export const MOODBOARD_ITEMS: MoodboardItem[] = [
  {
    id: 'mood-1',
    category: 'Heels',
    title: 'SILHOUETTE 10CM',
    subtitle: 'Чёткая вертикаль, натянутый подъём и контрастный свет',
    aspect: 'tall',
    theme: 'noir',
  },
  {
    id: 'mood-2',
    category: 'Looks',
    title: 'BACKSTAGE GLOSS',
    subtitle: 'Тотал-блэк, лаковая фактура и акцентный розовый свет',
    aspect: 'square',
    theme: 'hot_pink',
  },
  {
    id: 'mood-3',
    category: 'Choreo',
    title: 'OWN THE FLOOR',
    subtitle: 'Пауза перед акцентом громче самого движения',
    quote: 'ТВОЯ СЦЕНА. ТВОИ ПРАВИЛА.',
    aspect: 'tall',
    theme: 'crimson',
  },
  {
    id: 'mood-4',
    category: 'Music',
    title: '94 BPM · SLOW JAM',
    subtitle: 'Плейлист недели для отработки волн и вязкой пластики',
    aspect: 'square',
    theme: 'lilac',
  },
  {
    id: 'mood-5',
    category: 'Backstage',
    title: 'REHEARSAL DIARY',
    subtitle: 'Репетиционный зал, зеркало в пол и фокус на ощущениях',
    aspect: 'wide',
    theme: 'blush',
  },
  {
    id: 'mood-6',
    category: 'Heels',
    title: 'NO APOLOGIES',
    subtitle: 'Уверенный шаг начинается со взгляда, а не со шпильки',
    quote: 'BE ORIGINAL. BE ICONIC.',
    aspect: 'square',
    theme: 'editorial_bw',
  },
];

export const DEMO_EXISTING_USER: TelegramUserProfile = {
  telegramId: 'tg_8492014',
  username: '@valeria_moves',
  firstName: 'Валерия',
  lastName: 'Морозова',
  cohortNumber: 42,
  cohortTotal: 150,
  launchDateLabel: '20 декабря 2026',
  tariffLabel: SINGLE_TARIFF_LABEL,
  subscriptionStatus: 'active',
  subscriptionValidUntil: '20 марта 2027',
  curatorName: 'Мария Громова',
  curatorHandle: '@masha_curator',
  curatorGroupLabel: 'Группа Ур. 2 · Усложнённый',
  curatorChatLink: 'https://t.me/highheelsclub_lvl2',
  communityChatLink: 'https://t.me/highheelsclub_cohort1',
};

export const DEMO_INITIAL_SUBMISSIONS: PracticeSubmission[] = [
  {
    id: 'sub-diag-1',
    type: 'diagnostic',
    disciplineId: 'technique',
    attemptNumber: 1,
    submittedAt: '21 декабря 2026, 14:10',
    videoTitle: 'Точка А · Спецзадание: Техника и подача на камеру',
    videoSourceType: 'demo',
    durationLabel: '01:02',
    memberComment:
      'Танцевала на 9 см, чувствую неуверенность в поворотах и хочется мягче работать руками.',
    status: 'approved',
    curatorName: 'Мария Громова',
    curatorFeedback:
      'Валерия, отличный старт в Точке А! Очень выразительная подача и музыкальное чутьё. Чтобы повороты стали стабильнее, мы вынесли «Технику» и «Силу тела» в приоритет первых 3 недель блока, а контрольное задание на 4-й неделе покажет твой рост к Точке Б.',
    curatorStructuredFeedback: {
      whatWorked: 'Выразительный взгляд в камеру, ровный корпус и точное попадание в битовые акценты.',
      whatToImprove: 'Правая стопа слегка заваливается внутрь на выходе из поворота.',
      nextStep: 'Пройди 2 урока понедельника (TEC · 01 и MUS · 02) перед контрольной неделей.',
    },
    curatorTimecodes: [
      { time: '00:14', note: 'Отличный акцент взглядом в камеру — сохраняем эту энергию!' },
      { time: '00:31', note: 'На повороте чуть заваливается правая стопа — проработаем в TEC · 01' },
      { time: '00:49', note: 'Очень мягкая волна корпусом, кисти можно дотягивать чуть дольше' },
    ],
    reviewedAt: '22 декабря 2026, 10:30',
    skillGainDelta: { technique: 1, expression: 1 },
  },
  {
    id: 'sub-prac-1',
    type: 'practice',
    lessonId: 'tech-1',
    weekNumber: 1,
    attemptNumber: 1,
    submittedAt: '26 декабря 2026, 19:40',
    videoTitle: 'Практика TEC · 01 — Проходка и разворот',
    videoSourceType: 'demo',
    durationLabel: '00:54',
    memberComment: 'Старалась дотягивать колено на каждом шаге, но на втором развороте немного повело.',
    status: 'approved',
    curatorName: 'Мария Громова',
    curatorFeedback:
      'Зачтено! Виден огромный прогресс по сравнению с Точкой А: корпус вытянут, колени чистые.',
    curatorStructuredFeedback: {
      whatWorked: 'Плавный перенос веса и чисто дотянутые колени в проходке.',
      whatToImprove: 'Чуть больше опоры на полупальцах во втором развороте.',
      nextStep: 'Переходи ко второму уроку блока и готовься к видео-практике.',
    },
    curatorTimecodes: [
      { time: '00:18', note: 'Идеальный перенос веса на переднюю часть стопы' },
      { time: '00:41', note: 'Финальная пауза держится чисто и уверенно' },
    ],
    reviewedAt: '27 декабря 2026, 12:15',
    skillGainDelta: { technique: 1, strength: 1 },
  },
  {
    id: 'sub-prac-2',
    type: 'practice',
    lessonId: 'mus-2',
    weekNumber: 2,
    attemptNumber: 1,
    submittedAt: '2 января 2027, 18:05',
    videoTitle: 'Практика MUS · 02 — Синкопы и slow-motion',
    videoSourceType: 'demo',
    durationLabel: '00:48',
    memberComment: 'Попробовала замедлить вторую восьмёрку, жду твой взгляд на акценты.',
    status: 'revision_needed',
    curatorName: 'Мария Громова',
    curatorFeedback:
      'Очень близко к зачёту! На 00:26 ты выходишь из замедления на полсчёта раньше бита — додержи натяжение в руках ровно до снейра и пришли дубль.',
    curatorStructuredFeedback: {
      whatWorked: 'Вязкое движение корпусом в первой части и чистый финальный акцент.',
      whatToImprove: 'Ранний выход из slow-motion на 00:26.',
      nextStep: 'Сними 1 короткий дубль (до 60 сек) с акцентом ровно в снейр.',
    },
    curatorTimecodes: [
      { time: '00:12', note: 'Супер-вязкое движение корпусом' },
      { time: '00:26', note: 'Ранний выход из slow-mo — дотяни ещё полсчёта' },
      { time: '00:39', note: 'Финальная синкопа головой попала идеально' },
    ],
    reviewedAt: '3 января 2027, 11:20',
  },
];

export const DEMO_NOTIFICATIONS: ClubNotification[] = [
  {
    id: 'notif-1',
    title: 'Куратор проверила практику MUS · 02',
    body: 'Мария оставила структурированный разбор с таймкодами — можно отправить повторную попытку.',
    category: 'check',
    createdAt: 'Сегодня, 11:20',
    read: false,
    targetTab: 'route',
  },
  {
    id: 'notif-2',
    title: 'Новые уроки открываются каждый понедельник',
    body: 'Первые 3 недели блока — по 2 урока в понедельник, 4-я неделя — контрольное задание.',
    category: 'event',
    createdAt: 'Вчера, 18:00',
    read: false,
    targetTab: 'club',
  },
  {
    id: 'notif-3',
    title: 'Маршрут скорректирован после Точки А',
    body: 'Куратор оценила стартовое видео и подтвердила приоритеты навыков на блок 1.',
    category: 'route',
    createdAt: '22 декабря 2026',
    read: true,
    targetTab: 'route',
  },
];

export const DEMO_CURATOR_MESSAGES: CuratorMessage[] = [
  {
    id: 'msg-1',
    sender: 'curator',
    senderName: 'Алина Соколова',
    text: 'Валерия, добро пожаловать в первый закрытый набор HIGH HEELS CLUB! Я твой куратор на эти 12 недель. Посмотрела стартовую диагностику — у тебя шикарное чувство ритма и красивая подача.',
    timestamp: '22 дек, 10:35',
  },
  {
    id: 'msg-2',
    sender: 'member',
    senderName: 'Валерия',
    text: 'Алина, спасибо огромное! Сразу стало спокойнее заниматься. Уточни, пожалуйста, на 2-й неделе мне лучше снимать практику на 9 см или уже пробовать 10 см?',
    timestamp: '27 дек, 14:12',
  },
  {
    id: 'msg-3',
    sender: 'curator',
    senderName: 'Алина Соколова',
    text: 'На 2-й неделе для MUS · 02 бери 9 см, чтобы полностью сфокусироваться на замедлениях и синкопах, а 10 см подключим на 4-й неделе в связке.',
    timestamp: '27 дек, 14:40',
  },
];
