import { useEffect, useState, type FormEvent } from 'react';
import { FaPlus, FaEdit, FaTrash, FaCheckCircle, FaClock } from 'react-icons/fa';
import { adminApi } from './adminApi';
import type { AdminPost } from './admin.types';

const EMPTY_POST: Omit<AdminPost, 'id'> & { id?: string } = {
  slug: '',
  titulo: '',
  resumo: '',
  conteudo: '',
  categoria: 'Engenharia',
  tags: [],
  imagem: '',
  imagens: [],
  publicado: false,
};

export default function PostsManager({ onMutate }: { onMutate?: () => void }) {
  const [items, setItems] = useState<AdminPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<(Omit<AdminPost, 'id'> & { id?: string }) | null>(null);
  const [tagsInput, setTagsInput] = useState('');
  const [imagesInput, setImagesInput] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await adminApi.list<AdminPost>('posts');
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar artigos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditing({ ...EMPTY_POST });
    setTagsInput('');
    setImagesInput('');
  };

  const openEdit = (item: AdminPost) => {
    setEditing({ ...item });
    setTagsInput((item.tags || []).join(', '));
    const allImages = Array.from(
      new Set([item.imagem, ...(item.imagens || [])].filter(Boolean)),
    );
    setImagesInput(allImages.join('\n'));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing || saving) return;
    setSaving(true);
    setError(null);

    const parsedImages = imagesInput
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter(Boolean);

    const payload = {
      ...editing,
      imagem: parsedImages[0] || editing.imagem || '',
      imagens: parsedImages,
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };

    try {
      if (editing.id) {
        await adminApi.update<AdminPost>('posts', payload);
      } else {
        await adminApi.create<AdminPost>('posts', payload);
      }
      setEditing(null);
      await load();
      onMutate?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar artigo.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, titulo: string) => {
    if (!window.confirm(`Excluir o artigo "${titulo}"?`)) return;
    try {
      await adminApi.remove('posts', id);
      await load();
      onMutate?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir artigo.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Artigos & Blog</h2>
          <p className="text-xs text-white/50">Crie rascunhos ou publique artigos na página /blogs.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#70EA58] px-4 py-2.5 text-sm font-bold text-[#1C1E1F] transition-transform hover:scale-[1.02] active:scale-95"
        >
          <FaPlus className="text-xs" />
          Novo Artigo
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
              {editing.id ? 'Editar Artigo' : 'Novo Artigo'}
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
              <label className="block text-xs text-white/60 mb-1">Slug (opcional, gerado do título)</label>
              <input
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                placeholder="arquitetura-nextjs-na-pratica"
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-white/60 mb-1">Categoria</label>
              <input
                value={editing.categoria}
                onChange={(e) => setEditing({ ...editing, categoria: e.target.value })}
                placeholder="Engenharia"
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-white/60 mb-1">Tags (separadas por vírgula)</label>
              <input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="React, Postgres, Neon"
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-white/60 mb-1">URLs das Fotos (uma por linha, carrossel)</label>
              <textarea
                rows={3}
                value={imagesInput}
                onChange={(e) => setImagesInput(e.target.value)}
                placeholder={"https://...\nhttps://..."}
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-white/60 mb-1">Resumo</label>
            <textarea
              rows={2}
              value={editing.resumo}
              onChange={(e) => setEditing({ ...editing, resumo: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-white/60 mb-1">Conteúdo</label>
            <textarea
              rows={8}
              value={editing.conteudo}
              onChange={(e) => setEditing({ ...editing, conteudo: e.target.value })}
              placeholder="Escreva o artigo aqui..."
              className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-white/80 cursor-pointer">
            <input
              type="checkbox"
              checked={editing.publicado}
              onChange={(e) => setEditing({ ...editing, publicado: e.target.checked })}
              className="accent-[#70EA58]"
            />
            Publicado (visível no blog público)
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
              {saving ? 'Salvando...' : 'Salvar Artigo'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-2xl border border-white/10 bg-[#25282A]/50 p-8 text-center text-sm text-white/50">
          Carregando artigos do Neon...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#25282A]/30 p-8 text-center text-sm text-white/50">
          Nenhum artigo criado ainda.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#25282A]/70 p-5"
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${item.publicado
                      ? 'bg-[#70EA58]/15 text-[#70EA58]'
                      : 'bg-[#FFD138]/15 text-[#FFD138]'
                      }`}
                  >
                    {item.publicado ? (
                      <>
                        <FaCheckCircle className="text-[10px]" /> Publicado
                      </>
                    ) : (
                      <>
                        <FaClock className="text-[10px]" /> Rascunho
                      </>
                    )}
                  </span>
                  <span className="text-xs text-white/40">{item.categoria}</span>
                </div>
                <h3 className="text-base font-bold text-white">{item.titulo}</h3>
                {item.resumo && <p className="text-xs text-white/60 line-clamp-2">{item.resumo}</p>}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="rounded-lg bg-white/5 p-2.5 text-white/70 hover:bg-white/10 hover:text-white"
                  title="Editar"
                >
                  <FaEdit className="text-xs" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id, item.titulo)}
                  className="rounded-lg bg-white/5 p-2.5 text-red-400/80 hover:bg-red-500/15 hover:text-red-300"
                  title="Excluir"
                >
                  <FaTrash className="text-xs" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
