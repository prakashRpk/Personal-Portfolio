import { ArrowLeft, Lock } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  isOwnerLoggedIn,
  OWNER_CREDENTIALS,
  setOwnerLoggedIn,
} from '../data/portfolioStore';

export default function OwnerLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState(OWNER_CREDENTIALS.username);
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');

  if (isOwnerLoggedIn()) {
    return <Navigate to="/edit" replace />;
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (
      username.trim().toLowerCase() === OWNER_CREDENTIALS.username &&
      passcode === OWNER_CREDENTIALS.passcode
    ) {
      setOwnerLoggedIn(true);
      navigate('/edit');
    } else {
      setError('Invalid owner username or passcode.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#151517] px-4 text-zinc-100">
      <div className="w-full max-w-sm rounded-2xl border border-[#2b2b30] bg-[#202024] p-7 shadow-2xl">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Profile
        </Link>

        <div className="mt-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600/20 text-purple-300 ring-1 ring-purple-500/30">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold">Owner Login</h1>
            <p className="text-xs text-zinc-400">
              Private access to edit profile &amp; add posts
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">
              Owner Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-[#2b2b30] bg-[#151517] px-3.5 py-2.5 text-sm text-zinc-100 focus:border-purple-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">
              Passcode
            </label>
            <input
              type="password"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter owner passcode"
              className="w-full rounded-xl border border-[#2b2b30] bg-[#151517] px-3.5 py-2.5 text-sm text-zinc-100 focus:border-purple-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-purple-600 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-500"
          >
            Sign In to Edit
          </button>
        </form>

        <p className="mt-4 text-center text-[11px] text-zinc-500">
          Demo credentials: <span className="text-zinc-300">kierr1</span> /{' '}
          <span className="text-zinc-300">admin123</span>
        </p>
      </div>
    </div>
  );
}
