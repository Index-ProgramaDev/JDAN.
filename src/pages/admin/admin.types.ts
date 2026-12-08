export type AdminTab =
  | 'overview'
  | 'projects'
  | 'posts'
  | 'testimonials'
  | 'certificates'
  | 'subscribers';

export type AdminProject = {
  id: string;
  titulo: string;
  descricao: string;
  techs: string[];
  categoria: 'Fullstack' | 'Frontend' | 'Mobile' | 'Backend' | string;
  github: string;
  demo: string;
  demo_disabled: boolean;
  imagem: string;
  destaque: boolean;
  ordem: number;
  created_at?: string;
  updated_at?: string;
};

export type AdminPost = {
  id: string;
  slug: string;
  titulo: string;
  resumo: string;
  conteudo: string;
  categoria: string;
  tags: string[];
  imagem: string;
  imagens?: string[];
  publicado: boolean;
  created_at?: string;
  updated_at?: string;
};

export type AdminTestimonial = {
  id: string;
  nome: string;
  empresa: string;
  projeto: string;
  servico: string;
  texto: string;
  print_url: string;
  ordem: number;
  ativo: boolean;
  created_at?: string;
  updated_at?: string;
};

export type AdminCertificate = {
  id: string;
  titulo: string;
  instituicao: string;
  arquivo: string;
  formato: 'imagem' | 'pdf';
  emitido_em: string;
  credencial_url: string;
  categoria: string;
  ordem: number;
  created_at?: string;
  updated_at?: string;
};

export type AdminSubscriber = {
  id: string;
  email: string;
  created_at: string;
};

export type OverviewData = {
  dbConnected: boolean;
  counts: {
    projects: number;
    posts: number;
    publishedPosts: number;
    testimonials: number;
    certificates: number;
    subscribers: number;
  };
  recentSubscribers: AdminSubscriber[];
};
