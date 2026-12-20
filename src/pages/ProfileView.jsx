import {
  Bookmark,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Grid3X3,
  Heart,
  Home,
  Layers,
  LayoutGrid,
  MessageCircle,
  MoreHorizontal,
  Play,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Smile,
  Tv,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isOwnerLoggedIn } from '../data/portfolioStore';
import { extractDriveFileId, getDriveFallbackUrl } from '../services/googleDrive';

const PROFILE_TABS = [
  { id: 'all', label: 'All', icon: LayoutGrid },
  { id: 'posts', label: 'Posts', icon: Grid3X3 },
  { id: 'reels', label: 'Reels', icon: Clapperboard },
];

export default function ProfileView({ data, setData }) {
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState('home');
  const [activeTab, setActiveTab] = useState('all');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [commentText, setCommentText] = useState('');
  const [touchStartX, setTouchStartX] = useState(null);

  const { profile, highlights, posts } = data;
  const loggedIn = isOwnerLoggedIn();

  const visiblePosts =
    activeTab === 'all' ? posts : posts.filter((p) => p.tab === activeTab);
  const selectedIdx = visiblePosts.findIndex((p) => p.id === selectedPostId);
  const selectedPost = selectedIdx >= 0 ? visiblePosts[selectedIdx] : null;

  useEffect(() => {
    if (!selectedPost) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedPostId(null);
      if (e.key === 'ArrowLeft' && selectedIdx > 0) {
        setSelectedPostId(visiblePosts[selectedIdx - 1].id);
        setSlideIdx(0);
      }
      if (e.key === 'ArrowRight' && selectedIdx < visiblePosts.length - 1) {
        setSelectedPostId(visiblePosts[selectedIdx + 1].id);
        setSlideIdx(0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPost, selectedIdx, visiblePosts]);

  const togglePostLike = (postId) => {
    setData((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const liked = !p.liked;
        const baseLikes = p.likes ?? 152;
        return {
          ...p,
          liked,
          likes: liked ? baseLikes + 1 : Math.max(0, baseLikes - 1),
        };
      }),
    }));
  };

  const togglePostSave = (postId) => {
    setData((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, saved: !p.saved } : p
      ),
    }));
  };

  const handleAddComment = (e) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text || !selectedPost) return;
    setData((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === selectedPost.id
          ? {
              ...p,
              comments: [
                ...(p.comments || []),
                {
                  id: Date.now(),
                  username: profile.username,
                  avatar: profile.avatarUrl,
                  text,
                  time: 'just now',
                  likes: 0,
                },
              ],
            }
          : p
      ),
    }));
    setCommentText('');
  };

  const handleTouchStart = (e) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e) => {
    if (touchStartX === null || !selectedPost) return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    setTouchStartX(null);

    if (Math.abs(diff) < 40) return;

    const slides =
      selectedPost.images?.length > 0
        ? selectedPost.images
        : [selectedPost.img];
    const isVideo =
      selectedPost.mediaType === 'video' ||
      selectedPost.tab === 'reels' ||
      selectedPost.tab === 'igtv';

    if (diff > 0) {
      // Swipe Left -> Next slide or Next post
      if (!isVideo && slideIdx < slides.length - 1) {
        setSlideIdx((i) => i + 1);
      } else if (selectedIdx < visiblePosts.length - 1) {
        setSelectedPostId(visiblePosts[selectedIdx + 1].id);
        setSlideIdx(0);
      }
    } else {
      // Swipe Right -> Prev slide or Prev post
      if (!isVideo && slideIdx > 0) {
        setSlideIdx((i) => i - 1);
      } else if (selectedIdx > 0) {
        setSelectedPostId(visiblePosts[selectedIdx - 1].id);
        setSlideIdx(0);
      }
    }
  };

  const goToEdit = () => {
    navigate(loggedIn ? '/edit' : '/login');
  };

  const bgPage = 'bg-[#151517] text-zinc-100';
  const surface = 'bg-[#202024] border-[#2b2b30]';
  const muted = 'text-zinc-400';

  return (
    <div className={`min-h-screen transition-colors duration-200 ${bgPage}`}>
      <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-8">
        {/* Top Bar */}
        <header className="mb-8 flex items-center justify-center">
          {/* Centered Brand */}
          <div className="flex items-center gap-2.5">
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none">
              <defs>
                <linearGradient id="igGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#f59e0b" />
                  <stop offset="50%" stopColor="#ec4899" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
              </defs>
              <rect
                x="2.5"
                y="2.5"
                width="19"
                height="19"
                rx="5.5"
                stroke="url(#igGrad)"
                strokeWidth="2"
              />
              <circle
                cx="12"
                cy="12"
                r="4"
                stroke="url(#igGrad)"
                strokeWidth="2"
              />
              <circle cx="17.2" cy="6.8" r="1.1" fill="url(#igGrad)" />
            </svg>
            <span
              style={{ fontFamily: '"Grand Hotel", cursive' }}
              className="bg-gradient-to-r from-amber-400 via-pink-500 to-purple-500 bg-clip-text text-[28px] leading-none text-transparent"
            >
              Instagram
            </span>
          </div>
        </header>

        {/* Main 2-Column Layout */}
        <div className="mx-auto grid max-w-[1020px] grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Floating Vertical Nav Pill */}
          <aside className="hidden lg:col-span-1 lg:flex lg:items-start lg:justify-center lg:pt-12">
            <nav
              className={`flex flex-col items-center gap-6 rounded-full border px-3 py-5 ${surface}`}
            >
              {[
                { id: 'home', icon: Home, label: 'Home' },
                { id: 'search', icon: Search, label: 'Search' },
                { id: 'reels', icon: Clapperboard, label: 'Reels' },
                { id: 'tv', icon: Tv, label: 'IGTV' },
                { id: 'shop', icon: ShoppingBag, label: 'Shop' },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveNav(item.id)}
                    title={item.label}
                    className={`transition ${
                      active
                        ? 'text-white'
                        : 'text-zinc-500 hover:text-zinc-200'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Center Profile Column */}
          <main className="space-y-6 lg:col-span-11">
            {/* Banner + Overlapping Profile Header Card */}
            <section className={`overflow-hidden rounded-2xl border ${surface}`}>
              {/* Top Banner */}
              <div className="relative h-36 w-full bg-gradient-to-r from-[#211b3b] via-[#2b2250] to-[#32265c] sm:h-44">
                {profile.bannerUrl && (
                  <img
                    src={profile.bannerUrl}
                    alt="Profile banner"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const fallback = getDriveFallbackUrl(profile.bannerUrl);
                      if (fallback && e.currentTarget.src !== fallback) {
                        e.currentTarget.src = fallback;
                      }
                    }}
                    className="h-full w-full object-cover"
                  />
                )}
                <button
                  onClick={goToEdit}
                  className="absolute right-4 top-4 flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/35 px-3 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-xs transition hover:bg-black/55"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>{profile.bannerUrl ? 'Change Banner' : 'Add Banner'}</span>
                </button>
              </div>

              {/* Bottom Profile Strip */}
              <div className="relative flex flex-col justify-between gap-4 px-5 pb-5 pt-3 sm:flex-row sm:items-end">
                <div className="flex items-end gap-4">
                  <div className="relative -mt-12 shrink-0">
                    <img
                      src={profile.avatarUrl}
                      alt={profile.name}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const fallback = getDriveFallbackUrl(profile.avatarUrl);
                        if (fallback && e.currentTarget.src !== fallback) {
                          e.currentTarget.src = fallback;
                        }
                      }}
                      className="h-20 w-20 rounded-full border-4 border-[#202024] object-cover sm:h-24 sm:w-24"
                    />
                    <button
                      onClick={goToEdit}
                      title="Edit Profile Photo"
                      className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border border-zinc-700 bg-[#18181b] text-zinc-200 shadow transition hover:bg-zinc-800"
                    >
                      <Camera className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="min-w-0">
                    <p
                      className={`text-[11px] font-medium uppercase tracking-wider ${muted}`}
                    >
                      @{profile.username} • {profile.role}
                    </p>
                    <h1 className="text-lg font-bold leading-tight">
                      {profile.name}
                    </h1>
                    <p className={`mt-0.5 line-clamp-1 text-xs ${muted}`}>
                      {profile.bio}
                    </p>
                  </div>
                </div>

                <div className="relative flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-zinc-700/70 bg-[#27272c] px-2.5 py-1 text-[11px] font-medium text-zinc-200">
                    Posts: {posts.length}
                  </span>

                  <button
                    onClick={goToEdit}
                    className="ml-1 rounded-lg border border-zinc-600/80 px-3.5 py-1 text-[11px] font-medium text-zinc-100 transition hover:opacity-90"
                  >
                    Edit Profile
                  </button>
                  <button
                    onClick={() => setDropdownOpen((o) => !o)}
                    className="p-1 text-zinc-400 transition hover:text-zinc-100"
                    aria-label="More options"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>

                  {dropdownOpen && (
                    <div
                      className={`absolute right-0 top-9 z-20 w-44 rounded-xl border p-1.5 shadow-xl ${surface}`}
                    >
                      <button
                        onClick={() => {
                          setDropdownOpen(false);
                          goToEdit();
                        }}
                        className="block w-full rounded-lg px-3 py-1.5 text-left text-xs hover:bg-zinc-700/40"
                      >
                        {loggedIn ? 'Open Editor' : 'Owner Login'}
                      </button>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(window.location.href);
                          setDropdownOpen(false);
                        }}
                        className="block w-full rounded-lg px-3 py-1.5 text-left text-xs hover:bg-zinc-700/40"
                      >
                        Share Profile
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Highlights / Stories Row */}
            <section className="flex items-center gap-5 overflow-x-auto pb-1">
              {highlights.map((h) => (
                <button
                  key={h.id}
                  className="flex shrink-0 flex-col items-center gap-1.5"
                >
                  <img
                    src={h.img}
                    alt={h.label}
                    className="h-14 w-14 rounded-full border-2 border-[#2b2b30] object-cover"
                  />
                  <span className={`text-[11px] ${muted}`}>
                    {h.emoji} {h.label}
                  </span>
                </button>
              ))}

              <button
                onClick={goToEdit}
                className="flex shrink-0 flex-col items-center gap-1.5"
              >
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-full border ${surface}`}
                >
                  <Plus className="h-5 w-5 text-zinc-300" />
                </div>
                <span className={`text-[11px] ${muted}`}>New</span>
              </button>
            </section>

            {/* Tabs Bar */}
            <section>
              <div className="flex items-center justify-between border-b border-zinc-800/70 pb-3 sm:justify-start sm:gap-10">
                {PROFILE_TABS.map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setActiveTab(t.id)}
                      className={`flex items-center gap-1.5 text-xs font-medium transition ${
                        active
                          ? 'text-pink-400'
                          : `${muted} hover:text-zinc-200`
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* 4-Column Photo Grid */}
              {visiblePosts.length === 0 ? (
                <div
                  className={`mt-4 rounded-xl border py-14 text-center text-xs ${surface} ${muted}`}
                >
                  No items in {activeTab} yet.
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-3 gap-1.5 sm:grid-cols-4 sm:gap-3">
                  {visiblePosts.map((post) => {
                    const isVideo =
                      post.mediaType === 'video' ||
                      post.tab === 'reels' ||
                      post.tab === 'igtv';
                    const driveId = extractDriveFileId(post.img);

                    const isMulti = (post.images?.length || 0) > 1;

                    return (
                      <button
                        key={post.id}
                        onClick={() => {
                          setSelectedPostId(post.id);
                          setSlideIdx(0);
                        }}
                        className="group relative aspect-square overflow-hidden rounded-xl bg-zinc-900 text-left"
                      >
                        {isVideo ? (
                          driveId ? (
                            <img
                              src={`https://drive.google.com/thumbnail?id=${driveId}&sz=w800`}
                              alt={post.caption || 'Reel'}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <video
                              src={post.img}
                              muted
                              playsInline
                              preload="metadata"
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          )
                        ) : (
                          <img
                            src={post.img}
                            alt={post.caption || 'Post'}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              const fallback = getDriveFallbackUrl(post.img);
                              if (fallback && e.currentTarget.src !== fallback) {
                                e.currentTarget.src = fallback;
                              }
                            }}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        )}
                        {isVideo ? (
                          <span className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-xs">
                            <Play className="ml-0.5 h-3.5 w-3.5 fill-white" />
                          </span>
                        ) : isMulti ? (
                          <span className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-xs">
                            <Layers className="h-3.5 w-3.5" />
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </main>
        </div>
      </div>

      {/* Instagram-Style Post Pop-Up Modal */}
      {selectedPost && (
        <div
          onClick={() => setSelectedPostId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          {/* Top-right Close Button */}
          <button
            onClick={() => setSelectedPostId(null)}
            className="fixed right-5 top-5 z-50 rounded-full p-2 text-zinc-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Close post"
          >
            <X className="h-6 w-6" />
          </button>

          {/* Previous Post Arrow */}
          {selectedIdx > 0 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedPostId(visiblePosts[selectedIdx - 1].id);
                setSlideIdx(0);
              }}
              className="fixed left-2 top-1/2 z-50 flex -translate-y-1/2 rounded-full bg-white/90 p-1.5 text-zinc-900 shadow-lg transition hover:scale-105 sm:left-4 sm:p-2"
              aria-label="Previous post"
            >
              <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          )}

          {/* Next Post Arrow */}
          {selectedIdx < visiblePosts.length - 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedPostId(visiblePosts[selectedIdx + 1].id);
                setSlideIdx(0);
              }}
              className="fixed right-2 top-1/2 z-50 flex -translate-y-1/2 rounded-full bg-white/90 p-1.5 text-zinc-900 shadow-lg transition hover:scale-105 sm:right-4 sm:p-2"
              aria-label="Next post"
            >
              <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          )}

          {/* Split Modal Container */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="grid max-h-[90vh] w-full max-w-5xl grid-cols-1 overflow-hidden rounded-xl border border-zinc-800 bg-[#18181b] text-zinc-100 shadow-2xl md:grid-cols-12"
          >
            {/* Left Media Pane */}
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative flex touch-pan-y items-center justify-center bg-black md:col-span-7"
            >
              {selectedPost.mediaType === 'video' ||
              selectedPost.tab === 'reels' ||
              selectedPost.tab === 'igtv' ? (
                extractDriveFileId(selectedPost.img) ? (
                  <div className="flex h-[55vh] w-full flex-col md:h-[85vh]">
                    <iframe
                      src={`https://drive.google.com/file/d/${extractDriveFileId(selectedPost.img)}/preview`}
                      title={selectedPost.caption || 'Reel Video'}
                      className="w-full flex-1"
                      allow="autoplay; encrypted-media"
                      allowFullScreen
                    />
                    <a
                      href={`https://drive.google.com/file/d/${extractDriveFileId(selectedPost.img)}/view`}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-zinc-900 py-1.5 text-center text-[11px] text-cyan-400 hover:underline"
                    >
                      Processing or blocked? Open video in Google Drive ↗
                    </a>
                  </div>
                ) : (
                  <video
                    src={selectedPost.img}
                    controls
                    autoPlay
                    playsInline
                    className="max-h-[55vh] w-full md:max-h-[88vh]"
                  />
                )
              ) : (() => {
                const slides =
                  selectedPost.images?.length > 0
                    ? selectedPost.images
                    : [selectedPost.img];
                const currentImg = slides[slideIdx] || slides[0];

                return (
                  <div className="relative flex h-full w-full items-center justify-center">
                    <img
                      src={currentImg}
                      alt={selectedPost.caption || 'Post'}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const fallback = getDriveFallbackUrl(currentImg);
                        if (fallback && e.currentTarget.src !== fallback) {
                          e.currentTarget.src = fallback;
                        }
                      }}
                      className="max-h-[55vh] w-full object-contain md:max-h-[88vh]"
                    />

                    {slides.length > 1 && (
                      <>
                        {slideIdx > 0 && (
                          <button
                            onClick={() => setSlideIdx((i) => i - 1)}
                            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/65 p-1.5 text-white hover:bg-black/85"
                            aria-label="Previous slide"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                        )}
                        {slideIdx < slides.length - 1 && (
                          <button
                            onClick={() => setSlideIdx((i) => i + 1)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/65 p-1.5 text-white hover:bg-black/85"
                            aria-label="Next slide"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        )}
                        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                          {slides.map((_, idx) => (
                            <button
                              key={idx}
                              onClick={() => setSlideIdx(idx)}
                              className={`h-1.5 rounded-full transition ${
                                idx === slideIdx
                                  ? 'w-4 bg-white'
                                  : 'w-1.5 bg-white/45'
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Right Details & Comments Pane */}
            <div className="flex max-h-[88vh] flex-col border-t border-zinc-800 bg-[#18181b] md:col-span-5 md:border-l md:border-t-0">
              {/* Author Header */}
              <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <img
                    src={profile.avatarUrl}
                    alt={profile.username}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-full object-cover"
                  />
                  <span className="text-xs font-semibold">
                    {profile.username}
                  </span>
                </div>
                <button
                  onClick={goToEdit}
                  className="text-zinc-400 hover:text-zinc-100"
                  title="Edit post"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>

              {/* Caption + Comments List */}
              <div className="flex-1 space-y-4 overflow-y-auto p-4">
                {/* Author Caption */}
                <div className="flex gap-3">
                  <img
                    src={profile.avatarUrl}
                    alt={profile.username}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 shrink-0 rounded-full object-cover"
                  />
                  <div className="text-xs leading-relaxed">
                    <span className="mr-1.5 font-semibold">
                      {profile.username}
                    </span>
                    <span className="text-zinc-300">
                      {selectedPost.caption || profile.bio}
                    </span>
                    <p className="mt-1 text-[11px] text-zinc-500">1w</p>
                  </div>
                </div>

                {/* Comments */}
                {(selectedPost.comments || []).map((c) => (
                  <div
                    key={c.id}
                    className="flex items-start justify-between gap-2"
                  >
                    <div className="flex gap-3">
                      <img
                        src={c.avatar}
                        alt={c.username}
                        className="h-8 w-8 shrink-0 rounded-full object-cover"
                      />
                      <div className="text-xs">
                        <span className="mr-1.5 font-semibold">
                          {c.username}
                        </span>
                        <span className="text-zinc-300">{c.text}</span>
                        <div className="mt-1 flex items-center gap-3 text-[11px] text-zinc-500">
                          <span>{c.time}</span>
                          <span>{c.likes} likes</span>
                          <button className="hover:text-zinc-300">Reply</button>
                        </div>
                      </div>
                    </div>
                    <Heart className="mt-1 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                  </div>
                ))}
              </div>

              {/* Bottom Actions & Comment Input */}
              <div className="border-t border-zinc-800">
                <div className="px-4 py-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => togglePostLike(selectedPost.id)}
                        className="transition hover:opacity-80"
                        aria-label="Like"
                      >
                        <Heart
                          className={`h-6 w-6 ${
                            selectedPost.liked
                              ? 'fill-rose-500 text-rose-500'
                              : 'text-zinc-200'
                          }`}
                        />
                      </button>
                      <MessageCircle className="h-6 w-6 text-zinc-200" />
                      <button
                        onClick={() =>
                          navigator.clipboard?.writeText(window.location.href)
                        }
                        aria-label="Share"
                      >
                        <Send className="h-6 w-6 text-zinc-200" />
                      </button>
                    </div>
                    <button
                      onClick={() => togglePostSave(selectedPost.id)}
                      aria-label="Save"
                    >
                      <Bookmark
                        className={`h-6 w-6 ${
                          selectedPost.saved
                            ? 'fill-zinc-100 text-zinc-100'
                            : 'text-zinc-200'
                        }`}
                      />
                    </button>
                  </div>

                  <p className="mt-2.5 text-xs font-semibold">
                    {(selectedPost.likes ?? 152).toLocaleString()} likes
                  </p>
                  <p className="mt-0.5 text-[10px] uppercase tracking-wide text-zinc-500">
                    December 19, 2026
                  </p>
                </div>

                <form
                  onSubmit={handleAddComment}
                  className="flex items-center gap-3 border-t border-zinc-800 px-4 py-2.5"
                >
                  <Smile className="h-5 w-5 shrink-0 text-zinc-400" />
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add a comment..."
                    className="flex-1 bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!commentText.trim()}
                    className="text-xs font-semibold text-sky-400 disabled:opacity-40"
                  >
                    Post
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
