import React, { useState } from 'react';
import {
  Bookmark,
  Calendar,
  Check,
  ExternalLink,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Send,
  Users,
} from 'lucide-react';
import { EditorialVisual } from '../components/EditorialVisual';
import { CLUB_EVENTS, CLUB_MEDIA_LIBRARY, MOODBOARD_ITEMS } from '../data/clubContent';
import { MemberState, MoodboardItem } from '../types/club';

interface ClubScreenProps {
  state: MemberState;
  initialSubTab?: 'events' | 'community' | 'media' | 'explore';
  onToggleEventBooking: (eventId: string) => void;
  onTogglePostLike: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onCreatePost: (text: string, category: 'Практика' | 'Вдохновение' | 'Backstage') => void;
  onToggleMoodboardSaved: (itemId: string) => void;
  onOpenCuratorChat: () => void;
}

const MOOD_CATEGORIES: ('Все' | MoodboardItem['category'])[] = [
  'Все',
  'Heels',
  'Choreo',
  'Looks',
  'Music',
  'Backstage',
];

export const ClubScreen: React.FC<ClubScreenProps> = ({
  state,
  initialSubTab = 'community',
  onToggleEventBooking,
  onTogglePostLike,
  onAddComment,
  onCreatePost,
  onToggleMoodboardSaved,
  onOpenCuratorChat,
}) => {
  const [subTab, setSubTab] = useState<'events' | 'community' | 'media' | 'explore'>(initialSubTab);

  React.useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [selectedEventDay, setSelectedEventDay] = useState<string>('all');
  const [moodCategory, setMoodCategory] = useState<'Все' | MoodboardItem['category']>('Все');
  const [playingMediaId, setPlayingMediaId] = useState<string | null>(null);

  // Community post composer & comments
  const [newPostText, setNewPostText] = useState('');
  const [newPostCategory, setNewPostCategory] = useState<'Практика' | 'Вдохновение' | 'Backstage'>(
    'Практика'
  );
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>('post-1');

  const { user, bookedEventIds, posts, savedMoodboardIds } = state;
  if (!user) return null;

  const visibleEvents =
    selectedEventDay === 'all'
      ? CLUB_EVENTS
      : CLUB_EVENTS.filter((e) => e.dayNumber === selectedEventDay);

  const visibleMoodboard =
    moodCategory === 'Все'
      ? MOODBOARD_ITEMS
      : MOODBOARD_ITEMS.filter((item) => item.category === moodCategory);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div>
        <p className="text-xs font-semibold text-[#777174]">
          Закрытое пространство набора · 150 участниц · Старт 20 декабря 2026
        </p>
        <h1 className="font-display mt-1 text-2xl uppercase text-[#111111] sm:text-4xl">
          КЛУБ И КОМЬЮНИТИ
        </h1>
      </div>

      {/* Direct bridges to Curator Chat & Community Telegram */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={onOpenCuratorChat}
          className="flex min-h-[68px] items-center justify-between gap-3 rounded-[20px] bg-[#111111] px-5 py-4 text-left text-white transition-colors hover:bg-[#F20A83]"
        >
          <div className="flex items-center gap-3.5">
            <MessageCircle className="h-5 w-5 shrink-0 text-[#F4A6C8]" />
            <div>
              <p className="text-sm font-bold">Свой кураторский чат</p>
              <p className="text-xs text-white/70">
                {user.curatorName}
                {user.curatorGroupLabel ? ` · ${user.curatorGroupLabel}` : ''}
              </p>
            </div>
          </div>
          <ExternalLink className="h-4 w-4 shrink-0 opacity-75" />
        </button>

        <a
          href={user.communityChatLink}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-[68px] items-center justify-between gap-3 rounded-[20px] border border-[#E7DFE2] bg-white px-5 py-4 text-left text-[#111111] transition-colors hover:border-[#F20A83]"
        >
          <div className="flex items-center gap-3.5">
            <Users className="h-5 w-5 shrink-0 text-[#F20A83]" />
            <div>
              <p className="text-sm font-bold">Закрытый чат набора в Telegram</p>
              <p className="text-xs text-[#777174]">138 участниц · поддержка и backstage</p>
            </div>
          </div>
          <ExternalLink className="h-4 w-4 shrink-0 text-[#777174]" />
        </a>
      </div>

      {/* Sub-navigation tabs */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-[#E7DFE2] bg-white p-1.5">
        {[
          { id: 'events' as const, label: 'События' },
          { id: 'community' as const, label: 'Сообщество' },
          { id: 'media' as const, label: 'Записи эфиров и подкасты' },
          { id: 'explore' as const, label: 'Вдохновение' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[42px] flex-1 shrink-0 rounded-xl px-4 text-xs font-bold whitespace-nowrap transition-colors ${
              subTab === t.id
                ? 'bg-[#F20A83] text-white'
                : 'text-[#777174] hover:text-[#111111]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: EVENTS ==================== */}
      {subTab === 'events' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E7DFE2] bg-white px-4 py-3 text-xs text-[#777174]">
            Прямые эфиры и Zoom-разборы проходят на внешней площадке, а их записи загружаются в
            раздел «Записи эфиров и подкасты».
          </div>
          {/* Horizontal date selector from JSON spec */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedEventDay('all')}
              className={`min-h-[48px] shrink-0 rounded-2xl px-4 text-xs font-bold transition-colors ${
                selectedEventDay === 'all'
                  ? 'bg-[#111111] text-white'
                  : 'border border-[#E7DFE2] bg-white text-[#777174]'
              }`}
            >
              Все даты
            </button>
            {CLUB_EVENTS.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => setSelectedEventDay(ev.dayNumber)}
                className={`flex min-h-[48px] min-w-[60px] shrink-0 flex-col items-center justify-center rounded-2xl px-3 transition-colors ${
                  selectedEventDay === ev.dayNumber
                    ? 'bg-[#F20A83] text-white'
                    : 'border border-[#E7DFE2] bg-white text-[#111111]'
                }`}
              >
                <span className="text-[10px] opacity-75">{ev.dayShort}</span>
                <span className="font-mono text-xs font-bold tabular-nums">{ev.dayNumber}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {visibleEvents.map((ev) => {
              const isBooked = bookedEventIds.includes(ev.id);
              const spotsLeft = Math.max(0, ev.spotsTotal - ev.spotsBooked - (isBooked ? 1 : 0));

              return (
                <article
                  key={ev.id}
                  className="flex flex-col overflow-hidden rounded-[22px] border border-[#E7DFE2] bg-white shadow-club-card"
                >
                  <div className="h-36">
                    <EditorialVisual
                      theme={ev.visualTheme}
                      code={`${ev.dateLabel}`}
                      sublabel={ev.time}
                      headline={ev.category}
                      variant="event"
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-xs text-[#777174]">
                        {ev.host} · {ev.format}
                      </p>
                      <h3 className="mt-1 text-base font-bold text-[#111111]">{ev.title}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#777174]">
                        {ev.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#E7DFE2] pt-3.5">
                      <span className="flex items-center gap-1.5 text-xs text-[#777174] tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-[#F20A83]" />
                        {isBooked ? 'Вы записаны' : `Осталось ${spotsLeft} мест`}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleEventBooking(ev.id)}
                        className={`min-h-[42px] rounded-full px-5 text-xs font-bold transition-colors ${
                          isBooked
                            ? 'border border-[#111111] bg-white text-[#111111] hover:bg-[#F7F3F2]'
                            : 'bg-[#F20A83] text-white hover:bg-[#d80774]'
                        }`}
                      >
                        {isBooked ? 'Отменить запись' : 'Записаться'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: COMMUNITY FEED ==================== */}
      {subTab === 'community' && (
        <div className="space-y-5">
          {/* Announcement banner */}
          <div className="rounded-[20px] bg-[#111111] p-5 text-white">
            <p className="font-display text-lg uppercase text-[#F4A6C8]">INSIDE THE CLUB</p>
            <p className="mt-1 text-xs leading-relaxed text-white/80">
              Делись инсайтами после уроков, спрашивай советы по каблукам и поддерживай девочек из
              первого набора.
            </p>
          </div>

          {/* Post composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newPostText.trim()) return;
              onCreatePost(newPostText, newPostCategory);
              setNewPostText('');
            }}
            className="rounded-[20px] border border-[#E7DFE2] bg-white p-4"
          >
            <textarea
              rows={2}
              value={newPostText}
              onChange={(e) => setNewPostText(e.target.value)}
              placeholder="Поделиться прогрессом, мыслью или вопросом с комьюнити..."
              className="w-full rounded-xl bg-[#F7F3F2] p-3 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#F20A83]"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['Практика', 'Вдохновение', 'Backstage'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNewPostCategory(cat)}
                    className={`min-h-[34px] rounded-full px-3 text-xs font-bold transition-colors ${
                      newPostCategory === cat
                        ? 'bg-[#111111] text-white'
                        : 'bg-[#F7F3F2] text-[#777174]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#F20A83] px-5 text-xs font-bold text-white uppercase hover:bg-[#d80774]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Опубликовать</span>
              </button>
            </div>
          </form>

          {/* Feed */}
          <div className="space-y-4">
            {posts.map((post) => {
              const commentsOpen = openCommentsPostId === post.id;
              return (
                <article
                  key={post.id}
                  className="rounded-[20px] border border-[#E7DFE2] bg-white p-5 shadow-club-card"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#111111]">
                        {post.authorName}{' '}
                        <span className="font-normal text-[#777174]">· {post.authorBadge}</span>
                      </p>
                      <p className="text-xs text-[#777174]">
                        {post.category} · {post.publishedAt}
                        {post.isPinned ? ' · Закреплено' : ''}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#111111]">{post.text}</p>

                  {post.visualTheme && (
                    <div className="mt-3.5 h-32 overflow-hidden rounded-2xl">
                      <EditorialVisual
                        theme={post.visualTheme}
                        code={post.category.toUpperCase()}
                        headline={post.visualCaption}
                        variant="moodboard"
                        className="h-full w-full"
                      />
                    </div>
                  )}

                  <div className="mt-4 flex items-center gap-5 border-t border-[#E7DFE2] pt-3 text-xs">
                    <button
                      type="button"
                      onClick={() => onTogglePostLike(post.id)}
                      className={`flex min-h-[36px] items-center gap-1.5 font-bold transition-colors ${
                        post.likedByMe ? 'text-[#F20A83]' : 'text-[#777174] hover:text-[#111111]'
                      }`}
                    >
                      <Heart
                        className="h-4 w-4"
                        fill={post.likedByMe ? 'currentColor' : 'none'}
                      />
                      <span className="tabular-nums">{post.likesCount}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenCommentsPostId(commentsOpen ? null : post.id)
                      }
                      className="flex min-h-[36px] items-center gap-1.5 font-bold text-[#777174] hover:text-[#111111]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span className="tabular-nums">{post.comments.length} комментариев</span>
                    </button>
                  </div>

                  {commentsOpen && (
                    <div className="mt-3 space-y-2.5 border-t border-[#E7DFE2] pt-3">
                      {post.comments.map((c) => (
                        <div key={c.id} className="rounded-xl bg-[#F7F3F2] px-3.5 py-2.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#111111]">
                              {c.authorName}{' '}
                              <span className="font-normal text-[#777174]">({c.role})</span>
                            </span>
                            <span className="text-[11px] text-[#777174]">{c.createdAt}</span>
                          </div>
                          <p className="mt-1 text-[#111111]">{c.text}</p>
                        </div>
                      ))}

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const val = commentDrafts[post.id] || '';
                          if (!val.trim()) return;
                          onAddComment(post.id, val);
                          setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                        }}
                        className="flex items-center gap-2 pt-1"
                      >
                        <input
                          type="text"
                          value={commentDrafts[post.id] || ''}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          placeholder="Написать комментарий..."
                          className="min-h-[40px] flex-1 rounded-full border border-[#E7DFE2] bg-[#F7F3F2] px-4 text-xs text-[#111111] focus:border-[#F20A83] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white hover:bg-[#F20A83]"
                          aria-label="Отправить комментарий"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: PODCASTS, REPLAYS & BONUS ==================== */}
      {subTab === 'media' && (
        <div className="space-y-4">
          <p className="text-xs text-[#777174]">
            Эфиры проходят на внешней площадке (Telegram / Zoom), а записи, подкасты и доп.
            материалы загружаются сюда в библиотеку клуба по мере выхода.
          </p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {CLUB_MEDIA_LIBRARY.map((item) => {
              const isPlaying = playingMediaId === item.id;
              const typeLabel =
                item.type === 'podcast'
                  ? 'Подкаст'
                  : item.type === 'replay'
                  ? 'Запись эфира'
                  : 'Дополнительный урок';

              return (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-[22px] border border-[#E7DFE2] bg-white shadow-club-card"
                >
                  <div className="h-32">
                    <EditorialVisual
                      theme={item.theme}
                      code={typeLabel.toUpperCase()}
                      sublabel={item.duration}
                      headline={item.speaker}
                      variant="media"
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-xs text-[#777174]">
                        {typeLabel} · {item.publishedAt}
                      </p>
                      <h3 className="mt-1 text-base font-bold text-[#111111]">{item.title}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#777174]">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-4 border-t border-[#E7DFE2] pt-3.5">
                      {item.available ? (
                        <button
                          type="button"
                          onClick={() => setPlayingMediaId(isPlaying ? null : item.id)}
                          className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 text-xs font-bold uppercase transition-colors ${
                            isPlaying
                              ? 'bg-[#F20A83] text-white'
                              : 'bg-[#111111] text-white hover:bg-[#F20A83]'
                          }`}
                        >
                          {isPlaying ? (
                            <>
                              <Pause className="h-4 w-4" />
                              <span>Идёт воспроизведение · Пауза</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4" />
                              <span>
                                {item.type === 'podcast' ? 'Слушать подкаст' : 'Смотреть запись'}
                              </span>
                            </>
                          )}
                        </button>
                      ) : (
                        <div className="flex min-h-[44px] items-center justify-center rounded-full bg-[#F7F3F2] text-xs font-semibold text-[#777174]">
                          Скоро появится в медиатеке клуба
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: EXPLORE / EDITORIAL MOODBOARD ==================== */}
      {subTab === 'explore' && (
        <div className="space-y-4">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {MOOD_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setMoodCategory(cat)}
                className={`min-h-[38px] shrink-0 rounded-full px-4 text-xs font-bold transition-colors ${
                  moodCategory === cat
                    ? 'bg-[#F20A83] text-white'
                    : 'border border-[#E7DFE2] bg-white text-[#777174] hover:text-[#111111]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="columns-2 gap-3 space-y-3 sm:columns-3">
            {visibleMoodboard.map((item) => {
              const saved = savedMoodboardIds.includes(item.id);
              const heightClass =
                item.aspect === 'tall'
                  ? 'h-56'
                  : item.aspect === 'wide'
                  ? 'h-40'
                  : 'h-44';

              return (
                <div
                  key={item.id}
                  className="break-inside-avoid overflow-hidden rounded-[18px] border border-[#E7DFE2] bg-white shadow-club-card"
                >
                  <div className={`relative ${heightClass}`}>
                    <EditorialVisual
                      theme={item.theme}
                      code={item.category.toUpperCase()}
                      headline={item.quote || item.title}
                      variant="moodboard"
                      className="h-full w-full"
                    />
                    <button
                      type="button"
                      onClick={() => onToggleMoodboardSaved(item.id)}
                      className={`absolute top-2.5 right-2.5 z-20 flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                        saved
                          ? 'bg-[#F20A83] text-white'
                          : 'bg-[#111111]/65 text-white hover:bg-[#111111]'
                      }`}
                      aria-label={saved ? 'Убрать из избранного' : 'Сохранить референс'}
                    >
                      {saved ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-bold text-[#111111]">{item.title}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#777174]">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
