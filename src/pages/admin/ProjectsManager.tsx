import { useEffect, useState, type FormEvent } from 'react';
import { FaPlus, FaEdit, FaTrash, FaStar, FaExternalLinkAlt, FaGithub } from 'react-icons/fa';
import { adminApi } from './adminApi';
import type { AdminProject } from './admin.types';

async function compressImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Selecione um arquivo de imagem.');
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    if (dataUrl.length > 2_500_000) throw new Error('A imagem ficou grande demais. Escolha uma imagem menor.');
    return dataUrl;
  } finally {
    URL.revokeObjectURL(source);
  }
}

const EMPTY_FORM: Omit<AdminProject, 'id'> & { id?: string } = {
  titulo: '',
  descricao: '',
  techs: [],
  categoria: 'Fullstack',
  github: '',
  demo: '',
  demo_disabled: false,
  imagem: '',
  destaque: false,
  ordem: 0,
};

export default function ProjectsManager({ onMutate }: { onMutate?: () => void }) {
  const [items, setItems] = useState<AdminProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<(Omit<AdminProject, 'id'> & { id?: string }) | null>(null);
  const [techsInput, setTechsInput] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await adminApi.list<AdminProject>('projects');
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar projetos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditing({ ...EMPTY_FORM, ordem: items.length });
    setTechsInput('');
  };

  const openEdit = (item: AdminProject) => {
    setEditing({ ...item });
    setTechsInput((item.techs || []).join(', '));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing || saving) return;
    setSaving(true);
    setError(null);

    const payload = {
      ...editing,
      techs: techsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };

    try {
      if (editing.id) {
        await adminApi.update<AdminProject>('projects', payload);
      } else {
        await adminApi.create<AdminProject>('projects', payload);
      }
      setEditing(null);
      await load();
      onMutate?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar projeto.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, titulo: string) => {
    if (!window.confirm(`Excluir o projeto "${titulo}"?`)) return;
    try {
      await adminApi.remove('projects', id);
      await load();
      onMutate?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir projeto.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Projetos</h2>
          <p className="text-xs text-white/50">Gerencie os projetos exibidos na árvore de projetos.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#70EA58] px-4 py-2.5 text-sm font-bold text-[#1C1E1F] transition-transform hover:scale-[1.02] active:scale-95"
        >
          <FaPlus className="text-xs" />
          Novo Projeto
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
              {editing.id ? 'Editar Projeto' : 'Novo Projeto'}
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
              <label className="block text-xs text-white/60 mb-1">Categoria</label>
              <select
                value={editing.categoria}
                onChange={(e) => setEditing({ ...editing, categoria: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              >
                <option value="Fullstack">Fullstack</option>
                <option value="Frontend">Frontend</option>
                <option value="Mobile">Mobile</option>
                <option value="Backend">Backend</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-white/60 mb-1">Descrição *</label>
            <textarea
              required
              rows={3}
              value={editing.descricao}
              onChange={(e) => setEditing({ ...editing, descricao: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-white/60 mb-1">Tecnologias (separadas por vírgula)</label>
              <input
                value={techsInput}
                onChange={(e) => setTechsInput(e.target.value)}
                placeholder="React, TypeScript, Node.js, PostgreSQL"
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-white/60 mb-1">URL da Imagem (ou envie um arquivo)</label>
              <input
                value={editing.imagem}
                onChange={(e) => setEditing({ ...editing, imagem: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
              <input
                type="file"
                accept="image/*"
                disabled={saving}
                onChange={async (e) => {
                  const input = e.currentTarget;
                  const file = input.files?.[0];
                  if (!file) return;
                  try {
                    const imagem = await compressImage(file);
                    setEditing((current) => current ? { ...current, imagem } : current);
                    setError(null);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Não foi possível carregar a imagem.');
                  }
                  input.value = '';
                }}
                className="mt-2 block w-full text-xs text-white/60 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white hover:file:bg-white/15"
              />
              {editing.imagem && <img src={editing.imagem} alt="Prévia do projeto" className="mt-3 h-24 max-w-full rounded-lg object-contain" />}
              <p className="mt-1 text-[11px] text-white/40">A imagem enviada é reduzida e salva com o projeto.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-white/60 mb-1">GitHub URL</label>
              <input
                value={editing.github}
                onChange={(e) => setEditing({ ...editing, github: e.target.value })}
                placeholder="https://github.com/..."
                className="w-full rounded-xl border border-white/10 bg-[#1C1E1F] px-3.5 py-2.5 text-sm focus:border-[#70EA58] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-white/60 mb-1">Demo URL</label>
              <input
                value={editing.demo}
                onChange={(e) => setEditing({ ...editing, demo: e.target.value })}
                placeholder="https://..."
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

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-white/80 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.destaque}
                onChange={(e) => setEditing({ ...editing, destaque: e.target.checked })}
                className="accent-[#70EA58]"
              />
              Projeto em destaque
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-white/80 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.demo_disabled}
                onChange={(e) => setEditing({ ...editing, demo_disabled: e.target.checked })}
                className="accent-[#FFD138]"
              />
              Desabilitar botão de demo
            </label>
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
              {saving ? 'Salvando...' : 'Salvar Projeto'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-2xl border border-white/10 bg-[#25282A]/50 p-8 text-center text-sm text-white/50">
          Carregando projetos do Neon...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#25282A]/30 p-8 text-center text-sm text-white/50">
          Nenhum projeto cadastrado no banco ainda. Clique em "Novo Projeto" ou sincronize os dados iniciais na Visão Geral.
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
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#FFD138]">
                        {item.categoria}
                      </span>
                      {item.destaque && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#70EA58]">
                          <FaStar className="text-[10px]" /> Destaque
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-base font-bold text-white">{item.titulo}</h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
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

                <p className="mt-2 text-xs leading-relaxed text-white/60 line-clamp-3">
                  {item.descricao}
                </p>

                {item.techs?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.techs.map((t) => (
                      <span
                        key={t}
                        className="rounded-md bg-[#1C1E1F] px-2 py-0.5 text-[11px] text-white/70"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-white/50">
                <span>Ordem: {item.ordem}</span>
                <div className="flex items-center gap-3">
                  {item.github && (
                    <a
                      href={item.github}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:text-white"
                    >
                      <FaGithub /> GitHub
                    </a>
                  )}
                  {item.demo && (
                    <a
                      href={item.demo}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#70EA58] hover:underline"
                    >
                      <FaExternalLinkAlt className="text-[10px]" /> Demo
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
