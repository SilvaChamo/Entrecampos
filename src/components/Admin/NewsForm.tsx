'use client';

import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { supabase, SITE_ID } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import ImageChooser, { uploadToLibrary, type ChosenImage } from '@/components/Admin/ImageChooser';
import CropDialog from '@/components/Admin/CropDialog';
import { TITLE_MAX } from '@/lib/news-limits';
import { redesMarcadas } from '@/lib/news-status';
import NewsPreview from '@/components/Admin/NewsPreview';
import SocialNetworks, { SOCIAL_LABEL, isActive, type SocialNet, type SocialInfo } from '@/components/Admin/SocialNetworks';
import AdminSelect from '@/components/Admin/AdminSelect';
import type { Recorte } from '@/lib/news-extras';
import { hasPermission } from '@/lib/permissions';
import { cropImage, type CropRect } from '@/lib/client-image';
import dynamic from 'next/dynamic';
import Spinner from '@/components/Common/Spinner';
import {
  ImageIcon,
  Key,
  UserRound,
  Eye,
  Calendar,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  Crop,
  RefreshCw,
  RotateCcw,
  Trash2
} from 'lucide-react';

const ESTADOS = [['published', 'Publicar'], ['pending', 'Pendente para revisão'], ['draft', 'Rascunho'], ['archived', 'Arquivar']];
const ESTADOS_FORA = { scheduled: 'Agendada', trash: 'No lixo' } as Record<string, string>; // só aparecem se a notícia já estiver assim
const ACCOES = { published: 'Publicar', pending: 'Enviar', draft: 'Guardar', archived: 'Arquivar' } as Record<string, string>;

/** Botão sobre a foto de destaque: só o ícone; ao apontar aparece a palavra que diz o que faz. */
function BotaoFoto({ label, icon: Icon, onClick, className = 'hover:bg-black/80' }: { label: string; icon: typeof Crop; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={`group relative flex h-9 w-9 items-center justify-center bg-black/55 text-white ${className}`}>
      <Icon className="h-4 w-4" />
      <span aria-hidden className="pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap bg-[#1d2327] px-2 py-1 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{label}</span>
    </button>
  );
}

// O editor só corre no navegador
// O editor de texto é pesado: começa a descarregar assim que este ficheiro carrega (antes de o formulário aparecer) e, enquanto
// não chega, mostra uma caixa com o aviso em vez de um espaço em branco.
const loadRichEditor = () => import('@/components/Admin/RichEditor');
if (typeof window !== 'undefined') void loadRichEditor();
const RichEditor = dynamic(loadRichEditor, {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 text-[13px] text-[#50575e]">
      <Spinner size={32} className="mx-auto" />
      A carregar o editor de texto…
    </div>
  ),
});

const CATEGORIES = [
  'Fruticultura', 'Gestão agrícola', 'Histórias inspiradoras',
  'Inclusao feminina', 'Infra-estruturas', 'Inovação', 'Agricultura', 'Comunidade',
  // Categorias do site online (entrecamposblog.com)
  'Sector público', 'Ambiente', 'Turismo rural', 'Desenvolvimento local', 'Apoio comunitário', 'Mulher agrário', 'Curiosidade',
  'Agro-negócio', 'Oportunidades', 'Receitas',
  // Categorias que chegam da Base de Dados Agro
  'Notícia', 'Evento', 'Guia', 'Internacional', 'Política Agrária', 'Recursos'
];

// Compara categorias sem depender de maiúsculas, acentos ou hífenes ("agro-negocio" = "Agro-negócio").
// Nomes de categoria mudados no painel: o nome novo (em forma de endereço) é a categoria de sempre. Chega com a lista de categorias.
let RENAMED: Record<string, string> = {};
const catKey = (v: string) => {
  const key = v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const base = key === 'entrevsta' ? 'entrevista' : key === 'sector-agrario' ? 'sector-publico' : key; // entrevsta: erro de escrita antigo; Sector agrário passou a Sector público
  return RENAMED[base] ?? base;
};

const isReserved = (v: string) => ['opiniao', 'editorial'].includes(catKey(v));

/** Cabeçalho de um card da barra lateral: a seta recolhe/expande o conteúdo. */
function CollapsibleHeader({ title, open, onToggle, onUp, onDown }: { title: string; open: boolean; onToggle: () => void; onUp?: () => void; onDown?: () => void }) {
  return (
    <div
      className={`p-2.5 bg-white flex justify-between items-center cursor-pointer ${open ? 'border-b border-[#ccd0d4]' : ''}`}
      onClick={onToggle}
    >
      <h2 className="font-semibold text-[14px] text-[#1d2327]">{title}</h2>
      <div className="flex items-center gap-1">
      {([['cima', onUp, ArrowUp], ['baixo', onDown, ArrowDown]] as const).map(([dir, move, Icon]) => (
        <button key={dir} type="button" disabled={!move} title={'Mover para ' + dir} aria-label={'Mover ' + title + ' para ' + dir}
          onClick={(e) => { e.stopPropagation(); move?.(); }}
          className="p-0.5 text-gray-500 hover:text-[#1d2327] disabled:cursor-default disabled:opacity-30">
          <Icon className="w-4 h-4" />
        </button>
      ))}
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${open ? 'Recolher' : 'Expandir'} ${title}`}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className="p-0.5 text-gray-500 hover:text-[#1d2327]"
      >
        <ChevronUp className={`w-4 h-4 transition-transform duration-200 ${open ? '' : 'rotate-180'}`} />
      </button>
      </div>
    </div>
  );
}

const CARD_ORDER = ['publish', 'social', 'categories', 'image'];
const CARD_ORDER_KEY = 'ec-news-card-order';

type SocialResult = { network: SocialNet; status: 'ok' | 'erro' | 'ignorado' | 'ja'; message: string };

interface NewsFormProps {
  initialData?: any;
  isEdit?: boolean;
}

export default function NewsForm({ initialData, isEdit = false }: NewsFormProps) {
  const router = useRouter();
  // Dentro de Opinião → Editorial o artigo é um editorial: começa com essa categoria e volta à lista dos editoriais.
  const editorial = usePathname().startsWith('/admin/opiniao/editorial');
  const { user: authUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [isImageSelectorOpen, setIsImageSelectorOpen] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [originalImage, setOriginalImage] = useState<string | null>(null); // foto antes do recorte, para a repor
  const [cropRect, setCropRect] = useState<CropRect | null>(null); // área recortada, para a voltar a editar
  const forgetCrop = () => { setOriginalImage(null); setCropRect(null); };
  // Foto vinda do computador: aparece logo e segue para a biblioteca em segundo plano.
  const pendingImage = useRef<Promise<string> | null>(null);
  const [imageStatus, setImageStatus] = useState<'' | 'uploading' | 'failed'>('');

  const chooseImage = (img: ChosenImage) => {
    setFormData((prev) => ({ ...prev, image_url: img.url }));
    if (!img.uploading) { pendingImage.current = null; setImageStatus(''); return; }
    setImageStatus('uploading');
    const job = img.uploading;
    pendingImage.current = job;
    job
      .then((finalUrl) => {
        setOriginalImage((o) => (o === img.url ? finalUrl : o)); // recortada antes de acabar o envio
        if (pendingImage.current !== job) return; // entretanto escolheu outra foto
        pendingImage.current = null;
        setImageStatus('');
        setFormData((prev) => (prev.image_url === img.url ? { ...prev, image_url: finalUrl } : prev));
      })
      .catch(() => { if (pendingImage.current === job) setImageStatus('failed'); });
  };
  const cropFeatured = async (rect: CropRect) => {
    setCropOpen(false);
    try {
      const source = originalImage || formData.image_url; // recorta sempre a partir da foto original
      const file = await cropImage(source, rect, 'destaque-recorte');
      chooseImage({ url: URL.createObjectURL(file), uploading: uploadToLibrary(file, formData.title) });
      setOriginalImage(source);
      setCropRect(rect);
    } catch (err) {
      alert((err as Error).message || 'Não foi possível recortar a foto.');
    }
  };
  const [lockModifiedDate, setLockModifiedDate] = useState(false);
  // Cards da barra lateral recolhidos (a chave é o nome do card).
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const toggleCard = (key: string) => setCollapsed((c) => ({ ...c, [key]: !c[key] }));

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    content: '',
    summary: '',
    category: editorial ? 'editorial' : 'agricultura',
    categories: [editorial ? 'editorial' : 'agricultura'] as string[],
    featured: false,
    suggest: false,
    image_url: '',
    image_caption: '',
    date: new Date().toISOString(),
    estado: '', // escolhido no selector; vazio = o de origem
    autor: '' // conta escolhida para assinar; vazio = fica o autor actual
  });

  // Estado da notícia: o selector começa no estado actual; quem não publica começa em «Pendente para revisão» e não tem «Publicar».
  const canPublish = hasPermission(authUser?.role ?? '', 'publicar_artigos');
  const currentStatus = isEdit ? String(initialData?.status || 'published').toLowerCase() : '';
  const status = formData.estado || (canPublish ? currentStatus || 'published' : 'pending');
  const estados = ESTADOS.filter(([v]) => canPublish || v !== 'published');
  if (!estados.some(([v]) => v === status)) estados.push([status, ESTADOS_FORA[status] ?? status]);
  const estadoNome = estados.find(([v]) => v === status)?.[1];
  const accao = isEdit && status === currentStatus ? 'Actualizar' : ACCOES[status] ?? 'Actualizar';

  // Trocar o autor (só ao editar, e só o administrador).
  const trocaAutor = isEdit && authUser?.role === 'admin';
  const [autores, setAutores] = useState<{ id: string; nome: string; rotulo: string }[]>([]);
  useEffect(() => {
    if (!trocaAutor) return;
    fetch('/api/admin/news/authors', { credentials: 'include', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setAutores(data?.autores ?? []))
      .catch(() => {});
  }, [trocaAutor]);

  // Ao ir à galeria escolher uma foto sai-se desta página: guarda-se o que já está escrito e repõe-se ao voltar.
  const saveDraft = () => {
    try {
      sessionStorage.setItem('ec-news-draft', JSON.stringify({ path: window.location.pathname, ts: Date.now(), formData: { ...formData, image_url: (formData.image_url || '').startsWith('blob:') ? '' : (formData.image_url || '') } }));
    } catch { /* sem armazenamento */ }
  };

  const saveDraftRef = useRef(saveDraft);
  useEffect(() => { saveDraftRef.current = saveDraft; });
  useEffect(() => {
    const h = () => saveDraftRef.current();
    window.addEventListener('ec-news-save-draft', h); // o editor de texto pede-o antes de ir à galeria
    return () => window.removeEventListener('ec-news-save-draft', h);
  }, []);


  // Volta da galeria: o rascunho lê-se uma só vez (o React em desenvolvimento corre os efeitos duas vezes: se o rascunho
  // se perdesse na 1.ª, a 2.ª repunha a notícia gravada e as alterações por gravar desapareciam).
  const draftRef = useRef<{ formData?: Record<string, unknown>; pick?: { target?: string; url?: string } } | null | undefined>(undefined);
  const readDraft = () => {
    if (draftRef.current !== undefined) return draftRef.current;
    draftRef.current = null;
    try {
      const raw = sessionStorage.getItem('ec-news-draft');
      if (!raw) return null;
      const d = JSON.parse(raw) as { path?: string; ts?: number; formData?: Record<string, unknown> };
      sessionStorage.removeItem('ec-news-draft');
      if (d.path !== window.location.pathname || !d.formData || Date.now() - (d.ts ?? 0) > 3600_000) return null;
      let pick: { target?: string; url?: string } | undefined;
      const res = sessionStorage.getItem('ec-pick-result');
      if (res) {
        const r = JSON.parse(res) as { target?: string; url?: string };
        if (r.target === 'featured' && r.url) { sessionStorage.removeItem('ec-pick-result'); pick = r; }
      }
      draftRef.current = { formData: d.formData, pick };
    } catch { /* rascunho inválido: ignora */ }
    return draftRef.current;
  };

  // Notícia aberta para edição, ou rascunho reposto ao voltar da galeria (se escolheu a foto de destaque, aplica-a; a foto
  // do texto é tratada pelo editor).
  useEffect(() => {
    if (isEdit && !initialData) return;
    let next: Record<string, unknown> = {};
    if (initialData) {
      const list = Array.isArray(initialData.categories) && initialData.categories.length ? initialData.categories : [initialData.category || 'agricultura'];
      next = { ...initialData, categories: list, image_url: initialData.image_url ?? '', image_caption: initialData.image_caption ?? '', summary: initialData.summary ?? '', content: initialData.content ?? '' };
    }
    const d = readDraft();
    if (d?.formData) next = { ...next, ...d.formData };
    if (d?.pick?.url) next.image_url = d.pick.url;
    if (Object.keys(next).length) setFormData((prev) => ({ ...prev, ...next }));
    // Recorte gravado antes: volta a poder editar-se ou repor-se, se a foto ainda for a mesma.
    const crop = initialData?.recorte as Recorte | null | undefined;
    if (crop && next.image_url === crop.url) { setOriginalImage(crop.original); setCropRect(crop.rect); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialData, isEdit]);

  // Ao editar, a caixa "Sugestão de leitura" abre marcada se a notícia já está activada nas sugestões.
  useEffect(() => {
    const slug = initialData?.slug;
    if (!isEdit || !slug) return;
    let alive = true;
    fetch('/api/admin/news/suggestions', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { slugs?: string[] } | null) => alive && body?.slugs && setFormData((prev) => ({ ...prev, suggest: body.slugs!.includes(slug) })))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [initialData?.slug, isEdit]);

  // Gerar slug automaticamente a partir do título (só se não for edição)
  useEffect(() => {
    if (!isEdit && !formData.slug && formData.title) {
      const generatedSlug = formData.title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
      setFormData(prev => ({ ...prev, slug: generatedSlug }));
    }
  }, [formData.title, isEdit, formData.slug]);

  const titleRef = useRef<HTMLTextAreaElement>(null);
  // Ajusta a altura do título ao texto (e quando a largura do painel muda).
  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    const fit = () => {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight + 2}px`;
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [formData.title]);

  // Colunista (nível próprio ou somado a outro): só escreve artigos de Opinião, por isso não tem os cards de categorias nem de imagem de destaque.
  // Quem escreve notícias não escreve Opinião. O servidor impõe as mesmas regras ao gravar.
  const [isColumnist, setIsColumnist] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    fetch('/api/admin/users/me', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { setIsColumnist(data?.user?.colunista === true); setIsAdmin(data?.user?.isAdmin === true); })
      .catch(() => {});
  }, []);

  // Categorias reais (as do menu e as que já têm notícias): vêm do servidor; a lista fixa serve só de plano B.
  const [categoryLabels, setCategoryLabels] = useState<string[]>(CATEGORIES);
  useEffect(() => {
    fetch('/api/admin/categories', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        RENAMED = (data?.aliases ?? {}) as Record<string, string>;
        const labels = ((data?.options ?? []) as { label: string }[]).map((o) => o.label);
        if (labels.length > 0) setCategoryLabels(labels);
      })
      .catch(() => {});
  }, []);

  // Redes sociais: só quem pode publicar as vê. As que já receberam esta notícia não se repetem; as outras activas vêm marcadas só na primeira publicação.
  const [social, setSocial] = useState<{ networks: SocialInfo[] } | null>(null);
  const [socialFlip, setSocialFlip] = useState<SocialNet[]>([]);
  const [activating, setActivating] = useState<SocialNet | null>(null);
  const newsId = isEdit ? (initialData?.id as string | undefined) : undefined;
  const loadSocial = useCallback(async (fresh = false) => {
    if (isEdit && !newsId) return;
    try {
      const query = new URLSearchParams({ ...(newsId ? { id: newsId } : {}), ...(fresh ? { fresh: '1' } : {}) });
      const res = await fetch(`/api/admin/news/share?${query}`, { credentials: 'include', cache: 'no-store' });
      const d = res.ok ? await res.json() : null;
      if (d && Array.isArray(d.networks)) setSocial(d);
    } catch { /* sem resposta: o card fica como estava */ }
  }, [isEdit, newsId]);
  useEffect(() => {
    void loadSocial();
    // Quem foi ligar uma rede a Redes sociais vê-a assim que volta a este separador.
    const back = () => { if (document.visibilityState === 'visible') void loadSocial(true); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [loadSocial]);
  const socialPick = redesMarcadas((social?.networks ?? []).filter((n) => isActive(n) && !n.shared).map((n) => n.network), socialFlip, currentStatus);
  const toggleSocial = (n: SocialNet) => setSocialFlip((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));
  const activateSocial = async (n: SocialNet) => {
    setActivating(n);
    try {
      const res = await fetch('/api/admin/redes-sociais', { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [n]: true }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'Erro ao activar a rede.');
      setSocialFlip((p) => p.filter((x) => x !== n));
      await loadSocial();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setActivating(null);
    }
  };

  // Posição dos cards da barra lateral: fica guardada neste navegador.
  const [cardOrder, setCardOrder] = useState<string[]>(CARD_ORDER);
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(CARD_ORDER_KEY) || '[]');
      if (!Array.isArray(saved)) return;
      const valid = CARD_ORDER.filter((c) => saved.includes(c)).sort((a, b) => saved.indexOf(a) - saved.indexOf(b));
      setCardOrder([...valid, ...CARD_ORDER.filter((c) => !valid.includes(c))]);
    } catch { /* sem armazenamento: fica a ordem normal */ }
  }, []);
  const visibleCards = cardOrder.filter((c) => (c === 'social' ? !!social : c === 'publish' || !isColumnist));
  const moveCard = (key: string, step: -1 | 1) => {
    const other = visibleCards[visibleCards.indexOf(key) + step];
    if (!other) return undefined;
    return () => {
      const next = cardOrder.map((c) => (c === key ? other : c === other ? key : c));
      setCardOrder(next);
      try { localStorage.setItem(CARD_ORDER_KEY, JSON.stringify(next)); } catch { /* sem armazenamento */ }
    };
  };
  const cardPosition = (key: string) => ({ order: cardOrder.indexOf(key) });

  // Nova categoria escrita aqui: fica marcada já e passa a existir quando a notícia é guardada.
  const [newCategory, setNewCategory] = useState('');
  const [categoryNote, setCategoryNote] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const addedCategories = useRef<string[]>([]);
  const addCategory = () => {
    const name = newCategory.trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!catKey(name)) return;
    if (!isAdmin && catKey(name) === 'opiniao') { setCategoryNote('Opinião é só para colunistas'); return; }
    if (!isAdmin && catKey(name) === 'editorial') { setCategoryNote('Editorial é só para o administrador'); return; }
    const existing = categoryLabels.find((k) => catKey(k) === catKey(name));
    if (!existing) {
      addedCategories.current.push(name);
      setCategoryLabels((prev) => [...prev, name]);
    }
    if (!formData.categories.some((c) => catKey(c) === catKey(name))) toggleCategory(existing ?? name);
    setCategoryNote(existing ? `«${existing}» já existia: foi marcada.` : `«${name}» acrescentada e marcada. Fica a existir quando guardar a notícia.`);
    setNewCategory('');
    setAddingCategory(false);
  };

  // Várias categorias: a primeira escolhida é a principal (`category`); tem de sobrar pelo menos uma.
  const toggleCategory = (cat: string) => {
    const key = cat.toLowerCase();
    setFormData((prev) => {
      const current = prev.categories;
      // Opinião e Editorial ficam sozinhas: são a categoria principal do artigo, não um extra de uma notícia.
      const next = current.some((c) => catKey(c) === catKey(cat)) ? current.filter((c) => catKey(c) !== catKey(cat)) : !isAdmin ? [...current, key] : isReserved(cat) ? [key] : [...current.filter((c) => !isReserved(c)), key];
      if (next.length === 0) return prev;
      return { ...prev, categories: next, category: next[0] };
    });
  };

  // O administrador escolhe também Opinião e Editorial.
  const labels = isAdmin ? [...categoryLabels, ...['Opinião', 'Editorial'].filter((n) => !categoryLabels.some((k) => catKey(k) === catKey(n)))] : categoryLabels;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Se a foto ainda está a seguir para a biblioteca, espera só o que falta (normalmente já terminou).
      let imageUrl: string = formData.image_url || '';
      if (pendingImage.current) {
        try { imageUrl = (await pendingImage.current) || ''; } catch { throw new Error('A foto não chegou à biblioteca. Escolha-a de novo.'); }
      } else if (imageUrl.startsWith('blob:')) throw new Error('A foto ainda não foi enviada. Escolha-a de novo.');
      // Buscar o utilizador actual do Supabase para obter o ID real
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      
      // Usar a nossa nova action server-side para contornar problemas de RLS na view/tabela
      const response = await fetch('/api/admin/news/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          ...(isColumnist ? { category: 'Opinião', categories: ['opiniao'], featured: false, suggest: false } : {}),
          image_url: imageUrl,
          recorte: originalImage && cropRect ? { original: originalImage, rect: cropRect } : null,
          status: authUser ? status : undefined,
          isEdit,
          site_id: SITE_ID,
          author_id: currentUser?.id || authUser?.id || null
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erro ao guardar a notícia');
      }

      const result = await response.json().catch(() => ({}));

      // O endereço da categoria nova não leva acentos: guarda-se o nome como foi escrito, para o site o mostrar assim.
      for (const name of addedCategories.current) {
        const slug = catKey(name);
        const semNome = slug.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()); // o que o site mostraria sozinho
        if (name === semNome || !formData.categories.some((c) => catKey(c) === slug)) continue;
        await fetch('/api/admin/categories/names', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, name }) }).catch(() => {});
      }

      // A notícia já está no site. Partilhar nas redes é um passo à parte: se falhar, a publicação não se desfaz.
      let socialText = '';
      const savedId = (result.data?.[0]?.id as string | undefined) || newsId;
      if (status === 'published' && socialPick.length > 0 && savedId) {
        try {
          const sres = await fetch('/api/admin/news/share', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: savedId, networks: socialPick }),
          });
          const sdata = await sres.json().catch(() => ({}));
          if (!sres.ok) throw new Error(sdata.error || 'Erro ao partilhar nas redes.');
          const mark = { ok: '✔', erro: '✖', ignorado: '–', ja: '–' } as const;
          socialText = `\n\nRedes sociais:\n${(sdata.results as SocialResult[]).map((r) => `${mark[r.status]} ${SOCIAL_LABEL[r.network]}: ${r.message}`).join('\n')}`;
        } catch (e: any) {
          socialText = `\n\nRedes sociais: ✖ não foi possível partilhar (${e.message}). A notícia ficou publicada no site.`;
        }
      }
      alert(`${editorial ? `Editorial ${isEdit ? 'actualizado' : 'criado'}` : `Notícia ${isEdit ? 'actualizada' : 'criada'}`} com sucesso!${result.warning ? `\n\n${result.warning}` : ''}${socialText}`);
      router.push(isColumnist ? '/admin/meus-artigos' : editorial ? '/admin/opiniao/editorial' : '/admin/noticias');
    } catch (err: any) {
      alert('Erro ao guardar: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="text-[#2c3338] w-full p-3 sm:p-6">
      <div className="flex items-center gap-2 mb-4">
        <h1 className="text-[20px] sm:text-[23px] font-normal text-[#1d2327]">
          {editorial ? (isEdit ? 'Editar editorial' : 'Adicionar editorial') : isEdit ? 'Editar artigo' : 'Adicionar artigo'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row gap-5">
        {/* Main Content Area */}
        <div className="min-w-0 flex-1 space-y-5">
          {/* Título: campo de texto que cresce com o que se escreve e que também se pode redimensionar à mão (puxar o canto). Enter não cria linha nova. */}
          <textarea
            ref={titleRef}
            rows={1}
            placeholder="Adicionar título"
            required
            maxLength={TITLE_MAX}
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value.replace(/\s*\n+\s*/g, ' ') })}
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            className="block w-full min-h-[50px] resize-y overflow-auto px-3 py-2.5 text-[1.25rem] leading-snug bg-white border border-[#8c8f94] rounded-[6px] outline-none focus:border-[#00a651] focus:ring-1 focus:ring-[#00a651] shadow-[inset_0_1px_2px_rgba(0,0,0,0.07)]"
          />

          <div className="bg-white border border-[#ccd0d4] rounded-[8px] overflow-hidden">
            <RichEditor
              value={formData.content}
              newsTitle={formData.title}
              onChange={(val) => setFormData((prev) => ({ ...prev, content: val }))}
            />
          </div>

          <div className="bg-white border border-[#ccd0d4] rounded-[8px] overflow-hidden shadow-sm">
            <div className="p-3 border-b border-[#ccd0d4] bg-white flex justify-between items-center cursor-pointer">
              <h2 className="font-semibold text-[14px] text-[#1d2327]">Excerto (Resumo)</h2>
              <ChevronUp className="w-4 h-4 text-gray-500" />
            </div>
            <div className="p-4 bg-white">
              <textarea
                rows={3}
                required={status !== 'draft'}
                value={formData.summary}
                onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                className="w-full p-2 border border-[#8c8f94] outline-none focus:border-[#00a651] focus:ring-1 focus:ring-[#00a651] text-[14px] shadow-[inset_0_1px_2px_rgba(0,0,0,0.07)]"
              />
            </div>
          </div>
        </div>

        {/* Sidebar */}
        {/* Em ecrãs menores a coluna encolhe inteira (largura, letra e espaços), na proporção. */}
        <div className="w-full lg:w-[280px] lg:shrink-0 lg:[zoom:0.8] min-[1280px]:[zoom:0.9] min-[1440px]:[zoom:1] flex flex-col gap-5">

          {/* Publish Box */}
          <div style={cardPosition('publish')} className="bg-white border border-[#ccd0d4] rounded-[8px] shadow-sm">
            <CollapsibleHeader title="Publicar" open={!collapsed.publish} onToggle={() => toggleCard('publish')} onUp={moveCard('publish', -1)} onDown={moveCard('publish', 1)} />
            {/* Recolhido, só fica o botão de guardar */}
            <div className={`p-3 bg-white ${collapsed.publish ? 'hidden' : ''}`}>
              <div className="space-y-2.5 text-[13px] text-[#50575e] mb-4">
                <div className="flex items-center gap-2">
                  <Key className="w-4 h-4 shrink-0 text-gray-400" />
                  <span>Estado:</span>
                  <AdminSelect aria-label="Estado" value={status} onChange={(e) => setFormData((prev) => ({ ...prev, estado: e.target.value }))} className="min-w-0 flex-1 h-9 !gap-1 px-1.5 text-[13px]">
                    {estados.map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}
                  </AdminSelect>
                </div>
                {trocaAutor && (
                  <div className="flex items-center gap-2">
                    <UserRound className="w-4 h-4 shrink-0 text-gray-400" />
                    <span>Autor:</span>
                    <AdminSelect aria-label="Autor" value={formData.autor} onChange={(e) => setFormData((prev) => ({ ...prev, autor: e.target.value }))} className="min-w-0 flex-1 h-9 !gap-1 px-1.5 text-[13px]">
                      <option value="">{initialData?.author_name || '—'}</option>
                      {autores.filter((a) => !(a.id === initialData?.author_id && a.nome === initialData?.author_name)).map((a) => <option key={a.id} value={a.id}>{a.rotulo}</option>)}
                    </AdminSelect>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-gray-400" />
                  <span>Visibilidade: <strong>Público</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span>
                    Data: <strong>{new Date(formData.date).toLocaleDateString('pt-PT')}</strong>
                  </span>
                </div>
                <button type="button" onClick={() => setPreviewOpen(true)} className="block pl-6 text-[13px] text-[#2271b1] underline underline-offset-2 hover:text-[#135e96]">
                  Pré-visualizar notícia
                </button>
              </div>

              <div
                className="flex items-center gap-2 text-[13px] mb-4 border-t border-[#f0f0f1] pt-3 cursor-pointer"
                onClick={() => setLockModifiedDate(!lockModifiedDate)}
              >
                <div className={`w-8 h-4 rounded-full relative flex items-center p-0.5 transition-colors ${lockModifiedDate ? 'bg-[#00a651]' : 'bg-gray-300'}`}>
                  <div className={`w-3 h-3 bg-white rounded-full transition-transform ${lockModifiedDate ? 'translate-x-4' : 'translate-x-0'}`}></div>
                </div>
                <span className="text-gray-600">Lock Modified Date</span>
              </div>
            </div>

            <div className={`p-3 bg-[#f6f7f7] flex gap-2 ${collapsed.publish ? '' : 'border-t border-[#ccd0d4]'}`}>
              <button
                type="submit"
                disabled={loading}
                className="h-9 flex-1 px-1 whitespace-nowrap bg-[#00a651] text-white text-[13px] font-medium rounded-[4px] hover:bg-[#008f45] disabled:opacity-50"
              >
                {loading ? 'A guardar...' : accao}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => router.push(editorial ? '/admin/opiniao/editorial' : '/admin/noticias')}
                className="h-9 flex-1 px-1 bg-white border border-[#ccd0d4] text-[#50575e] text-[13px] font-medium rounded-[4px] hover:bg-[#f0f0f1] disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          </div>

          {/* Redes sociais: um só clique publica no site e nas redes marcadas */}
          {social && (
            <div style={cardPosition('social')} className="bg-white border border-[#ccd0d4] rounded-[8px] overflow-hidden shadow-sm">
              <CollapsibleHeader title="Redes sociais" open={!collapsed.social} onToggle={() => toggleCard('social')} onUp={moveCard('social', -1)} onDown={moveCard('social', 1)} />
              <div className={`p-3 space-y-2 text-[13px] ${collapsed.social ? 'hidden' : ''}`}>
                <SocialNetworks
                  networks={social.networks}
                  picked={socialPick}
                  jaPublicada={['published', 'archived'].includes(currentStatus)}
                  onToggle={toggleSocial}
                  onActivate={activateSocial}
                  busy={activating}
                  canConfigure={hasPermission(authUser?.role ?? '', 'editar_definicoes')}
                />
              </div>
            </div>
          )}

          {/* Categories Box (colunistas não a têm: escrevem só Opinião) */}
          {!isColumnist && (
          <div style={cardPosition('categories')} className="bg-white border border-[#ccd0d4] rounded-[8px] overflow-hidden shadow-sm">
            <CollapsibleHeader title="Categorias" open={!collapsed.categories} onToggle={() => toggleCard('categories')} onUp={moveCard('categories', -1)} onDown={moveCard('categories', 1)} />

            <div className={`p-0 text-[13px] ${collapsed.categories ? 'hidden' : ''}`}>
              <label className="flex items-start gap-2 border-b border-[#ccd0d4] bg-[#fcf9e8] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5 rounded border-[#8c8f94] text-[#d63638] focus:ring-[#d63638]"
                  checked={!!formData.featured}
                  onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                />
                <span className="text-[#2c3338]">
                  <strong>Destaque</strong>
                  <span className="block text-[12px] text-[#646970]">
                    Aparece no slide da página inicial (as 5 últimas). Quando entra uma nova, a mais antiga volta só à sua categoria.
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-2 border-b border-[#ccd0d4] bg-[#f0f6fc] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5 rounded border-[#8c8f94] text-[#2271b1] focus:ring-[#2271b1]"
                  checked={!!formData.suggest}
                  onChange={(e) => setFormData({ ...formData, suggest: e.target.checked })}
                />
                <span className="text-[#2c3338]">
                  <strong>Sugestão de leitura</strong>
                  <span className="block text-[12px] text-[#646970]">
                    Activa esta notícia nas sugestões de leitura, no fim da página inicial.
                  </span>
                </span>
              </label>
              <div className="flex items-end border-b border-[#ccd0d4]">
                <button type="button" className="shrink-0 whitespace-nowrap px-2 py-1.5 text-[12px] font-medium border border-b-white bg-white -mb-px rounded-t">Todas as categorias</button>
                <span className="ml-auto self-center py-1 pl-2 pr-3 text-right text-[11px] leading-tight text-[#646970]">Pode escolher várias; a 1.ª é a principal</span>
              </div>
              <div className="p-3 bg-white max-h-80 overflow-y-auto">
                <div className="space-y-1.5">
                  {/* Categorias da notícia que não estão na lista (ex.: vindas da Base) também aparecem, já marcadas. */}
                  {[...labels.filter((k) => isAdmin || !isReserved(k) || formData.categories.some((c) => catKey(c) === catKey(k))), ...formData.categories.filter((c) => !labels.some((k) => catKey(k) === catKey(c))).map((c) => c.charAt(0).toUpperCase() + c.slice(1))].map(cat => (
                    <label key={cat} className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        className="mt-0.5 rounded border-[#8c8f94] text-[#2271b1] focus:ring-[#00a651]"
                        checked={formData.categories.some((c) => catKey(c) === catKey(cat))}
                        onChange={() => toggleCategory(cat)}
                      />
                      <span className="text-[#2c3338]">{cat}</span>
                    </label>
                  ))}
                </div>
              </div>
              {/* Nova categoria: só um texto no fim da lista; o campo aparece ao clicar. */}
              <div className="border-t border-[#f0f0f1] px-3 py-2.5">
                <button type="button" onClick={() => setAddingCategory((v) => !v)} aria-expanded={addingCategory} className="text-[13px] text-[#2271b1] underline underline-offset-2 hover:text-[#135e96]">
                  Adicionar categoria
                </button>
                {addingCategory && (
                  <div className="mt-2 flex items-stretch gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      aria-label="Nova categoria"
                      value={newCategory}
                      onChange={(e) => { setNewCategory(e.target.value); setCategoryNote(''); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCategory(); } if (e.key === 'Escape') setAddingCategory(false); }}
                      maxLength={40}
                      placeholder="Nova categoria"
                      className="h-9 min-w-0 flex-1 border border-[#8c8f94] px-2 text-[13px] focus:border-[#00a651] focus:outline-none"
                    />
                    <button type="button" onClick={addCategory} disabled={!newCategory.trim()} className="h-9 shrink-0 border border-[#ccd0d4] px-2.5 text-[13px] text-[#008f45] hover:border-[#00a651] disabled:opacity-50">Guardar</button>
                  </div>
                )}
                {categoryNote && <p className="mt-1.5 text-[12px] text-[#646970]">{categoryNote}</p>}
              </div>
            </div>
          </div>

          )}

          {/* Featured Image Box (colunistas não a têm) */}
          {!isColumnist && (
          <div style={cardPosition('image')} className="bg-white border border-[#ccd0d4] rounded-[8px] overflow-hidden shadow-sm">
            <CollapsibleHeader title="Imagem de destaque" open={!collapsed.image} onToggle={() => toggleCard('image')} onUp={moveCard('image', -1)} onDown={moveCard('image', 1)} />
            <div className={`p-3 ${collapsed.image ? 'hidden' : ''}`}>
              {formData.image_url ? (
                <div className="space-y-3">
                  <div className="relative">
                    <img src={formData.image_url} className="block w-full h-auto border border-[#ccd0d4]" alt="" />
                    <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
                      <BotaoFoto label="Substituir" icon={RefreshCw} onClick={() => setIsImageSelectorOpen(true)} />
                      <BotaoFoto label="Recortar" icon={Crop} onClick={() => setCropOpen(true)} />
                      {originalImage && <BotaoFoto label="Repor" icon={RotateCcw} onClick={() => { chooseImage({ url: originalImage }); forgetCrop(); }} />}
                      <BotaoFoto label="Eliminar" icon={Trash2} className="hover:bg-[#d63638]" onClick={() => { pendingImage.current = null; setImageStatus(''); forgetCrop(); setFormData({ ...formData, image_url: '' }); }} />
                    </div>
                  </div>
                  <label className="block text-[12px] text-[#50575e]">
                    Legenda da foto
                    <textarea
                      rows={2}
                      maxLength={300}
                      value={formData.image_caption}
                      onChange={(e) => setFormData((prev) => ({ ...prev, image_caption: e.target.value }))}
                      placeholder="Escreva a legenda da foto…"
                      className="mt-1 w-full rounded-[3px] border border-[#ccd0d4] p-2 text-[13px] text-[#2c3338]"
                    />
                  </label>
                  {imageStatus === 'uploading' && <p className="text-[12px] text-[#50575e]">A enviar para a biblioteca…</p>}
                  {imageStatus === 'failed' && <p className="text-[12px] text-[#d63638]">Não foi possível enviar esta foto para a biblioteca. Escolha-a de novo.</p>}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsImageSelectorOpen(true)}
                  className="text-[#2271b1] text-[13px] hover:text-[#135e96] underline underline-offset-2 text-left"
                >
                  Definir imagem de destaque
                </button>
              )}
            </div>
          </div>
          )}

        </div>

        {/* Telemóvel: barra fixa em baixo com o botão de publicar sempre à mão (no ecrã grande usa-se o da caixa "Publicar") */}
        <div className="lg:hidden h-20" aria-hidden="true" /> {/* espaço para a barra fixa não tapar o fim do formulário */}
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-[#ccd0d4] bg-white px-3 py-3 shadow-[0_-2px_6px_rgba(0,0,0,0.08)]">
          <button
            type="submit"
            disabled={loading}
            className="shrink-0 px-6 py-3 bg-[#00a651] text-white text-[13px] leading-[1.40625rem] font-medium rounded-[4px] hover:bg-[#008f45] disabled:opacity-50"
          >
            {loading ? 'A guardar...' : accao}
          </button>
          <span className="ml-auto min-w-0 truncate text-[13px] text-[#50575e]">{estadoNome}</span>
        </div>
      </form>

      {previewOpen && (
        <NewsPreview
          title={formData.title}
          category={isColumnist ? 'Opinião' : formData.category}
          date={formData.date}
          summary={formData.summary}
          content={formData.content}
          image={isColumnist ? '' : formData.image_url}
          caption={formData.image_caption}
          onClose={() => setPreviewOpen(false)}
        />
      )}

      {cropOpen && formData.image_url && <CropDialog src={originalImage || formData.image_url} initial={originalImage ? cropRect : null} onConfirm={cropFeatured} onClose={() => setCropOpen(false)} />}

      {/* Escolher a foto: Galeria ou Computador */}
      {isImageSelectorOpen && (
        <ImageChooser
          title="Imagem de destaque"
          newsTitle={formData.title}
          target="featured"
          onBeforeLeave={saveDraft}
          onClose={() => setIsImageSelectorOpen(false)}
          onChoose={(img) => { forgetCrop(); chooseImage(img); }}
        />
      )}
    </div>
  );
}
