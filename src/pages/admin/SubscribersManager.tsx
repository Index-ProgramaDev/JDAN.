import { useEffect, useState } from 'react';
import { FaDownload, FaTrash } from 'react-icons/fa';
import { adminApi } from './adminApi';
import type { AdminSubscriber } from './admin.types';

export default function SubscribersManager({ onMutate }: { onMutate?: () => void }) {
  const [items, setItems] = useState<AdminSubscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await adminApi.list<AdminSubscriber>('subscribers');
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar inscritos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleDelete = async (id: string, email: string) => {
    if (!window.confirm(`Remover "${email}" da lista?`)) return;
    try {
      await adminApi.remove('subscribers', id);
      await load();
      onMutate?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover inscrito.');
    }
  };

  const exportCsv = () => {
    const header = 'id,email,created_at\n';
    const rows = items
      .map((i) => `${i.id},"${i.email.replace(/"/g, '""')}",${i.created_at}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'inscritos-jdan.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = items.filter((i) =>
    i.email.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Inscritos na Newsletter</h2>
          <p className="text-xs text-white/50">E-mails capturados na página /blogs e salvos no Neon.</p>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          disabled={items.length === 0}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-40"
        >
          <FaDownload className="text-[11px]" />
          Exportar CSV ({items.length})
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filtrar por e-mail..."
        className="w-full max-w-sm rounded-xl border border-white/10 bg-[#25282A] px-4 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#70EA58] focus:outline-none"
      />

      {loading ? (
        <div className="rounded-2xl border border-white/10 bg-[#25282A]/50 p-8 text-center text-sm text-white/50">
          Carregando inscritos do Neon...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#25282A]/30 p-8 text-center text-sm text-white/50">
          Nenhum inscrito encontrado.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#25282A]/70">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/5 text-xs uppercase text-white/50">
              <tr>
                <th className="px-5 py-3">E-mail</th>
                <th className="px-5 py-3">Data de cadastro</th>
                <th className="px-5 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((sub) => (
                <tr key={sub.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3 font-medium text-white">{sub.email}</td>
                  <td className="px-5 py-3 text-xs text-white/50">
                    {new Date(sub.created_at).toLocaleString('pt-BR')}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(sub.id, sub.email)}
                      className="rounded-lg p-2 text-red-400/80 hover:bg-red-500/15 hover:text-red-300"
                      title="Remover"
                    >
                      <FaTrash className="text-xs" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
