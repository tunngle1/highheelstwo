import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Megaphone,
  MessageCircle,
  Pause,
  Play,
  Sparkles,
  Users,
} from 'lucide-react';
import { EmptyStateStar, PrintStar, StickerPill } from '../components/EditorialAccents';
import { CLUB_EVENTS, CLUB_MEDIA_LIBRARY } from '../data/clubContent';
import { MemberState } from '../types/club';

interface ClubScreenProps {
  state: MemberState;
  initialSubTab?: 'chats' | 'events' | 'media';
  onToggleEventBooking: (eventId: string) => void;
  onTogglePostLike?: (postId: string) => void;
  onAddComment?: (postId: string, text: string) => void;
  onCreatePost?: (text: string, category: 'Практика' | 'Вдохновение' | 'Backstage') => void;
  onToggleMoodboardSaved?: (itemId: string) => void;
  onOpenCuratorChat: () => void;
}

export const ClubScreen: React.FC<ClubScreenProps> = ({
  state,
  initialSubTab = 'chats',
  onToggleEventBooking,
  onOpenCuratorChat,
}) => {
  const [subTab, setSubTab] = useState<'chats' | 'events' | 'media'>(initialSubTab);

  React.useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const [selectedEventDay, setSelectedEventDay] = useState<string>('all');
  const [playingMediaId, setPlayingMediaId] = useState<string | null>(null);

  const { user, bookedEventIds } = state;
  if (!user) return null;

  const visibleEvents =
    selectedEventDay === 'all'
      ? CLUB_EVENTS
      : CLUB_EVENTS.filter((e) => e.dayNumber === selectedEventDay);

  const clubChannels = [
    {
      id: 'curator',
      title: 'Личный чат с куратором',
      subtitle: `${user.curatorName} · разбор видео и вопросы`,
      icon: MessageCircle,
      iconClass: 'bg-[#E91E78] text-white',
      onClick: onOpenCuratorChat,
    },
    {
      id: 'channel',
      title: 'Канал клуба Кристины',
      subtitle: 'Анонсы уроков, подкасты и новости набора',
      icon: Megaphone,
      iconClass: 'bg-[#111111] text-white',
      href: 'https://t.me/highheelsclub_channel',
    },
    {
      id: 'cohort',
      title: 'Общий чат набора',
      subtitle: `${user.cohortTotal} участниц · общение, поддержка и backstage`,
      icon: Users,
      iconClass: 'bg-[#FCD6E7] text-[#111111]',
      href: user.communityChatLink,
    },
    {
      id: 'group',
      title: 'Чат твоей группы',
      subtitle: user.curatorGroupLabel
        ? `${user.curatorGroupLabel} · группа сопровождения`
        : 'Чат с куратором и твоей группой',
      icon: Sparkles,
      iconClass: 'bg-[#EDE4FA] text-[#7C3AED]',
      href: user.curatorChatLink,
    },
  ];

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10.5px] font-extrabold tracking-[0.14em] text-[#6F686C] uppercase">
            CHANNELS · CHATS · EVENTS
          </p>
          <h1 className="font-display mt-1 text-[32px] leading-none uppercase text-[#111111] sm:text-[38px]">
            КЛУБ И ЧАТЫ
          </h1>
          <p className="mt-1 text-xs font-medium text-[#6F686C]">
            Каналы, закрытые чаты Telegram, события и записи клуба
          </p>
        </div>
        <PrintStar
          variant="bw-leopard-pink"
          className="pointer-events-none mt-1 h-11 w-11 shrink-0 -rotate-[18deg] drop-shadow-[0_3px_8px_rgba(17,17,17,0.18)]"
        />
      </div>

      {/* Clean 3-Pill Switcher (Чаты и каналы | События | Записи) */}
      <div className="grid grid-cols-3 gap-1 rounded-full border border-[#E2DADD] bg-white p-1">
        {[
          { id: 'chats' as const, label: 'Чаты и каналы' },
          { id: 'events' as const, label: 'События' },
          { id: 'media' as const, label: 'Записи' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[40px] rounded-full px-1.5 text-[11px] font-bold whitespace-nowrap transition-colors sm:text-xs ${
              subTab === t.id
                ? 'bg-[#111111] text-white'
                : 'text-[#6F686C] hover:text-[#111111]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: TELEGRAM CHATS & CHANNELS HUB ==================== */}
      {subTab === 'chats' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="font-display text-[22px] leading-none uppercase text-[#111111]">
              КАНАЛЫ И ЧАТЫ КЛУБА
            </h2>
            <span className="text-[11px] font-bold text-[#6F686C]">Telegram</span>
          </div>

          <div className="divide-y divide-[#EAE3E6] overflow-hidden rounded-[20px] border border-[#E2DADD] bg-white shadow-club-card">
            {clubChannels.map((item) => {
              const Icon = item.icon;
              const inner = (
                <>
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${item.iconClass}`}
                    >
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold text-[#111111]">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-[#6F686C]">{item.subtitle}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#E91E78]" />
                </>
              );

              if (item.onClick) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    className="flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FAF8F6] active:bg-[#FAF8F6]"
                  >
                    {inner}
                  </button>
                );
              }

              return (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FAF8F6] active:bg-[#FAF8F6]"
                >
                  {inner}
                </a>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 1: EVENTS ==================== */}
      {subTab === 'events' && (
        <div className="space-y-4">
          <div>
            <div className="hhc-tape flex rotate-[0.6deg] items-center justify-between px-4 py-2.5">
              <span className="font-display pb-0.5 text-[22px] leading-none uppercase text-[#111111]">
                БЛИЖАЙШИЕ СОБЫТИЯ
              </span>
              <ArrowRight className="h-5 w-5 text-[#111111]" />
            </div>
            <p className="mt-2 px-1 text-xs text-[#6F686C]">
              Эфиры проходят на внешней площадке, а записи добавляем в раздел «Записи».
            </p>
          </div>

          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedEventDay('all')}
              className={`min-h-[44px] shrink-0 rounded-[14px] px-4 text-xs font-bold ${
                selectedEventDay === 'all'
                  ? 'bg-[#111111] text-white'
                  : 'border border-[#E2DADD] bg-white text-[#6F686C]'
              }`}
            >
              Все даты
            </button>
            {CLUB_EVENTS.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => setSelectedEventDay(ev.dayNumber)}
                className={`flex min-h-[44px] min-w-[56px] shrink-0 flex-col items-center justify-center rounded-[14px] px-3 ${
                  selectedEventDay === ev.dayNumber
                    ? 'bg-[#E91E78] text-white'
                    : 'border border-[#E2DADD] bg-white text-[#111111]'
                }`}
              >
                <span className="text-[9.5px] opacity-75">{ev.monthShort || ev.dayShort}</span>
                <span className="text-xs font-extrabold tabular-nums">{ev.dayNumber}</span>
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {visibleEvents.length === 0 ? (
              <div className="rounded-[20px] border border-[#E2DADD] bg-white px-6 py-8 text-center">
                <EmptyStateStar variant="zebra-pink" size="lg" />
                <p className="mt-3 text-sm font-extrabold text-[#111111]">
                  На эту дату событий пока нет
                </p>
                <p className="mt-1 text-xs text-[#6F686C]">
                  Выбери «Все даты», чтобы увидеть ближайшее расписание клуба.
                </p>
              </div>
            ) : (
              visibleEvents.map((ev, idx) => {
                const isBooked = bookedEventIds.includes(ev.id);
                const spotsLeft = Math.max(0, ev.spotsTotal - ev.spotsBooked - (isBooked ? 1 : 0));

                return (
                  <article
                    key={ev.id}
                    className="rounded-[18px] border border-[#111111]/15 bg-white p-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-[14px] border border-[#EAE3E6] bg-[#FAF8F6]">
                        <span className="text-[10px] font-bold uppercase text-[#E91E78]">
                          {ev.monthShort || 'ДЕК'}
                        </span>
                        <span className="mt-0.5 text-[17px] font-extrabold leading-none text-[#111111] tabular-nums">
                          {ev.dayNumber}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] font-bold text-[#E91E78] uppercase">
                            {ev.category} · {ev.time}
                          </p>
                          {(idx === 0 || isBooked) && (
                            <StickerPill
                              variant={isBooked ? 'pink' : 'hot'}
                              size="xs"
                              tilt="right"
                            >
                              {isBooked ? 'ТЫ В СПИСКЕ' : 'СКОРО'}
                            </StickerPill>
                          )}
                        </div>
                        <h3 className="mt-0.5 text-sm font-extrabold text-[#111111]">{ev.title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#6F686C]">{ev.description}</p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EAE3E6] pt-3">
                      <span className="flex items-center gap-1.5 text-xs text-[#6F686C] tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-[#E91E78]" />
                        {isBooked ? 'Вы записаны' : `Осталось ${spotsLeft} мест`}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleEventBooking(ev.id)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors ${
                          isBooked
                            ? 'border border-[#111111] bg-white text-[#111111]'
                            : 'bg-[#111111] text-white hover:bg-[#E91E78]'
                        }`}
                      >
                        <span>{isBooked ? 'Отменить' : 'Записаться'}</span>
                        {!isBooked && <ArrowRight className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: RECORDINGS & PODCASTS ==================== */}
      {subTab === 'media' && (
        <div className="space-y-3">
          <p className="text-xs text-[#6F686C]">
            Записи проведённых эфиров, разборы и подкасты клуба загружаются сюда без встроенных стримов.
          </p>

          {CLUB_MEDIA_LIBRARY.length === 0 ? (
            <div className="rounded-[20px] border border-[#E2DADD] bg-white px-6 py-8 text-center">
              <EmptyStateStar variant="leopard-pink" size="lg" />
              <p className="mt-3 text-sm font-extrabold text-[#111111]">Записей пока нет</p>
              <p className="mt-1 text-xs text-[#6F686C]">
                Здесь появятся записи эфиров, разборы и подкасты клуба.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {CLUB_MEDIA_LIBRARY.map((item, idx) => {
                const isPlaying = playingMediaId === item.id;
                const typeLabel =
                  item.type === 'podcast'
                    ? 'Подкаст'
                    : item.type === 'replay'
                    ? 'Запись эфира'
                    : 'Материал';
                const badgeVariant =
                  item.type === 'podcast'
                    ? 'lilac'
                    : item.type === 'replay'
                    ? 'pink'
                    : 'butter';

                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-[18px] border border-[#111111]/15 bg-white p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <StickerPill variant={badgeVariant} size="xs">
                          {typeLabel}
                        </StickerPill>
                        <div className="flex items-center gap-1.5">
                          {idx === 0 && item.available && (
                            <StickerPill variant="lime" size="xs">
                              NEW
                            </StickerPill>
                          )}
                          <span className="text-[11px] font-semibold text-[#6F686C] tabular-nums">
                            {item.duration}
                          </span>
                        </div>
                      </div>
                      <h3 className="mt-2.5 text-sm font-extrabold text-[#111111]">{item.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#6F686C]">{item.description}</p>
                    </div>

                    <div className="mt-4 border-t border-[#EAE3E6] pt-3">
                      {item.available ? (
                        <button
                          type="button"
                          onClick={() => setPlayingMediaId(isPlaying ? null : item.id)}
                          className={`flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full text-xs font-bold uppercase transition-colors ${
                            isPlaying
                              ? 'bg-[#E91E78] text-white'
                              : 'bg-[#111111] text-white hover:bg-[#E91E78]'
                          }`}
                        >
                          {isPlaying ? (
                            <>
                              <Pause className="h-3.5 w-3.5" />
                              <span>Воспроизведение · Пауза</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5" />
                              <span>{item.type === 'podcast' ? 'Слушать' : 'Смотреть запись'}</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <div className="flex min-h-[40px] items-center justify-center rounded-full bg-[#FAF8F6] text-xs font-semibold text-[#6F686C]">
                          Скоро появится в клубе
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
