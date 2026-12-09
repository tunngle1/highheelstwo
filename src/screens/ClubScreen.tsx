import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Send,
  Users,
} from 'lucide-react';
import { CLUB_EVENTS, CLUB_MEDIA_LIBRARY } from '../data/clubContent';
import { MemberState } from '../types/club';

interface ClubScreenProps {
  state: MemberState;
  initialSubTab?: 'events' | 'community' | 'media';
  onToggleEventBooking: (eventId: string) => void;
  onTogglePostLike: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onCreatePost: (text: string, category: 'Практика' | 'Вдохновение' | 'Backstage') => void;
  onToggleMoodboardSaved?: (itemId: string) => void;
  onOpenCuratorChat: () => void;
}

export const ClubScreen: React.FC<ClubScreenProps> = ({
  state,
  initialSubTab = 'community',
  onToggleEventBooking,
  onTogglePostLike,
  onAddComment,
  onCreatePost,
  onOpenCuratorChat,
}) => {
  const [subTab, setSubTab] = useState<'events' | 'community' | 'media'>(initialSubTab);

  React.useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const [selectedEventDay, setSelectedEventDay] = useState<string>('all');
  const [playingMediaId, setPlayingMediaId] = useState<string | null>(null);
  const [newPostText, setNewPostText] = useState('');
  const [newPostCategory, setNewPostCategory] = useState<'Практика' | 'Вдохновение' | 'Backstage'>(
    'Практика'
  );
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>('post-1');

  const { user, bookedEventIds, posts } = state;
  if (!user) return null;

  const visibleEvents =
    selectedEventDay === 'all'
      ? CLUB_EVENTS
      : CLUB_EVENTS.filter((e) => e.dayNumber === selectedEventDay);

  return (
    <div className="space-y-5 pb-8">
      {/* Header matching .mp4 / Mockup #1 */}
      <div>
        <p className="font-mono text-[10px] font-bold tracking-[0.12em] text-[#6F686C] uppercase">
          GIRLS SUPPORT GIRLS · НАБОР #1 · 150 УЧАСТНИЦ
        </p>
        <h1 className="font-display mt-1 text-3xl uppercase text-[#111111] sm:text-4xl">
          КЛУБ И КОМЬЮНИТИ
        </h1>
      </div>

      {/* Direct bridges to Curator Chat & Telegram Cohort Chat */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={onOpenCuratorChat}
          className="flex min-h-[60px] items-center justify-between gap-3 rounded-[18px] bg-[#111111] px-4 py-3 text-left text-white transition-colors hover:bg-[#E91E78]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <MessageCircle className="h-5 w-5 shrink-0 text-[#FCD6E7]" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold sm:text-sm">Чат с куратором</p>
              <p className="truncate text-[11px] text-white/75">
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
          className="hhc-card flex min-h-[60px] items-center justify-between gap-3 px-4 py-3 text-left text-[#111111] transition-colors hover:border-[#E91E78]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Users className="h-5 w-5 shrink-0 text-[#E91E78]" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold sm:text-sm">Закрытый чат в Telegram</p>
              <p className="truncate text-[11px] text-[#6F686C]">138 участниц · поддержка и backstage</p>
            </div>
          </div>
          <ExternalLink className="h-4 w-4 shrink-0 text-[#6F686C]" />
        </a>
      </div>

      {/* Clean 3-tab Switcher */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[#EAE3E6] bg-white p-1">
        {[
          { id: 'community' as const, label: 'Лента' },
          { id: 'events' as const, label: 'События' },
          { id: 'media' as const, label: 'Записи' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[40px] rounded-xl px-2 text-xs font-bold transition-colors ${
              subTab === t.id
                ? 'bg-[#111111] text-white'
                : 'text-[#6F686C] hover:text-[#111111]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: COMMUNITY FEED ==================== */}
      {subTab === 'community' && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-[22px] bg-[#111111] text-white shadow-club-card">
            <div className="relative h-36">
              <img
                src="/assets/club/card_community.jpg"
                alt="Репетиция к шоу"
                className="h-full w-full object-cover grayscale contrast-125 opacity-75"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/40 to-transparent" />
              <span className="absolute top-3 left-3 rounded-lg bg-[#E91E78] px-2.5 py-1 font-display text-sm uppercase text-white">
                BACKSTAGE
              </span>
              <div className="absolute bottom-3 left-4 right-4">
                <p className="font-display text-2xl uppercase text-white">ТАНЦУЕМ ГРОМЧЕ СЛОВ</p>
                <p className="text-[11px] text-white/80">
                  Поддержка без конкуренции: делись мыслями и первыми победами на каблуках.
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newPostText.trim()) return;
              onCreatePost(newPostText, newPostCategory);
              setNewPostText('');
            }}
            className="hhc-card p-4"
          >
            <textarea
              rows={2}
              value={newPostText}
              onChange={(e) => setNewPostText(e.target.value)}
              placeholder="Поделиться прогрессом или вопросом с клубом..."
              className="w-full rounded-xl bg-[#FAF8F6] p-3 text-xs text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#E91E78]"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['Практика', 'Вдохновение', 'Backstage'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNewPostCategory(cat)}
                    className={`min-h-[32px] rounded-full px-3 text-[11px] font-bold transition-colors ${
                      newPostCategory === cat
                        ? 'bg-[#111111] text-white'
                        : 'bg-[#FAF8F6] text-[#6F686C]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#E91E78] px-4 text-xs font-bold text-white uppercase hover:bg-[#c91666]"
              >
                <Send className="h-3 w-3" />
                <span>Пост</span>
              </button>
            </div>
          </form>

          <div className="space-y-3.5">
            {posts.map((post) => {
              const commentsOpen = openCommentsPostId === post.id;
              return (
                <article key={post.id} className="hhc-card p-4 shadow-club-card">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-[#111111]">
                        {post.authorName}{' '}
                        <span className="font-medium text-[#6F686C]">· {post.authorBadge}</span>
                      </p>
                      <p className="text-[11px] text-[#6F686C]">
                        {post.category} · {post.publishedAt}
                        {post.isPinned ? ' · Закреплено' : ''}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#111111] sm:text-sm">
                    {post.text}
                  </p>

                  <div className="mt-3 flex items-center gap-5 border-t border-[#EAE3E6] pt-2.5 text-xs">
                    <button
                      type="button"
                      onClick={() => onTogglePostLike(post.id)}
                      className={`flex min-h-[34px] items-center gap-1.5 font-bold ${
                        post.likedByMe ? 'text-[#E91E78]' : 'text-[#6F686C]'
                      }`}
                    >
                      <Heart className="h-4 w-4" fill={post.likedByMe ? 'currentColor' : 'none'} />
                      <span className="tabular-nums">{post.likesCount}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOpenCommentsPostId(commentsOpen ? null : post.id)}
                      className="flex min-h-[34px] items-center gap-1.5 font-bold text-[#6F686C]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span className="tabular-nums">{post.comments.length} комментариев</span>
                    </button>
                  </div>

                  {commentsOpen && (
                    <div className="mt-3 space-y-2 border-t border-[#EAE3E6] pt-3">
                      {post.comments.map((c) => (
                        <div key={c.id} className="rounded-xl bg-[#FAF8F6] px-3 py-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#111111]">
                              {c.authorName} <span className="font-normal text-[#6F686C]">({c.role})</span>
                            </span>
                            <span className="text-[10.5px] text-[#6F686C]">{c.createdAt}</span>
                          </div>
                          <p className="mt-0.5 text-[#111111]">{c.text}</p>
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
                          className="min-h-[38px] flex-1 rounded-full border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 text-xs text-[#111111]"
                        />
                        <button
                          type="submit"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white hover:bg-[#E91E78]"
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

      {/* ==================== TAB 2: EVENTS ==================== */}
      {subTab === 'events' && (
        <div className="space-y-4">
          <div className="pink-tape px-4 py-3 text-xs font-semibold text-[#111111]">
            Ближайшие события клуба · Эфиры проходят на внешней площадке, а записи публикуются в
            разделе «Записи».
          </div>

          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedEventDay('all')}
              className={`min-h-[44px] shrink-0 rounded-2xl px-4 text-xs font-bold ${
                selectedEventDay === 'all'
                  ? 'bg-[#111111] text-white'
                  : 'border border-[#EAE3E6] bg-white text-[#6F686C]'
              }`}
            >
              Все даты
            </button>
            {CLUB_EVENTS.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => setSelectedEventDay(ev.dayNumber)}
                className={`flex min-h-[44px] min-w-[56px] shrink-0 flex-col items-center justify-center rounded-2xl px-3 ${
                  selectedEventDay === ev.dayNumber
                    ? 'bg-[#E91E78] text-white'
                    : 'border border-[#EAE3E6] bg-white text-[#111111]'
                }`}
              >
                <span className="text-[9.5px] opacity-75">{ev.monthShort || ev.dayShort}</span>
                <span className="font-mono text-xs font-bold tabular-nums">{ev.dayNumber}</span>
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {visibleEvents.map((ev) => {
              const isBooked = bookedEventIds.includes(ev.id);
              const spotsLeft = Math.max(0, ev.spotsTotal - ev.spotsBooked - (isBooked ? 1 : 0));

              return (
                <article key={ev.id} className="hhc-card p-4 shadow-club-card">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#E91E78] text-white">
                      <span className="text-[9px] font-bold uppercase opacity-90">
                        {ev.monthShort || 'ДЕК'}
                      </span>
                      <span className="font-mono text-sm font-bold leading-none tabular-nums">
                        {ev.dayNumber}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[10.5px] font-bold text-[#E91E78] uppercase">
                        {ev.category} · {ev.time}
                      </p>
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
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: RECORDINGS & PODCASTS ==================== */}
      {subTab === 'media' && (
        <div className="space-y-3">
          <p className="text-xs text-[#6F686C]">
            Записи проведённых эфиров, разборы и подкасты клуба загружаются сюда без встроенных стримов.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CLUB_MEDIA_LIBRARY.map((item) => {
              const isPlaying = playingMediaId === item.id;
              const typeLabel =
                item.type === 'podcast'
                  ? 'Подкаст'
                  : item.type === 'replay'
                  ? 'Запись эфира'
                  : 'Доп. материал';

              return (
                <article key={item.id} className="hhc-card flex flex-col justify-between p-4 shadow-club-card">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#FCD6E7] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#111111] uppercase">
                        {typeLabel}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#6F686C]">
                        {item.duration}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-sm font-extrabold text-[#111111]">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#6F686C]">{item.description}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#EAE3E6]">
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
        </div>
      )}
    </div>
  );
};
