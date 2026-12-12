'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmail } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { error: authError } = await signInWithEmail(email, password);
    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    router.push('/admin');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a0a] to-[#1a1a1a] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#1a1a1a] rounded-lg border border-[#333333] p-8 shadow-lg">
        <h1 className="text-3xl font-serif font-bold text-[#f5f5f5] mb-2">Admin Login</h1>
        <p className="text-[#b0b0b0] text-sm mb-6">Sign in to manage your restaurant</p>

        {error && (
          <div className="mb-4 p-3 bg-red-500 bg-opacity-20 border border-red-500 rounded text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#f5f5f5] mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 bg-[#2a2a2a] border border-[#333333] rounded-md text-[#f5f5f5] placeholder-[#b0b0b0] focus:border-[#d4af37] focus:outline-none"
              placeholder="admin@restaurant.com"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#f5f5f5] mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 bg-[#2a2a2a] border border-[#333333] rounded-md text-[#f5f5f5] placeholder-[#b0b0b0] focus:border-[#d4af37] focus:outline-none"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full px-4 py-3 bg-[#d4af37] text-[#0a0a0a] rounded-md font-semibold hover:bg-[#e6c547] disabled:opacity-50 transition"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
