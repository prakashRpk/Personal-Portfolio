import {
  Camera,
  ExternalLink,
  LogOut,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { isOwnerLoggedIn, setOwnerLoggedIn } from '../data/portfolioStore';

export default function OwnerEdit({ data, setData }) {
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState(data.profile);
  const [newPost, setNewPost] = useState({
    tab: 'posts',
    caption: '',
    img: '',
  });
  const [toast, setToast] = useState('');

  if (!isOwnerLoggedIn()) {
    return <Navigate to="/login" replace />;
  }

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const handleFileToDataUrl = (file, cb) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setData((prev) => ({
      ...prev,
      profile: profileForm,
    }));
    notify('Profile updated');
  };

  const handleAddPost = (e) => {
    e.preventDefault();
    if (!newPost.img.trim()) return;
    const created = {
      id: Date.now(),
      tab: newPost.tab,
      caption: newPost.caption.trim(),
      img: newPost.img.trim(),
    };
    setData((prev) => ({
      ...prev,
      posts: [created, ...prev.posts],
    }));
    setNewPost({ tab: 'posts', caption: '', img: '' });
    notify('Post added to profile');
  };

  const handleDeletePost = (id) => {
    setData((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== id),
    }));
    notify('Post removed');
  };

  const handleLogout = () => {
    setOwnerLoggedIn(false);
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#151517] px-4 py-8 text-zinc-100 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2b2b30] bg-[#202024] px-5 py-3.5">
          <div>
            <h1 className="text-base font-bold">Owner Studio</h1>
            <p className="text-xs text-zinc-400">
              Edit your profile card and manage posts
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#18181b] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View Profile
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Edit Profile Form */}
          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-2xl border border-[#2b2b30] bg-[#202024] p-5 lg:col-span-6"
          >
            <h2 className="text-sm font-semibold">Edit Profile</h2>

            {/* Banner Upload / URL */}
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Banner Image
              </label>
              <div className="relative h-24 overflow-hidden rounded-xl bg-gradient-to-r from-[#211b3b] via-[#2b2250] to-[#32265c]">
                {profileForm.bannerUrl && (
                  <img
                    src={profileForm.bannerUrl}
                    alt="Banner preview"
                    className="h-full w-full object-cover"
                  />
                )}
                <label className="absolute right-2.5 top-2.5 flex cursor-pointer items-center gap-1 rounded-lg bg-black/50 px-2.5 py-1 text-[11px] text-white">
                  <Camera className="h-3 w-3" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handleFileToDataUrl(e.target.files?.[0], (url) =>
                        setProfileForm({ ...profileForm, bannerUrl: url })
                      )
                    }
                    className="hidden"
                  />
                </label>
              </div>
              <input
                type="url"
                value={profileForm.bannerUrl}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, bannerUrl: e.target.value })
                }
                placeholder="Or paste banner image URL..."
                className="mt-2 w-full rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
              />
            </div>

            {/* Avatar Upload / URL */}
            <div className="flex items-center gap-3">
              <img
                src={profileForm.avatarUrl}
                alt="Avatar"
                className="h-14 w-14 rounded-full object-cover ring-2 ring-zinc-700"
              />
              <div className="flex-1 space-y-1.5">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#151517] px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800">
                  <Camera className="h-3.5 w-3.5" />
                  Upload Avatar
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handleFileToDataUrl(e.target.files?.[0], (url) =>
                        setProfileForm({ ...profileForm, avatarUrl: url })
                      )
                    }
                    className="hidden"
                  />
                </label>
                <input
                  type="url"
                  value={profileForm.avatarUrl}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      avatarUrl: e.target.value,
                    })
                  }
                  placeholder="Avatar URL..."
                  className="w-full rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-1.5 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Name</label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, name: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Username
                </label>
                <input
                  type="text"
                  value={profileForm.username}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, username: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Role / Title
              </label>
              <input
                type="text"
                value={profileForm.role}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, role: e.target.value })
                }
                className="w-full rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Bio</label>
              <textarea
                rows={2}
                value={profileForm.bio}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, bio: e.target.value })
                }
                className="w-full rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-purple-600 py-2.5 text-xs font-semibold text-white transition hover:bg-purple-500"
            >
              Save Profile Changes
            </button>
          </form>

          {/* Add Post Form */}
          <form
            onSubmit={handleAddPost}
            className="space-y-4 rounded-2xl border border-[#2b2b30] bg-[#202024] p-5 lg:col-span-6"
          >
            <h2 className="text-sm font-semibold">Add New Post</h2>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Category Tab
              </label>
              <select
                value={newPost.tab}
                onChange={(e) =>
                  setNewPost({ ...newPost, tab: e.target.value })
                }
                className="w-full rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
              >
                <option value="posts">Posts</option>
                <option value="reels">Reels</option>
                <option value="igtv">IGTV</option>
                <option value="tags">Tags</option>
                <option value="saved">Saved</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Post Image (Upload or URL)
              </label>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#151517] px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800">
                  <Camera className="h-3.5 w-3.5" />
                  Upload File
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      handleFileToDataUrl(e.target.files?.[0], (url) =>
                        setNewPost({ ...newPost, img: url })
                      )
                    }
                    className="hidden"
                  />
                </label>
                <input
                  type="url"
                  value={newPost.img}
                  onChange={(e) =>
                    setNewPost({ ...newPost, img: e.target.value })
                  }
                  placeholder="Or paste image URL..."
                  className="flex-1 rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
                />
              </div>
              {newPost.img && (
                <img
                  src={newPost.img}
                  alt="Preview"
                  className="mt-3 h-36 w-full rounded-xl object-cover"
                />
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Caption (optional)
              </label>
              <input
                type="text"
                value={newPost.caption}
                onChange={(e) =>
                  setNewPost({ ...newPost, caption: e.target.value })
                }
                placeholder="Write a short caption..."
                className="w-full rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-100 py-2.5 text-xs font-semibold text-zinc-900 transition hover:bg-white"
            >
              <Plus className="h-4 w-4" />
              Publish Post
            </button>
          </form>
        </div>

        {/* Manage Existing Posts */}
        <section className="rounded-2xl border border-[#2b2b30] bg-[#202024] p-5">
          <h2 className="mb-4 text-sm font-semibold">
            Published Posts ({data.posts.length})
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {data.posts.map((post) => (
              <div
                key={post.id}
                className="group relative aspect-square overflow-hidden rounded-xl bg-zinc-900"
              >
                <img
                  src={post.img}
                  alt={post.caption || 'Post'}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] capitalize text-zinc-200">
                  {post.tab}
                </span>
                <button
                  onClick={() => handleDeletePost(post.id)}
                  title="Delete post"
                  className="absolute right-1.5 top-1.5 rounded-lg bg-black/75 p-1.5 text-rose-400 opacity-0 transition group-hover:opacity-100 hover:bg-rose-600 hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-purple-500/30 bg-[#202024] px-4 py-2 text-xs font-medium text-zinc-100 shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
