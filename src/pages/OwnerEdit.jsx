import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Edit3,
  ExternalLink,
  Film,
  Images,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { isOwnerLoggedIn, setOwnerLoggedIn } from '../data/portfolioStore';
import {
  extractDriveFileId,
  getDriveFallbackUrl,
  getStoredDriveToken,
  getStoredGoogleClientId,
  listDrivePortfolioMedia,
  normalizeDriveImageUrl,
  requestDriveAccessToken,
  saveDriveToken,
  saveGoogleClientId,
  uploadImageToGoogleDrive,
} from '../services/googleDrive';

function ImageOrderList({ images, onChange }) {
  const [dragIdx, setDragIdx] = useState(null);

  if (!images || images.length === 0) return null;

  const moveImage = (from, to) => {
    if (to < 0 || to >= images.length || from === to) return;
    const next = [...images];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div className="mt-3 flex flex-wrap gap-2.5">
      {images.map((url, idx) => (
        <div
          key={`${idx}-${url.slice(0, 24)}`}
          draggable
          onDragStart={() => setDragIdx(idx)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (dragIdx !== null) moveImage(dragIdx, idx);
            setDragIdx(null);
          }}
          className="group relative h-20 w-20 cursor-grab overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 active:cursor-grabbing"
          title="Drag or use arrows to reorder"
        >
          <img
            src={url}
            alt={`Slide ${idx + 1}`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />

          <span className="absolute left-1 top-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-zinc-200">
            {idx === 0 ? 'Cover' : idx + 1}
          </span>

          <button
            type="button"
            onClick={() => onChange(images.filter((_, i) => i !== idx))}
            className="absolute right-1 top-1 rounded-full bg-black/75 p-0.5 text-white hover:bg-rose-600"
            title="Remove"
          >
            <X className="h-3 w-3" />
          </button>

          {images.length > 1 && (
            <div className="absolute inset-x-1 bottom-1 flex justify-between opacity-0 transition group-hover:opacity-100">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveImage(idx, idx - 1)}
                className="rounded bg-black/80 p-0.5 text-white disabled:opacity-30"
                title="Move left"
              >
                <ChevronLeft className="h-3 w-3" />
              </button>
              <button
                type="button"
                disabled={idx === images.length - 1}
                onClick={() => moveImage(idx, idx + 1)}
                className="rounded bg-black/80 p-0.5 text-white disabled:opacity-30"
                title="Move right"
              >
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function OwnerEdit({ data, setData }) {
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState(data.profile);
  const [newPost, setNewPost] = useState({
    tab: 'posts',
    caption: '',
    img: '',
    images: [],
  });
  const [editingPost, setEditingPost] = useState(null);
  const [toast, setToast] = useState('');

  const [clientId, setClientId] = useState(() => getStoredGoogleClientId());
  const [driveToken, setDriveToken] = useState(() => getStoredDriveToken());
  const [uploadingField, setUploadingField] = useState('');

  // Gallery Picker Modal State
  const [galleryTarget, setGalleryTarget] = useState(null); // 'banner' | 'avatar' | 'newPost' | 'editPost'
  const [galleryTab, setGalleryTab] = useState('drive'); // 'drive' | 'portfolio'
  const [driveItems, setDriveItems] = useState([]);
  const [loadingDrive, setLoadingDrive] = useState(false);

  if (!isOwnerLoggedIn()) {
    return <Navigate to="/login" replace />;
  }

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleConnectDrive = async () => {
    try {
      saveGoogleClientId(clientId);
      const token = await requestDriveAccessToken(clientId.trim());
      setDriveToken(token);
      notify('Google Drive connected!');
    } catch (err) {
      notify(err.message || 'Failed to connect Google Drive');
    }
  };

  const fetchDriveGallery = async (tokenOverride = driveToken) => {
    if (!tokenOverride) return;
    try {
      setLoadingDrive(true);
      const items = await listDrivePortfolioMedia(tokenOverride);
      setDriveItems(items);
    } catch (err) {
      if (!getStoredDriveToken()) setDriveToken('');
      notify(err.message || 'Could not load Drive gallery');
    } finally {
      setLoadingDrive(false);
    }
  };

  const openGalleryPicker = (target) => {
    setGalleryTarget(target);
    if (driveToken) {
      setGalleryTab('drive');
      fetchDriveGallery(driveToken);
    } else {
      setGalleryTab('portfolio');
    }
  };

  const handleSelectFromGallery = (itemUrl) => {
    if (galleryTarget === 'banner') {
      setProfileForm((prev) => ({ ...prev, bannerUrl: itemUrl }));
      notify('Banner selected from gallery');
    } else if (galleryTarget === 'avatar') {
      setProfileForm((prev) => ({ ...prev, avatarUrl: itemUrl }));
      notify('Profile photo selected from gallery');
    } else if (galleryTarget === 'newPost') {
      const isVideoTab = newPost.tab === 'reels' || newPost.tab === 'igtv';
      if (isVideoTab) {
        setNewPost((prev) => ({ ...prev, img: itemUrl }));
      } else {
        setNewPost((prev) => ({
          ...prev,
          images: [...prev.images, itemUrl],
        }));
      }
      notify('Added from gallery');
    } else if (galleryTarget === 'editPost' && editingPost) {
      const isVideoTab =
        editingPost.tab === 'reels' || editingPost.tab === 'igtv';
      if (isVideoTab) {
        setEditingPost((prev) => ({ ...prev, img: itemUrl }));
      } else {
        setEditingPost((prev) => ({
          ...prev,
          images: [...(prev.images || []), itemUrl],
        }));
      }
      notify('Added to post from gallery');
    }
    setGalleryTarget(null);
  };

  const handleImageUpload = async (file, fieldKey, onSuccess) => {
    if (!file) return;

      if (driveToken) {
      try {
        setUploadingField(fieldKey);
        const driveUrl = await uploadImageToGoogleDrive(file, driveToken);
        onSuccess(driveUrl);
        notify('Uploaded to Google Drive (Personal Portfolio folder)!');
      } catch (err) {
        if (!getStoredDriveToken()) setDriveToken('');
        notify(err.message || 'Google Drive upload failed');
      } finally {
        setUploadingField('');
      }
      return;
    }

    // Fallback to local preview if Drive is not connected
    if (file.type?.startsWith('video/')) {
      const blobUrl = URL.createObjectURL(file);
      onSuccess(blobUrl);
      notify('Local video preview ready (connect Google Drive to save permanently)');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      onSuccess(String(reader.result));
      notify('Saved locally (connect Google Drive above for Drive storage)');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const cleaned = {
      ...profileForm,
      bannerUrl: normalizeDriveImageUrl(profileForm.bannerUrl),
      avatarUrl: normalizeDriveImageUrl(profileForm.avatarUrl),
    };
    setProfileForm(cleaned);
    setData((prev) => ({
      ...prev,
      profile: cleaned,
    }));
    notify('Profile updated');
  };

  const handleMultiImageUpload = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const uploadedUrls = [];
    for (const file of files) {
      if (driveToken) {
        try {
          setUploadingField('post');
          const driveUrl = await uploadImageToGoogleDrive(file, driveToken);
          uploadedUrls.push(driveUrl);
        } catch (err) {
          if (!getStoredDriveToken()) setDriveToken('');
          notify(err.message || 'Google Drive upload failed');
        }
      } else {
        const dataUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.readAsDataURL(file);
        });
        uploadedUrls.push(dataUrl);
      }
    }
    setUploadingField('');
    if (uploadedUrls.length > 0) {
      setNewPost((prev) => ({
        ...prev,
        images: [...prev.images, ...uploadedUrls],
      }));
      notify(
        driveToken
          ? `Uploaded ${uploadedUrls.length} image(s) to Google Drive!`
          : `Added ${uploadedUrls.length} local image(s)`
      );
    }
  };

  const handleAddImageUrlToPost = () => {
    const clean = normalizeDriveImageUrl(newPost.img);
    if (!clean) return;
    setNewPost((prev) => ({
      ...prev,
      img: '',
      images: [...prev.images, clean],
    }));
  };

  const handleAddPost = (e) => {
    e.preventDefault();
    const isVideoTab = newPost.tab === 'reels' || newPost.tab === 'igtv';

    if (isVideoTab) {
      const rawUrl = newPost.img.trim();
      if (!rawUrl) return;
      const created = {
        id: Date.now(),
        tab: newPost.tab,
        mediaType: 'video',
        caption: newPost.caption.trim(),
        img: rawUrl,
      };
      setData((prev) => ({
        ...prev,
        posts: [created, ...prev.posts],
      }));
      setNewPost({ tab: newPost.tab, caption: '', img: '', images: [] });
      notify('Reel published to /');
      return;
    }

    const extraUrl = newPost.img.trim()
      ? [normalizeDriveImageUrl(newPost.img)]
      : [];
    const allImages = [...newPost.images, ...extraUrl].filter(Boolean);
    if (allImages.length === 0) return;

    const created = {
      id: Date.now(),
      tab: newPost.tab,
      mediaType: 'image',
      caption: newPost.caption.trim(),
      img: allImages[0],
      images: allImages,
    };
    setData((prev) => ({
      ...prev,
      posts: [created, ...prev.posts],
    }));
    setNewPost({ tab: newPost.tab, caption: '', img: '', images: [] });
    notify(`Post published (${allImages.length} image${allImages.length > 1 ? 's' : ''})`);
  };

  const handleDeletePost = (id) => {
    setData((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== id),
    }));
    notify('Post removed');
  };

  const openEditPost = (post) => {
    const isVideo =
      post.mediaType === 'video' || post.tab === 'reels' || post.tab === 'igtv';
    setEditingPost({
      ...post,
      mediaType: isVideo ? 'video' : 'image',
      images:
        post.images?.length > 0 ? post.images : post.img ? [post.img] : [],
      extraUrl: '',
    });
  };

  const handleEditMultiUpload = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0 || !editingPost) return;

    const uploadedUrls = [];
    for (const file of files) {
      if (driveToken) {
        try {
          setUploadingField('editPost');
          const driveUrl = await uploadImageToGoogleDrive(file, driveToken);
          uploadedUrls.push(driveUrl);
        } catch (err) {
          if (!getStoredDriveToken()) setDriveToken('');
          notify(err.message || 'Google Drive upload failed');
        }
      } else {
        const dataUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.readAsDataURL(file);
        });
        uploadedUrls.push(dataUrl);
      }
    }
    setUploadingField('');
    if (uploadedUrls.length > 0) {
      setEditingPost((prev) => ({
        ...prev,
        images: [...(prev.images || []), ...uploadedUrls],
      }));
      notify(`Added ${uploadedUrls.length} image(s)`);
    }
  };

  const handleSaveEditedPost = (e) => {
    e.preventDefault();
    if (!editingPost) return;

    const isVideo =
      editingPost.tab === 'reels' || editingPost.tab === 'igtv';

    if (isVideo) {
      if (!editingPost.img?.trim()) return;
      setData((prev) => ({
        ...prev,
        posts: prev.posts.map((p) =>
          p.id === editingPost.id
            ? {
                ...p,
                tab: editingPost.tab,
                mediaType: 'video',
                caption: editingPost.caption.trim(),
                img: editingPost.img.trim(),
              }
            : p
        ),
      }));
      setEditingPost(null);
      notify('Post updated');
      return;
    }

    const extra = editingPost.extraUrl?.trim()
      ? [normalizeDriveImageUrl(editingPost.extraUrl)]
      : [];
    const allImages = [...(editingPost.images || []), ...extra].filter(Boolean);
    if (allImages.length === 0) return;

    setData((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === editingPost.id
          ? {
              ...p,
              tab: editingPost.tab,
              mediaType: 'image',
              caption: editingPost.caption.trim(),
              img: allImages[0],
              images: allImages,
            }
          : p
      ),
    }));
    setEditingPost(null);
    notify('Post updated');
  };

  const handleLogout = () => {
    saveDriveToken('');
    setOwnerLoggedIn(false);
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#151517] px-4 py-8 text-zinc-100 sm:px-8">
      <div className="w-full space-y-6">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2b2b30] bg-[#202024] px-5 py-3.5">
          <div>
            <h1 className="text-base font-bold">Owner Studio</h1>
            <p className="text-xs text-zinc-400">
              Edit your profile card and upload posts to Google Drive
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

        {/* Google Drive Storage Connection */}
        <section className="rounded-2xl border border-[#2b2b30] bg-[#202024] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Cloud className="h-5 w-5 text-cyan-400" />
              <div>
                <h2 className="text-sm font-semibold">Google Drive Storage</h2>
                <p className="text-xs text-zinc-400">
                  Connect once to upload Banner, Avatar &amp; Posts directly to
                  your Google Drive.
                </p>
              </div>
            </div>
            {driveToken ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Connected
              </span>
            ) : (
              <span className="rounded-full bg-zinc-800 px-3 py-1 text-[11px] text-zinc-400">
                Not connected
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder="Paste Google OAuth Client ID (xxx.apps.googleusercontent.com)"
              className="flex-1 rounded-xl border border-[#2b2b30] bg-[#151517] px-3.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleConnectDrive}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-500/30 transition hover:bg-cyan-500/30"
            >
              <Cloud className="h-3.5 w-3.5" />
              {driveToken ? 'Reconnect Drive' : 'Connect Google Drive'}
            </button>
          </div>
        </section>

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
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const fallback = getDriveFallbackUrl(
                        profileForm.bannerUrl
                      );
                      if (fallback && e.currentTarget.src !== fallback) {
                        e.currentTarget.src = fallback;
                      }
                    }}
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openGalleryPicker('banner')}
                    className="flex items-center gap-1 rounded-lg bg-black/65 px-2.5 py-1 text-[11px] text-cyan-300 hover:bg-black/85"
                  >
                    <Images className="h-3 w-3" />
                    Gallery
                  </button>
                  <label className="flex cursor-pointer items-center gap-1 rounded-lg bg-black/65 px-2.5 py-1 text-[11px] text-white hover:bg-black/85">
                    {uploadingField === 'banner' ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Camera className="h-3 w-3" />
                    )}
                    {uploadingField === 'banner' ? 'Uploading...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handleImageUpload(e.target.files?.[0], 'banner', (url) =>
                          setProfileForm({ ...profileForm, bannerUrl: url })
                        )
                      }
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              <input
                type="url"
                value={profileForm.bannerUrl}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, bannerUrl: e.target.value })
                }
                placeholder="Or paste Drive / image URL..."
                className="mt-2 w-full rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
              />
            </div>

            {/* Avatar Upload / URL */}
            <div className="flex items-center gap-3">
              <img
                src={profileForm.avatarUrl}
                alt="Avatar"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const fallback = getDriveFallbackUrl(profileForm.avatarUrl);
                  if (fallback && e.currentTarget.src !== fallback) {
                    e.currentTarget.src = fallback;
                  }
                }}
                className="h-14 w-14 rounded-full object-cover ring-2 ring-zinc-700"
              />
              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#151517] px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800">
                    {uploadingField === 'avatar' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Camera className="h-3.5 w-3.5" />
                    )}
                    {uploadingField === 'avatar'
                      ? 'Uploading...'
                      : 'Upload Avatar'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handleImageUpload(e.target.files?.[0], 'avatar', (url) =>
                          setProfileForm({ ...profileForm, avatarUrl: url })
                        )
                      }
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => openGalleryPicker('avatar')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
                  >
                    <Images className="h-3.5 w-3.5" />
                    Gallery
                  </button>
                </div>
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
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                {newPost.tab === 'reels' || newPost.tab === 'igtv'
                  ? 'Reel Video (Upload MP4/WebM to Drive or Paste URL)'
                  : 'Post Images (Select 1 or Multiple Images)'}
              </label>

              {newPost.tab === 'reels' || newPost.tab === 'igtv' ? (
                <>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#151517] px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800">
                      {uploadingField === 'post' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Film className="h-3.5 w-3.5" />
                      )}
                      {uploadingField === 'post'
                        ? 'Uploading...'
                        : 'Upload Video'}
                      <input
                        type="file"
                        accept="video/*"
                        onChange={(e) =>
                          handleImageUpload(e.target.files?.[0], 'post', (url) =>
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
                      placeholder="Or paste video / Drive URL..."
                      className="flex-1 rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  {newPost.img &&
                    (extractDriveFileId(newPost.img) ? (
                      <iframe
                        src={`https://drive.google.com/file/d/${extractDriveFileId(newPost.img)}/preview`}
                        title="Video preview"
                        className="mt-3 h-44 w-full rounded-xl border border-zinc-800 bg-black"
                        allow="autoplay; encrypted-media"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        src={newPost.img}
                        controls
                        playsInline
                        className="mt-3 h-44 w-full rounded-xl bg-black object-contain"
                      />
                    ))}
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#151517] px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800">
                      {uploadingField === 'post' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Camera className="h-3.5 w-3.5" />
                      )}
                      {uploadingField === 'post'
                        ? 'Uploading...'
                        : 'Upload Images'}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleMultiImageUpload(e.target.files)}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => openGalleryPicker('newPost')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
                    >
                      <Images className="h-3.5 w-3.5" />
                      Gallery
                    </button>
                    <input
                      type="url"
                      value={newPost.img}
                      onChange={(e) =>
                        setNewPost({ ...newPost, img: e.target.value })
                      }
                      placeholder="Or paste image URL..."
                      className="flex-1 rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
                    />
                    {newPost.img.trim() && (
                      <button
                        type="button"
                        onClick={handleAddImageUrlToPost}
                        className="rounded-xl bg-purple-600/30 px-3 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-600/50"
                      >
                        + Add
                      </button>
                    )}
                  </div>

                  <ImageOrderList
                    images={newPost.images}
                    onChange={(next) =>
                      setNewPost((prev) => ({ ...prev, images: next }))
                    }
                  />
                </>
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
              disabled={uploadingField === 'post'}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-100 py-2.5 text-xs font-semibold text-zinc-900 transition hover:bg-white disabled:opacity-50"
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
            {data.posts.map((post) => {
              const isVideo = post.mediaType === 'video';
              const driveId = extractDriveFileId(post.img);
              const thumbSrc =
                isVideo && driveId
                  ? `https://drive.google.com/thumbnail?id=${driveId}&sz=w600`
                  : post.img;

              return (
                <div
                  key={post.id}
                  className="group relative aspect-square overflow-hidden rounded-xl bg-zinc-900"
                >
                  {isVideo ? (
                    driveId ? (
                      <img
                        src={`https://drive.google.com/thumbnail?id=${driveId}&sz=w600`}
                        alt={post.caption || 'Reel'}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <video
                        src={post.img}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    )
                  ) : (
                    <img
                      src={thumbSrc}
                      alt={post.caption || 'Post'}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const fallback = getDriveFallbackUrl(post.img);
                        if (fallback && e.currentTarget.src !== fallback) {
                          e.currentTarget.src = fallback;
                        }
                      }}
                      className="h-full w-full object-cover"
                    />
                  )}
                  <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] capitalize text-zinc-200">
                    {post.tab}
                  </span>
                  <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition group-hover:opacity-100">
                    <button
                      onClick={() => openEditPost(post)}
                      title="Edit post"
                      className="rounded-lg bg-black/75 p-1.5 text-cyan-300 hover:bg-cyan-600 hover:text-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeletePost(post.id)}
                      title="Delete post"
                      className="rounded-lg bg-black/75 p-1.5 text-rose-400 hover:bg-rose-600 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Edit Published Post Modal */}
      {editingPost && (
        <div
          onClick={() => setEditingPost(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveEditedPost}
            className="w-full max-w-lg space-y-4 rounded-2xl border border-[#2b2b30] bg-[#202024] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#2b2b30] pb-3">
              <h3 className="text-sm font-bold">Edit Published Post</h3>
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Category Tab
              </label>
              <select
                value={editingPost.tab}
                onChange={(e) =>
                  setEditingPost({ ...editingPost, tab: e.target.value })
                }
                className="w-full rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
              >
                <option value="posts">Posts</option>
                <option value="reels">Reels</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Caption</label>
              <textarea
                rows={2}
                value={editingPost.caption || ''}
                onChange={(e) =>
                  setEditingPost({ ...editingPost, caption: e.target.value })
                }
                placeholder="Update caption..."
                className="w-full rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
              />
            </div>

            {editingPost.tab === 'reels' || editingPost.tab === 'igtv' ? (
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Video URL / Replace Video
                </label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#151517] px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800">
                    {uploadingField === 'editPost' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Film className="h-3.5 w-3.5" />
                    )}
                    {uploadingField === 'editPost'
                      ? 'Uploading...'
                      : 'Replace Video'}
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) =>
                        handleImageUpload(
                          e.target.files?.[0],
                          'editPost',
                          (url) => setEditingPost({ ...editingPost, img: url })
                        )
                      }
                      className="hidden"
                    />
                  </label>
                  <input
                    type="url"
                    value={editingPost.img}
                    onChange={(e) =>
                      setEditingPost({ ...editingPost, img: e.target.value })
                    }
                    className="flex-1 rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Images ({editingPost.images?.length || 0})
                </label>
                <ImageOrderList
                  images={editingPost.images || []}
                  onChange={(next) =>
                    setEditingPost((prev) => ({ ...prev, images: next }))
                  }
                />

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#151517] px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-800">
                    {uploadingField === 'editPost' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Camera className="h-3.5 w-3.5" />
                    )}
                    {uploadingField === 'editPost'
                      ? 'Uploading...'
                      : 'Add Images'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handleEditMultiUpload(e.target.files)}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => openGalleryPicker('editPost')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
                  >
                    <Images className="h-3.5 w-3.5" />
                    Gallery
                  </button>
                  <input
                    type="url"
                    value={editingPost.extraUrl || ''}
                    onChange={(e) =>
                      setEditingPost({
                        ...editingPost,
                        extraUrl: e.target.value,
                      })
                    }
                    placeholder="Or paste image URL..."
                    className="flex-1 rounded-xl border border-[#2b2b30] bg-[#151517] px-3 py-2 text-xs text-zinc-100 focus:border-purple-500 focus:outline-none"
                  />
                  {editingPost.extraUrl?.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditingPost((prev) => ({
                          ...prev,
                          images: [
                            ...(prev.images || []),
                            normalizeDriveImageUrl(prev.extraUrl),
                          ],
                          extraUrl: '',
                        }))
                      }
                      className="rounded-xl bg-purple-600/30 px-3 py-2 text-xs font-semibold text-purple-200"
                    >
                      + Add
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="rounded-xl border border-zinc-700 bg-[#151517] px-4 py-2 text-xs font-medium text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploadingField === 'editPost'}
                className="rounded-xl bg-purple-600 px-5 py-2 text-xs font-semibold text-white hover:bg-purple-500 disabled:opacity-50"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Drive & Portfolio Gallery Picker Modal */}
      {galleryTarget && (
        <div
          onClick={() => setGalleryTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#2b2b30] bg-[#202024] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#2b2b30] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Images className="h-4 w-4 text-cyan-400" />
                <h3 className="text-sm font-bold">
                  Select from Gallery ({galleryTarget})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGalleryTarget(null)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Gallery Source Tabs */}
            <div className="flex items-center justify-between border-b border-[#2b2b30] px-5 py-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setGalleryTab('drive');
                    if (driveToken && driveItems.length === 0) {
                      fetchDriveGallery(driveToken);
                    }
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    galleryTab === 'drive'
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Google Drive (Personal Portfolio)
                </button>
                <button
                  type="button"
                  onClick={() => setGalleryTab('portfolio')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    galleryTab === 'portfolio'
                      ? 'bg-purple-500/20 text-purple-300'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Portfolio Gallery
                </button>
              </div>

              {galleryTab === 'drive' && driveToken && (
                <button
                  type="button"
                  onClick={() => fetchDriveGallery(driveToken)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#151517] px-2.5 py-1 text-[11px] text-zinc-300 hover:text-white"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${loadingDrive ? 'animate-spin' : ''}`}
                  />
                  Refresh
                </button>
              )}
            </div>

            {/* Gallery Grid */}
            <div className="flex-1 overflow-y-auto p-5">
              {galleryTab === 'drive' ? (
                !driveToken ? (
                  <div className="py-10 text-center">
                    <p className="text-xs text-zinc-400">
                      Connect Google Drive first to browse your{' '}
                      <span className="text-zinc-200">Personal Portfolio</span>{' '}
                      folder.
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        await handleConnectDrive();
                        const tok = getStoredDriveToken();
                        if (tok) fetchDriveGallery(tok);
                      }}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-500/30"
                    >
                      <Cloud className="h-3.5 w-3.5" />
                      Connect Google Drive
                    </button>
                  </div>
                ) : loadingDrive ? (
                  <div className="flex items-center justify-center py-12 text-xs text-zinc-400">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-cyan-400" />
                    Loading Google Drive gallery...
                  </div>
                ) : driveItems.length === 0 ? (
                  <div className="py-10 text-center text-xs text-zinc-400">
                    No images found in your Google Drive{' '}
                    <span className="text-zinc-200">Personal Portfolio</span>{' '}
                    folder yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                    {driveItems
                      .filter((item) => !item.isVideo)
                      .map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectFromGallery(item.url)}
                          className="group relative aspect-square overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 hover:border-cyan-400"
                        >
                          <img
                            src={item.thumbUrl}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition group-hover:scale-105"
                          />
                        </button>
                      ))}
                  </div>
                )
              ) : (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {Array.from(
                    new Set(
                      [
                        profileForm.bannerUrl,
                        profileForm.avatarUrl,
                        ...data.posts
                          .filter((p) => p.mediaType !== 'video' && p.tab !== 'reels')
                          .flatMap((p) =>
                            p.images?.length ? p.images : [p.img]
                          ),
                      ].filter(Boolean)
                    )
                  ).map((url, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSelectFromGallery(url)}
                      className="group relative aspect-square overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 hover:border-purple-400"
                    >
                      <img
                        src={url}
                        alt={`Gallery item ${i + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-purple-500/30 bg-[#202024] px-4 py-2 text-xs font-medium text-zinc-100 shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
