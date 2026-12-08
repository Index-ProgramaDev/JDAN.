import { useEffect, useState, type FormEvent } from 'react';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import { adminApi } from './adminApi';
import type { AdminTestimonial } from './admin.types';

const EMPTY_FORM: Omit<AdminTestimonial, 'id'> & { id?: string } = {
  nome: '',
  empresa: '',
  projeto: '',
  servico: 'Landing Page',
  texto: '',
  print_url: '',
  ordem: 0,
  ativo: true,
};

export default function TestimonialsManager({ onMutate }: { onMutate?: () => void }) {
  const [items, setItems] = useState<AdminTestimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<(Omit<AdminTestimonial, 'id'> & { id?: string }) | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await adminApi.list<AdminTestimonial>('testimonials');
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar depoimentos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing || saving) return;
    setSaving(true);
    setError(null);

    try {
      if (editing.id) {
        await adminApi.update<AdminTestimonial>('testimonials', editing);
      } else {
        await adminApi.create<AdminTestimonial>('testimonials', editing);
      }
      setEditing(null);
      await load();
      onMutate?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar depoimento.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, nome: string) => {
    if (!window.confirm(`Excluir o depoimento de "${nome}"?`)) return;
    try {
      await adminApi.remove('testimonials', id);
      await load();
      onMutate?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir depoimento.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Depoimentos</h2>
          <p className="text-xs text-white/50">Provas sociais exibidas na página de Serviços.</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ ...EMPTY_FORM, ordem: items.length })}
          className="inline-flex items-center gap-2 rounded-xl bg-[#70EA58] px-4 py-2.5 text-sm font-bold text-[#1C1E1F] transition-transform hover:scale-[1.02] active:scale-95"
        >
          <FaPlus className="text-xs" />
          Novo Depoimento
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-white/10 bg-[#25282A] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#70EA58]">
              {editing.id ? 'Editar Depoimento' : 'Novo Depoimento'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-white/50 hover:text-white"
            >
              Cancelar
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-white/60 mb-1">Nome do Cliente *</label>
              <input
                required
                value={editing.nome}
                onChange={(e) => setEditing({ ...editing, nome: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-white/60 mb-1">Empresa / Segmento</label>
              <input
                value={editing.empresa}
                onChange={(e) => setEditing({ ...editing, empresa: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-white/60 mb-1">Projeto</label>
              <input
                value={editing.projeto}
                onChange={(e) => setEditing({ ...editing, projeto: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-white/60 mb-1">Serviço</label>
              <input
                value={editing.servico}
                onChange={(e) => setEditing({ ...editing, servico: e.target.value })}
                placeholder="Landing Page / Site institucional"
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-white/60 mb-1">Ordem</label>
              <input
                type="number"
                value={editing.ordem}
                onChange={(e) => setEditing({ ...editing, ordem: Number(e.target.value) })}
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-white/60 mb-1">Texto / História</label>
            <textarea
              rows={3}
              value={editing.texto}
              onChange={(e) => setEditing({ ...editing, texto: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-white/60 mb-1">URL do Print (imagem)</label>
            <input
              value={editing.print_url}
              onChange={(e) => setEditing({ ...editing, print_url: e.target.value })}
              placeholder="https://..."
              className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-white/80 cursor-pointer">
            <input
              type="checkbox"
              checked={editing.ativo}
              onChange={(e) => setEditing({ ...editing, ativo: e.target.checked })}
              className="accent-[#70EA58]"
            />
            Ativo (visível no site)
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-white/70 hover:bg-white/5"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#70EA58] px-5 py-2 text-xs font-bold text-[#1C1E1F] hover:brightness-110 disabled:opacity-60"
            >
              {saving ? 'Salvando...' : 'Salvar Depoimento'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-2xl border border-white/10 bg-[#25282A]/50 p-8 text-center text-sm text-white/50">
          Carregando depoimentos do Neon...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#25282A]/30 p-8 text-center text-sm text-white/50">
          Nenhum depoimento cadastrado ainda.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#25282A]/70 p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        item.ativo ? 'bg-[#70EA58]/15 text-[#70EA58]' : 'bg-white/10 text-white/50'
                      }`}
                    >
                      {item.ativo ? 'Ativo' : 'Oculto'}
                    </span>
                    <h3 className="mt-2 text-base font-bold text-white">{item.nome}</h3>
                    <p className="text-xs text-white/50">
                      {[item.empresa, item.servico].filter(Boolean).join(' · ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditing({ ...item })}
                      className="rounded-lg bg-white/5 p-2 text-white/70 hover:bg-white/10 hover:text-white"
                      title="Editar"
                    >
                      <FaEdit className="text-xs" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id, item.nome)}
                      className="rounded-lg bg-white/5 p-2 text-red-400/80 hover:bg-red-500/15 hover:text-red-300"
                      title="Excluir"
                    >
                      <FaTrash className="text-xs" />
                    </button>
                  </div>
                </div>

                {item.texto && (
                  <p className="mt-3 text-xs leading-relaxed text-white/70">{item.texto}</p>
                )}
              </div>

              <div className="mt-4 border-t border-white/10 pt-3 text-xs text-white/40 flex justify-between">
                <span>{item.projeto || 'Sem projeto'}</span>
                <span>Ordem: {item.ordem}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
