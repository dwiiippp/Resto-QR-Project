'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Utensils, Lock, Mail, ArrowRight, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('[LOGIN] Form submitted');
    setLoading(true);
    setError('');

    try {
      console.log('[LOGIN] Form submitted at', new Date().toISOString());
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
      
      if (authError) throw authError;

      if (data.session) {
        console.log('[LOGIN] Session acquired at', new Date().toISOString());
        
        const { data: staffData, error: staffError } = await supabase
          .from('staff')
          .select('role')
          .eq('user_id', data.session.user.id);
        
        if (staffError) throw staffError;

        const role = staffData && staffData.length > 0 ? staffData[0].role : null;
        console.log('[LOGIN] Role queried at', new Date().toISOString(), '→', role);

        if (!role) {
          throw new Error('No staff record found for this account.');
        }

        console.log('[LOGIN] Waiting 300ms for session persistence...');
        await new Promise(resolve => setTimeout(resolve, 300));

        console.log('[LOGIN] Starting full page redirect at', new Date().toISOString());
        const redirectUrl = role === 'admin' ? '/admin' : '/cashier';
        console.log('[LOGIN] window.location.href =', redirectUrl);
        window.location.href = redirectUrl;
      }
    } catch (err: any) {
      console.error('[LOGIN] Error:', err.message);
      setError(err.message || 'Login failed');
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4 selection:bg-[#d4af37]/30 selection:text-[#d4af37]">
      {/* Background with Ambient Overlay */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img 
          src="/images/interior.jpg" 
          alt="Atmosphere" 
          className="w-full h-full object-cover scale-105 filter blur-sm opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/90 via-[#0a0a0a]/80 to-[#0a0a0a]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#d4af37]/10 via-transparent to-transparent"></div>
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="bg-[#141414]/80 backdrop-blur-xl rounded-2xl border border-[#333333]/80 p-8 sm:p-10 shadow-2xl shadow-black/80 hover:border-[#d4af37]/40 transition-all duration-500">
          
          {/* Brand Emblem */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-14 h-14 bg-gradient-to-br from-[#d4af37] to-[#c49a2a] rounded-2xl flex items-center justify-center shadow-lg shadow-[#d4af37]/20 mb-4 transform hover:rotate-6 transition-transform">
              <Utensils className="w-7 h-7 text-[#0a0a0a]" />
            </div>
            <h1 className="text-3xl font-serif font-bold text-[#f5f5f5] text-center tracking-tight">Staff Portal</h1>
            <p className="text-sm text-[#a0a0a0] mt-1 text-center font-light">Access your restaurant management console</p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-red-500"></span>
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label 
                htmlFor="email"
                className="block text-xs font-semibold text-[#a0a0a0] mb-2 uppercase tracking-wider"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#666666]" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="w-full pl-11 pr-4 py-3 bg-[#1e1e1e]/90 border border-[#333333] rounded-xl text-[#f5f5f5] placeholder-[#555555] focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] focus:outline-none text-sm transition"
                  placeholder="name@restaurant.com"
                />
              </div>
            </div>

            <div>
              <label 
                htmlFor="password"
                className="block text-xs font-semibold text-[#a0a0a0] mb-2 uppercase tracking-wider"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#666666]" />
                <input
                  id="password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full pl-11 pr-4 py-3 bg-[#1e1e1e]/90 border border-[#333333] rounded-xl text-[#f5f5f5] placeholder-[#555555] focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] focus:outline-none text-sm transition"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 mt-2 bg-gradient-to-r from-[#d4af37] to-[#e6c547] text-[#0a0a0a] rounded-xl font-bold hover:shadow-lg hover:shadow-[#d4af37]/25 active:scale-[0.99] disabled:opacity-50 transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#0a0a0a]" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Navigation */}
          <div className="mt-8 pt-6 border-t border-[#333333]/50 flex justify-center">
            <a 
              href="/" 
              className="text-xs text-[#888888] hover:text-[#d4af37] transition inline-flex items-center gap-1.5"
            >
              <span>← Back to restaurant front</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
