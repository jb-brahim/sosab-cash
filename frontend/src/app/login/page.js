'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import BrandLogo from '@/components/BrandLogo';
import { ArrowRight, Lock, User, AlertCircle, ShieldCheck } from 'lucide-react';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const router = useRouter();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(username, password);
      router.push('/dashboard');
    } catch (err) {
      setError(err.message || 'Identifiants incorrects');
    } finally {
      setLoading(false);
    }
  }

  function handleQuickLogin(userType) {
    if (userType === 'comptable') {
      setUsername('comptable');
      setPassword('ComptableSecure2026!');
    } else {
      setUsername('boss');
      setPassword('BossSecure2026!');
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F8F5] flex flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto space-y-6">
        {/* Top Hero Banner — Sosab Cash */}
        <div className="rounded-[2.5rem] bg-gradient-to-br from-[#1C4932] via-[#143828] to-[#0A1E14] text-white p-7 sm:p-8 shadow-xl shadow-[#163323]/25 relative overflow-hidden border border-white/10">
          <div className="flex items-center justify-between">
            <BrandLogo variant="dark" subtitle="Gestion Bancaire Privée" />
          </div>

          <div className="mt-6 mb-2">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
              Sosab <span className="text-[#8CD4AE]">Cash</span>
            </h1>
            <p className="text-xs text-[#CBD9CE] mt-2 leading-relaxed">
              Suivez votre trésorerie, vos extraits bancaires et vos échéances de traites en un coup d'œil.
            </p>
          </div>
        </div>

        {/* Login Form Box */}
        <div className="bg-white border border-[#E3ECE5] py-7 px-6 sm:px-8 shadow-sm rounded-3xl space-y-5">
          <div className="text-center">
            <h2 className="text-lg font-black text-[#12231A]">Accéder à votre espace</h2>
            <p className="text-xs text-[#6C7F74]">Entrez vos identifiants sécurisés</p>
          </div>

          {error && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100 flex items-start space-x-2 text-rose-800 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#12231A] mb-1.5">
                Nom d'utilisateur
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#8A9C91] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="boss ou comptable"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] placeholder-[#8A9C91] focus:outline-none focus:border-[#163323] focus:bg-white text-sm font-semibold transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#12231A] mb-1.5">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8A9C91] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#F7F8F5] border border-[#DEE8E1] rounded-xl text-[#12231A] placeholder-[#8A9C91] focus:outline-none focus:border-[#163323] focus:bg-white text-sm font-semibold transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-2xl bg-[#163323] hover:bg-[#11271B] text-white font-extrabold text-sm shadow-lg shadow-[#163323]/25 transition-all flex items-center justify-center space-x-2 active:scale-98 disabled:opacity-50"
            >
              <span>{loading ? 'Connexion en cours...' : 'Se connecter'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick 1-Click Login for Boss and Comptroller */}
          <div className="pt-4 border-t border-[#EEF3EF]">
            <p className="text-[11px] text-[#6C7F74] font-semibold text-center mb-2.5">
              Accès rapide pour test :
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('boss')}
                className="py-2.5 px-3 text-xs rounded-xl bg-[#EEF3EF] hover:bg-[#DEE8E1] text-[#163323] font-bold transition text-center border border-[#DEE8E1]"
              >
                📱 Direction (Boss)
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('comptable')}
                className="py-2.5 px-3 text-xs rounded-xl bg-[#EEF3EF] hover:bg-[#DEE8E1] text-[#163323] font-bold transition text-center border border-[#DEE8E1]"
              >
                💻 Comptable
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
