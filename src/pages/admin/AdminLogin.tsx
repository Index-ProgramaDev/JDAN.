import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FaLock, FaArrowLeft } from 'react-icons/fa';
import { adminApi } from './adminApi';

type AdminLoginProps = {
  requiresEmail: boolean;
  onSuccess: (email: string) => void;
};

export default function AdminLogin({ requiresEmail, onSuccess }: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);

    try {
      const res = await adminApi.login({ email: email || undefined, password });
      onSuccess(res.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao autenticar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#1C1E1F] text-white flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#25282A]/80 p-8 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/home"
            className="inline-flex items-center gap-2 text-xs text-white/60 hover:text-white transition-colors"
          >
            <FaArrowLeft className="text-[11px]" />
            Voltar ao portfólio
          </Link>
          <span className="text-lg font-bold text-[#70EA58]">
            J<span className="text-white">Dan.</span>
          </span>
        </div>

        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#70EA58]/15 text-[#70EA58]">
            <FaLock />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Painel Admin</h1>
            <p className="text-xs text-white/50">Acesso restrito ao Admin</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {requiresEmail && (
            <div>
              <label className="block text-xs font-medium text-white/70 mb-1.5">
                E-mail do administrador
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="admin@seudominio.com"
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-4 py-3 text-sm text-white placeholder-white/30 focus:border-[#70EA58] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-white/70 mb-1.5">
              Senha de acesso
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
              placeholder="Digite sua Senha"
              className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-4 py-3 text-sm text-white placeholder-white/30 focus:border-[#70EA58] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#70EA58] py-3 text-sm font-bold text-[#1C1E1F] transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
          >
            {loading ? 'Autenticando...' : 'Entrar no Painel'}
          </button>
        </form>
      </div>
    </div>
  );
}
