import { useEffect, useMemo, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { FaChevronLeft, FaChevronRight, FaImages, FaTimes } from "react-icons/fa";
import Navbar from "../components/Navbar";

type PublicPost = {
  id: string;
  slug: string;
  titulo: string;
  resumo: string;
  conteudo: string;
  categoria: string;
  tags: string[];
  imagem?: string;
  imagens?: string[];
  created_at: string;
};

function getPostImages(post: PublicPost): string[] {
  return Array.from(
    new Set([post.imagem, ...(post.imagens || [])].filter((u): u is string => Boolean(u && u.trim()))),
  );
}

export default function Blogs({ start = true }: { start?: boolean }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [posts, setPosts] = useState<PublicPost[]>([]);
  const [selectedPost, setSelectedPost] = useState<PublicPost | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);

  useEffect(() => {
    fetch("/api/public")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { posts?: PublicPost[] } | null) => {
        if (data?.posts) setPosts(data.posts);
      })
      .catch(() => undefined);
  }, []);

  const selectedImages = useMemo(
    () => (selectedPost ? getPostImages(selectedPost) : []),
    [selectedPost],
  );

  useEffect(() => {
    if (!selectedPost) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedPost(null);
      } else if (e.key === "ArrowRight" && selectedImages.length > 1) {
        setCarouselIndex((i) => (i + 1) % selectedImages.length);
      } else if (e.key === "ArrowLeft" && selectedImages.length > 1) {
        setCarouselIndex((i) => (i - 1 + selectedImages.length) % selectedImages.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedPost, selectedImages.length]);

  const openPost = (post: PublicPost) => {
    setSelectedPost(post);
    setCarouselIndex(0);
  };

  const groupedByCategory = useMemo(() => {
    const groups = new Map<string, PublicPost[]>();
    for (const post of posts) {
      const cat = post.categoria?.trim() || "Geral";
      const list = groups.get(cat) || [];
      list.push(post);
      groups.set(cat, list);
    }
    return Array.from(groups.entries());
  }, [posts]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (status === "sending") return;
    setStatus("sending");

    try {
      const response = await fetch("/api/public", {
        method: "POST",
        body: JSON.stringify({ email }),
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        setStatus("error");
        return;
      }

      setStatus("success");
      setEmail("");
    } catch (error) {
      console.error("Falha ao enviar inscrição:", error);
      setStatus("error");
    }
  };

  return (
    <section
      id="blogs"
      className="relative flex flex-col min-h-[100dvh] bg-[#1B1D1F] bg-[linear-gradient(to_bottom,transparent_0%,transparent_75%,rgba(47,49,52,0.5)_90%,#2F3134_100%)] font-['Inter'] text-white"
    >
      <Navbar />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={start ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col items-center justify-center px-4 py-10 text-center"
      >
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-[#F472B6]">
            Conteúdo & Conhecimento
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-5xl">
            Artigos & Insights
          </h2>
          <div className="mx-auto mt-4 h-1 w-16 rounded-full bg-[#7ED957]" />
        </div>

        {posts.length > 0 ? (
          <div className="w-full space-y-12">
            {/* Posts separados por categoria */}
            <div className="space-y-12 text-left">
              {groupedByCategory.map(([categoryName, categoryPosts]) => (
                <div key={categoryName} className="space-y-5">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <h3 className="text-xl font-bold text-white sm:text-2xl">
                      {categoryName}
                    </h3>
                    <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-white/60">
                      {categoryPosts.length} {categoryPosts.length === 1 ? "post" : "posts"}
                    </span>
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {categoryPosts.map((post) => {
                      const imgs = getPostImages(post);
                      const cover = imgs[0];
                      return (
                        <article
                          key={post.id}
                          onClick={() => openPost(post)}
                          className="cursor-pointer rounded-2xl border border-white/10 bg-[#25282A]/70 p-5 transition-all hover:-translate-y-1 hover:border-[#7ED957]/50"
                        >
                          {cover && (
                            <div className="relative mb-4 flex h-56 w-full items-center justify-center rounded-xl bg-[#141618] p-2">
                              <img
                                src={cover}
                                alt={post.titulo}
                                className="max-h-full max-w-full object-contain"
                              />
                              {imgs.length > 1 && (
                                <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                                  <FaImages className="text-[10px] text-[#7ED957]" />
                                  {imgs.length} fotos
                                </span>
                              )}
                            </div>
                          )}
                          <span className="rounded-full bg-[#7ED957]/15 px-3 py-1 text-[11px] font-semibold text-[#7ED957]">
                            {categoryName}
                          </span>
                          <h4 className="mt-3 text-lg font-bold text-white">{post.titulo}</h4>
                          {post.resumo && (
                            <p className="mt-2 text-sm text-white/60 line-clamp-3">{post.resumo}</p>
                          )}
                          <p className="mt-4 text-xs text-white/40">
                            {new Date(post.created_at).toLocaleDateString("pt-BR")}
                          </p>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="mx-auto w-full max-w-xl rounded-2xl border border-white/10 bg-[#25282A]/50 p-6 shadow-2xl backdrop-blur-md">
              <p className="text-sm font-medium text-white/80">
                Receba novos artigos diretamente no seu e-mail:
              </p>
              <div className="mt-4">
                {status === "success" ? (
                  <div className="rounded-xl bg-[#7ED957]/10 p-4 text-sm font-medium text-[var(--green)] border border-[#7ED957]/20">
                    Obrigado! Você será avisado quando novos artigos forem lançados ;)
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
                    <input
                      type="email"
                      name="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Seu melhor e-mail"
                      required
                      className="flex-1 rounded-xl border border-white/10 bg-[#1B1D1F] px-4 py-3 text-sm text-white placeholder-white/40 focus:border-[#7ED957] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={status === "sending"}
                      className="rounded-xl bg-[#7ED957] px-6 py-3 text-sm font-bold text-[#1B1D1F] transition-transform hover:scale-105 active:scale-95"
                    >
                      {status === "sending" ? "Enviando..." : "Avise-me"}
                    </button>
                    {status === "error" && (
                      <p className="text-sm text-red-300 sm:basis-full" role="alert">
                        Não foi possível enviar agora. Verifique sua conexão e tente novamente.
                      </p>
                    )}
                  </form>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#25282A]/50 p-6 shadow-2xl backdrop-blur-md sm:p-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/5 text-[#F5C518]">
              <svg
                viewBox="0 0 48 48"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                aria-hidden="true"
                className="h-7 w-7"
              >
                <polygon points="24,3 44,14 44,34 24,45 4,34 4,14" />
                <polyline points="4,14 24,26 44,14" />
                <line x1="24" y1="26" x2="24" y2="45" />
                <polyline points="4,34 24,22 44,34" />
              </svg>
            </div>

            <h3 className="mt-5 text-xl font-semibold text-[var(--yellow)]">
              Nada por aqui ainda...
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-white/60 sm:text-base">
              Estou preparando conteúdos sobre desenvolvimento Fullstack, arquitetura e boas práticas. Cadastre-se para ser avisado.
            </p>

            <div className="mt-7">
              {status === "success" ? (
                <div className="rounded-xl bg-[#7ED957]/10 p-4 text-sm font-medium text-[var(--green)] border border-[#7ED957]/20">
                  Obrigado! Você será avisado quando o primeiro artigo for lançado ;)
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="email"
                    name="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Seu melhor e-mail"
                    required
                    className="flex-1 rounded-xl border border-white/10 bg-[#1B1D1F] px-4 py-3 text-sm text-white placeholder-white/40 focus:border-[#7ED957] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={status === "sending"}
                    className="rounded-xl bg-[#7ED957] px-6 py-3 text-sm font-bold text-[#1B1D1F] transition-transform hover:scale-105 active:scale-95"
                  >
                    {status === "sending" ? "Enviando..." : "Avise-me"}
                  </button>
                  {status === "error" && (
                    <p className="text-sm text-red-300 sm:basis-full" role="alert">
                      Não foi possível enviar agora. Verifique sua conexão e tente novamente.
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>
        )}
      </motion.div>

      {selectedPost && (
        <div
          onClick={() => setSelectedPost(null)}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 p-3 sm:p-6 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#70EA58]/25 bg-gradient-to-br from-[#232629] via-[#1B1D1F] to-[#151719] text-left shadow-[0_0_70px_-15px_rgba(112,234,88,0.28)]"
          >
            {/* Faixa superior assinatura JDAN */}
            <div className="h-1 w-full shrink-0 bg-gradient-to-r from-[#70EA58] via-[#FFD138] to-[#F472B6]" />

            <div
              className={`grid flex-1 min-h-0 overflow-y-auto md:overflow-hidden ${selectedImages.length > 0 ? "md:grid-cols-12" : ""
                }`}
            >
              {/* Coluna esquerda: palco das fotos com blur ambiente e foto 100% inteira */}
              {selectedImages.length > 0 && (
                <div className="flex flex-col justify-between gap-3 border-b border-white/10 bg-[#121416] p-4 sm:p-5 md:col-span-6 md:border-b-0 md:border-r">
                  <div className="relative flex h-[300px] sm:h-[380px] md:h-[440px] w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#0D0E10]">
                    <img
                      src={selectedImages[carouselIndex]}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-2xl"
                    />
                    <img
                      src={selectedImages[carouselIndex]}
                      alt={`${selectedPost.titulo} - foto ${carouselIndex + 1}`}
                      className="relative z-10 max-h-full max-w-full rounded-xl object-contain p-2 drop-shadow-[0_12px_30px_rgba(0,0,0,0.7)]"
                    />

                    {selectedImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setCarouselIndex(
                              (i) => (i - 1 + selectedImages.length) % selectedImages.length,
                            )
                          }
                          className="absolute left-3 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/15 bg-black/75 p-2.5 text-white/90 backdrop-blur-md transition-all hover:border-[#70EA58] hover:text-[#70EA58]"
                          aria-label="Foto anterior"
                        >
                          <FaChevronLeft className="text-xs" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCarouselIndex((i) => (i + 1) % selectedImages.length)
                          }
                          className="absolute right-3 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/15 bg-black/75 p-2.5 text-white/90 backdrop-blur-md transition-all hover:border-[#70EA58] hover:text-[#70EA58]"
                          aria-label="Próxima foto"
                        >
                          <FaChevronRight className="text-xs" />
                        </button>
                        <span className="absolute bottom-3 right-3 z-20 rounded-full border border-white/15 bg-black/80 px-3 py-1 text-[11px] font-semibold text-[#70EA58] backdrop-blur-md">
                          {carouselIndex + 1} / {selectedImages.length}
                        </span>
                      </>
                    )}
                  </div>

                  {selectedImages.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {selectedImages.map((imgUrl, idx) => {
                        const active = idx === carouselIndex;
                        return (
                          <button
                            key={`${imgUrl}-${idx}`}
                            type="button"
                            onClick={() => setCarouselIndex(idx)}
                            className={`flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-[#0D0E10] p-1 transition-all ${active
                              ? "border-[#70EA58] ring-2 ring-[#70EA58]/30"
                              : "border-white/10 opacity-55 hover:opacity-100"
                              }`}
                          >
                            <img
                              src={imgUrl}
                              alt={`Miniatura ${idx + 1}`}
                              className="max-h-full max-w-full object-contain"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Coluna direita: conteúdo editorial com identidade JDAN */}
              <div
                className={`flex flex-col min-h-0 ${selectedImages.length > 0 ? "md:col-span-6" : ""
                  }`}
              >
                <div className="flex items-center justify-between gap-4 border-b border-white/10 bg-white/[0.02] px-6 py-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-extrabold tracking-tight text-[#70EA58]">
                      J<span className="text-white">Dan.</span>
                    </span>
                    <span className="text-white/20">•</span>
                    <span className="rounded-full border border-[#70EA58]/30 bg-[#70EA58]/15 px-3 py-0.5 text-xs font-semibold text-[#70EA58]">
                      {selectedPost.categoria}
                    </span>
                    <span className="text-xs text-white/45">
                      {new Date(selectedPost.created_at).toLocaleDateString("pt-BR")}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedPost(null)}
                    className="rounded-xl border border-white/10 bg-white/5 p-2 text-white/70 transition-colors hover:border-[#F472B6]/40 hover:bg-[#F472B6]/10 hover:text-white"
                    aria-label="Fechar"
                  >
                    <FaTimes className="text-sm" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-5">
                  <div>
                    <h3 className="text-2xl font-extrabold leading-tight text-white sm:text-3xl">
                      {selectedPost.titulo}
                    </h3>
                    {selectedPost.resumo && (
                      <p className="mt-3 border-l-2 border-[#70EA58] pl-3.5 text-sm leading-relaxed text-white/75 sm:text-base">
                        {selectedPost.resumo}
                      </p>
                    )}
                  </div>

                  <div className="h-px bg-gradient-to-r from-[#70EA58]/30 via-white/10 to-transparent" />

                  <div className="whitespace-pre-wrap text-[15px] leading-7 text-white/85">
                    {selectedPost.conteudo || selectedPost.resumo}
                  </div>

                  {selectedPost.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
                      {selectedPost.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-lg border border-[#FFD138]/20 bg-[#FFD138]/10 px-2.5 py-1 text-xs font-medium text-[#FFD138]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
