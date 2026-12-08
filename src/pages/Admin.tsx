import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FaChartPie,
  FaFolderOpen,
  FaNewspaper,
  FaCommentDots,
  FaCertificate,
  FaEnvelopeOpenText,
  FaSignOutAlt,
  FaExternalLinkAlt,
  FaDatabase,
  FaSyncAlt,
} from 'react-icons/fa';
import AdminLogin from './admin/AdminLogin';
import ProjectsManager from './admin/ProjectsManager';
import PostsManager from './admin/PostsManager';
import TestimonialsManager from './admin/TestimonialsManager';
import CertificatesManager from './admin/CertificatesManager';
import SubscribersManager from './admin/SubscribersManager';
import { adminApi } from './admin/adminApi';
import type { AdminTab, OverviewData } from './admin/admin.types';
import { CERTIFICADOS, PROJETOS } from '../data/data';
import { DEPOIMENTOS } from '../data/depoimentos.data';

const TABS: Array<{ id: AdminTab; label: string; Icon: typeof FaChartPie }> = [
  { id: 'overview', label: 'Visão Geral', Icon: FaChartPie },
  { id: 'projects', label: 'Projetos', Icon: FaFolderOpen },
  { id: 'posts', label: 'Artigos', Icon: FaNewspaper },
  { id: 'testimonials', label: 'Depoimentos', Icon: FaCommentDots },
  { id: 'certificates', label: 'Certificados', Icon: FaCertificate },
  { id: 'subscribers', label: 'Inscritos', Icon: FaEnvelopeOpenText },
];

export default function Admin() {
  const [authState, setAuthState] = useState<'checking' | 'unauthenticated' | 'authenticated'>('checking');
  const [requiresEmail, setRequiresEmail] = useState(false);
  const [adminEmail, setAdminEmail] = useState('admin');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setOverviewError(null);
    try {
      const data = await adminApi.getOverview();
      setOverview(data);
    } catch (err) {
      setOverviewError(err instanceof Error ? err.message : 'Erro ao conectar no Neon.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminApi
      .checkAuth()
      .then((res) => {
        if (!active) return;
        setRequiresEmail(Boolean(res.requiresEmail));
        if (res.authenticated) {
          setAdminEmail(res.email || 'admin');
          setAuthState('authenticated');
        } else {
          setAuthState('unauthenticated');
        }
      })
      .catch(() => {
        if (active) setAuthState('unauthenticated');
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authState === 'authenticated') {
      void loadOverview();
    }
  }, [authState, loadOverview]);

  const handleLogout = async () => {
    await adminApi.logout().catch(() => undefined);
    setAuthState('unauthenticated');
    setOverview(null);
  };

  const handleSyncStaticToNeon = async () => {
    if (syncing) return;
    setSyncing(true);
    setSyncMessage(null);
    setOverviewError(null);

    try {
      for (let i = 0; i < PROJETOS.length; i += 1) {
        const p = PROJETOS[i];
        await adminApi.create('projects', {
          id: p.id,
          titulo: p.titulo,
          descricao: p.descricao,
          techs: p.techs,
          categoria: p.categoria || 'Fullstack',
          github: p.github || '',
          demo: p.demo || '',
          demo_disabled: Boolean(p.demoDisabled),
          imagem: typeof p.imagem === 'string' && !p.imagem.startsWith('data:') ? p.imagem : '',
          destaque: Boolean(p.destaque),
          ordem: i,
        });
      }

      for (let i = 0; i < CERTIFICADOS.length; i += 1) {
        const c = CERTIFICADOS[i];
        await adminApi.create('certificates', {
          id: c.id,
          titulo: c.titulo,
          instituicao: c.instituicao,
          arquivo: typeof c.arquivo === 'string' && c.arquivo.startsWith('http') ? c.arquivo : '',
          formato: c.formato,
          emitido_em: c.emitidoEm,
          credencial_url: c.credencialUrl.startsWith('http') ? c.credencialUrl : '',
          categoria: c.categoria,
          ordem: i,
        });
      }

      const existingTestimonials = await adminApi.list<{ nome: string }>('testimonials');
      const existingNames = new Set(existingTestimonials.map((t) => t.nome));
      for (let i = 0; i < DEPOIMENTOS.length; i += 1) {
        const d = DEPOIMENTOS[i];
        if (existingNames.has(d.nome)) continue;
        await adminApi.create('testimonials', {
          nome: d.nome,
          empresa: d.empresa || '',
          projeto: d.projeto || '',
          servico: d.servico || '',
          texto: d.texto || '',
          print_url: typeof d.print === 'string' && d.print.startsWith('http') ? d.print : '',
          ordem: i,
          ativo: true,
        });
      }

      await loadOverview();
      setSyncMessage('Dados estáticos sincronizados com o Neon com sucesso!');
    } catch (err) {
      setOverviewError(err instanceof Error ? err.message : 'Falha ao sincronizar dados.');
    } finally {
      setSyncing(false);
    }
  };

  if (authState === 'checking') {
    return (
      <div className="min-h-dvh bg-[#1C1E1F] text-white flex items-center justify-center text-sm text-white/60">
        Verificando sessão...
      </div>
    );
  }

  if (authState === 'unauthenticated') {
    return (
      <AdminLogin
        requiresEmail={requiresEmail}
        onSuccess={(email) => {
          setAdminEmail(email);
          setAuthState('authenticated');
        }}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-[#1C1E1F] text-white flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-white/10 bg-[#181A1B] p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between lg:mb-8">
            <Link to="/home" className="text-2xl font-bold text-[#70EA58]">
              J<span className="text-white">Dan.</span>
              <span className="ml-2 rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/70">
                Admin
              </span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-3 py-1.5 text-xs text-white/70 hover:text-white"
            >
              <FaSignOutAlt /> Sair
            </button>
          </div>

          <nav className="mt-4 lg:mt-0 flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {TABS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    active
                      ? 'bg-[#70EA58] text-[#1C1E1F] font-bold shadow-lg shadow-[#70EA58]/10'
                      : 'text-white/70 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="text-sm shrink-0" />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block space-y-3 border-t border-white/10 pt-4">
          <div className="text-xs text-white/50 truncate" title={adminEmail}>
            Conectado como <span className="text-white/80 font-medium">{adminEmail}</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/home"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs text-white/70 hover:bg-white/5 hover:text-white"
            >
              <FaExternalLinkAlt className="text-[10px]" /> Ver site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-xs text-red-300 hover:bg-red-500/15"
              title="Sair"
            >
              <FaSignOutAlt />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-6xl w-full mx-auto">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Visão Geral</h1>
                <p className="text-xs text-white/50">
                  Resumo em tempo real do banco PostgreSQL (Neon).
                </p>
              </div>

              <button
                type="button"
                onClick={handleSyncStaticToNeon}
                disabled={syncing}
                className="inline-flex items-center gap-2 rounded-xl border border-[#70EA58]/30 bg-[#70EA58]/10 px-4 py-2.5 text-xs font-semibold text-[#70EA58] hover:bg-[#70EA58]/20 disabled:opacity-50"
              >
                <FaSyncAlt className={syncing ? 'animate-spin' : ''} />
                {syncing ? 'Sincronizando...' : 'Importar dados iniciais para o Neon'}
              </button>
            </div>

            {overviewError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {overviewError}
              </div>
            )}

            {syncMessage && (
              <div className="rounded-xl border border-[#70EA58]/30 bg-[#70EA58]/10 px-4 py-3 text-sm text-[#70EA58]">
                {syncMessage}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: 'Projetos no Neon', value: overview?.counts.projects ?? '—', tab: 'projects' as AdminTab, accent: 'text-[#70EA58]' },
                { label: 'Artigos Publicados', value: overview ? `${overview.counts.publishedPosts} / ${overview.counts.posts}` : '—', tab: 'posts' as AdminTab, accent: 'text-[#FFD138]' },
                { label: 'Depoimentos', value: overview?.counts.testimonials ?? '—', tab: 'testimonials' as AdminTab, accent: 'text-[#F472B6]' },
                { label: 'Certificados', value: overview?.counts.certificates ?? '—', tab: 'certificates' as AdminTab, accent: 'text-[#70EA58]' },
                { label: 'Inscritos Newsletter', value: overview?.counts.subscribers ?? '—', tab: 'subscribers' as AdminTab, accent: 'text-[#FFD138]' },
              ].map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => setActiveTab(card.tab)}
                  className="text-left rounded-2xl border border-white/10 bg-[#25282A]/70 p-5 transition-all hover:border-white/25 hover:bg-[#25282A]"
                >
                  <p className="text-xs text-white/50">{card.label}</p>
                  <p className={`mt-2 text-3xl font-bold ${card.accent}`}>{card.value}</p>
                </button>
              ))}

              <div className="rounded-2xl border border-white/10 bg-[#25282A]/70 p-5 flex flex-col justify-between">
                <div className="flex items-center gap-2 text-xs text-white/50">
                  <FaDatabase className="text-[#70EA58]" />
                  Status do Neon
                </div>
                <p className="mt-2 text-sm font-semibold text-white">
                  {overview?.dbConnected ? 'Conectado e operacional' : 'Aguardando conexão'}
                </p>
              </div>
            </div>

            {overview && overview.recentSubscribers.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#25282A]/60 p-5">
                <h2 className="text-sm font-semibold text-white/80 mb-3">Últimos inscritos</h2>
                <div className="space-y-2">
                  {overview.recentSubscribers.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between rounded-xl bg-[#1C1E1F]/70 px-4 py-2.5 text-xs"
                    >
                      <span className="text-white/90">{sub.email}</span>
                      <span className="text-white/40">
                        {new Date(sub.created_at).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'projects' && <ProjectsManager onMutate={() => void loadOverview()} />}
        {activeTab === 'posts' && <PostsManager onMutate={() => void loadOverview()} />}
        {activeTab === 'testimonials' && <TestimonialsManager onMutate={() => void loadOverview()} />}
        {activeTab === 'certificates' && <CertificatesManager onMutate={() => void loadOverview()} />}
        {activeTab === 'subscribers' && <SubscribersManager onMutate={() => void loadOverview()} />}
      </main>
    </div>
  );
}
