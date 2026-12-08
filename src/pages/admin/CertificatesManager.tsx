import { useEffect, useState, type FormEvent } from 'react';
import { FaPlus, FaEdit, FaTrash, FaExternalLinkAlt } from 'react-icons/fa';
import { adminApi } from './adminApi';
import type { AdminCertificate } from './admin.types';

const EMPTY_FORM: Omit<AdminCertificate, 'id'> & { id?: string } = {
  titulo: '',
  instituicao: '',
  arquivo: '',
  formato: 'imagem',
  emitido_em: '',
  credencial_url: '',
  categoria: 'Software',
  ordem: 0,
};

export default function CertificatesManager({ onMutate }: { onMutate?: () => void }) {
  const [items, setItems] = useState<AdminCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<(Omit<AdminCertificate, 'id'> & { id?: string }) | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await adminApi.list<AdminCertificate>('certificates');
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar certificados.');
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
        await adminApi.update<AdminCertificate>('certificates', editing);
      } else {
        await adminApi.create<AdminCertificate>('certificates', editing);
      }
      setEditing(null);
      await load();
      onMutate?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar certificado.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, titulo: string) => {
    if (!window.confirm(`Excluir o certificado "${titulo}"?`)) return;
    try {
      await adminApi.remove('certificates', id);
      await load();
      onMutate?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir certificado.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Certificados</h2>
          <p className="text-xs text-white/50">Gerencie suas certificações e credenciais.</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ ...EMPTY_FORM, ordem: items.length })}
          className="inline-flex items-center gap-2 rounded-xl bg-[#70EA58] px-4 py-2.5 text-sm font-bold text-[#1C1E1F] transition-transform hover:scale-[1.02] active:scale-95"
        >
          <FaPlus className="text-xs" />
          Novo Certificado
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
              {editing.id ? 'Editar Certificado' : 'Novo Certificado'}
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
              <label className="block text-xs text-white/60 mb-1">Título *</label>
              <input
                required
                value={editing.titulo}
                onChange={(e) => setEditing({ ...editing, titulo: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-white/60 mb-1">Instituição *</label>
              <input
                required
                value={editing.instituicao}
                onChange={(e) => setEditing({ ...editing, instituicao: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-white/60 mb-1">Categoria</label>
              <select
                value={editing.categoria}
                onChange={(e) => setEditing({ ...editing, categoria: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              >
                <option value="Software">Software</option>
                <option value="Cibersegurança">Cibersegurança</option>
                <option value="Segurança Digital">Segurança Digital</option>
                <option value="Desenvolvimento Mobile">Desenvolvimento Mobile</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-white/60 mb-1">Emitido em</label>
              <input
                value={editing.emitido_em}
                onChange={(e) => setEditing({ ...editing, emitido_em: e.target.value })}
                placeholder="Novembro de 2026"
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-white/60 mb-1">URL da Imagem / Arquivo</label>
              <input
                value={editing.arquivo}
                onChange={(e) => setEditing({ ...editing, arquivo: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-white/60 mb-1">URL da Credencial</label>
              <input
                value={editing.credencial_url}
                onChange={(e) => setEditing({ ...editing, credencial_url: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>
          </div>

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
              {saving ? 'Salvando...' : 'Salvar Certificado'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-2xl border border-white/10 bg-[#25282A]/50 p-8 text-center text-sm text-white/50">
          Carregando certificados do Neon...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#25282A]/30 p-8 text-center text-sm text-white/50">
          Nenhum certificado cadastrado ainda.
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
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#F472B6]">
                      {item.categoria}
                    </span>
                    <h3 className="mt-2 text-base font-bold text-white">{item.titulo}</h3>
                    <p className="mt-1 text-xs text-white/60">{item.instituicao}</p>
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
                      onClick={() => handleDelete(item.id, item.titulo)}
                      className="rounded-lg bg-white/5 p-2 text-red-400/80 hover:bg-red-500/15 hover:text-red-300"
                      title="Excluir"
                    >
                      <FaTrash className="text-xs" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-white/50">
                <span>{item.emitido_em || 'Sem data'}</span>
                {item.credencial_url && (
                  <a
                    href={item.credencial_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#70EA58] hover:underline"
                  >
                    <FaExternalLinkAlt className="text-[10px]" /> Credencial
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
