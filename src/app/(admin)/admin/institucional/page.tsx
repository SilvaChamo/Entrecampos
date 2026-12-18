'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ExternalLink, LayoutTemplate, RotateCcw, Save } from 'lucide-react';
import Spinner from '@/components/Common/Spinner';
import Slide from '@/components/Admin/Slide';
import { defaultInstitucional, normalizeInstitucional, sameInstitucional, type InstContent } from '@/lib/institucional';

type Field = { k: string; label: string; kind?: 'area' | 'lista' | 'cor' };
/** `path` aponta para um objecto ou, com `array`, para uma lista de objectos (um bloco por item, com o número fixo). */
type Block = { path: string; fields: Field[]; array?: string };
type Group = { id: string; title: string; hint: string; blocks: Block[] };

const GROUPS: Group[] = [
  { id: 'cores', title: 'Cores', hint: 'As cores do logótipo do EntreCAMPOS: as restantes tonalidades da página são calculadas a partir delas', blocks: [
    { path: 'cores', fields: [{ k: 'verde', label: 'Verde do logótipo', kind: 'cor' }, { k: 'claro', label: 'Verde claro do logótipo', kind: 'cor' }, { k: 'vermelho', label: 'Vermelho do logótipo', kind: 'cor' }] },
  ] },
  { id: 'topo', title: 'Barra de cima', hint: 'Os três avisos e a morada no topo da página', blocks: [
    { path: 'topo', fields: [{ k: 'item1', label: 'Aviso 1' }, { k: 'item2', label: 'Aviso 2' }, { k: 'item3', label: 'Aviso 3' }, { k: 'morada', label: 'Morada' }] },
  ] },
  { id: 'destaque', title: 'Destaque', hint: 'O título grande, os botões e o cartão ao lado', blocks: [
    { path: 'destaque', fields: [
      { k: 'etiqueta', label: 'Etiqueta' }, { k: 'titulo', label: 'Título' }, { k: 'destaque', label: 'Palavras a realçar no fim do título' }, { k: 'subtitulo', label: 'Subtítulo' },
      { k: 'texto', label: 'Texto', kind: 'area' }, { k: 'botao1', label: 'Botão 1' }, { k: 'botao2', label: 'Botão 2 (também usado no cabeçalho e no rodapé)' },
      { k: 'cartaoTitulo', label: 'Cartão: título' }, { k: 'cartaoTexto', label: 'Cartão: texto' }, { k: 'cartaoItens', label: 'Cartão: itens (um por linha)', kind: 'lista' }, { k: 'cartaoBotao', label: 'Cartão: botão' },
    ] },
  ] },
  { id: 'separadores', title: 'Cartão «O que procura» (separadores)', hint: 'Cada separador mostra o seu conteúdo; o primeiro tem a pesquisa de notícias', blocks: [
    { path: 'separadores', array: 'Separador', fields: [
      { k: 'titulo', label: 'Título do separador' }, { k: 'cabecalho', label: 'Título do conteúdo' }, { k: 'texto', label: 'Texto', kind: 'area' },
      { k: 'itens', label: 'Itens (um por linha; o 1.º separador não usa)', kind: 'lista' }, { k: 'botao', label: 'Botão' }, { k: 'ligacao', label: 'Ligação do botão (o 1.º separador não usa)' },
    ] },
  ] },
  { id: 'servicos', title: 'Serviços', hint: 'Os cinco serviços com valor acrescentado', blocks: [
    { path: 'servicos', fields: [{ k: 'etiqueta', label: 'Etiqueta' }, { k: 'titulo', label: 'Título' }, { k: 'texto', label: 'Texto', kind: 'area' }, { k: 'saberMais', label: 'Texto da ligação dos cartões' }] },
    { path: 'servicos.itens', array: 'Serviço', fields: [{ k: 'titulo', label: 'Título' }, { k: 'texto', label: 'Texto', kind: 'area' }, { k: 'ligacao', label: 'Ligação' }] },
  ] },
  { id: 'quem', title: 'Quem somos', hint: 'Apresentação, missão e vantagens', blocks: [
    { path: 'quemSomos', fields: [
      { k: 'etiqueta', label: 'Etiqueta' }, { k: 'titulo', label: 'Título' }, { k: 'texto', label: 'Texto', kind: 'area' }, { k: 'missaoTitulo', label: 'Título da missão' },
      { k: 'missoes', label: 'Missão (uma por linha)', kind: 'lista' }, { k: 'vantagens', label: 'Vantagens (4, uma por linha)', kind: 'lista' }, { k: 'botao', label: 'Botão' },
    ] },
  ] },
  { id: 'numeros', title: 'Números e notícias', hint: 'Os números são calculados sozinhos; aqui edita-se só o texto', blocks: [
    { path: 'numeros', fields: [{ k: 'titulo', label: 'Título dos números' }] },
    { path: 'noticias', fields: [{ k: 'etiqueta', label: 'Notícias: etiqueta' }, { k: 'titulo', label: 'Notícias: título' }, { k: 'texto', label: 'Notícias: texto' }, { k: 'botao', label: 'Notícias: botão' }] },
  ] },
  { id: 'base', title: 'Base de dados', hint: 'Os quatro benefícios da Base de Dados Agrícola', blocks: [
    { path: 'baseDados', fields: [{ k: 'etiqueta', label: 'Etiqueta' }, { k: 'titulo', label: 'Título' }, { k: 'texto', label: 'Texto', kind: 'area' }, { k: 'nota', label: 'Nota por baixo dos cartões', kind: 'area' }, { k: 'botao', label: 'Botão' }] },
    { path: 'baseDados.itens', array: 'Benefício', fields: [{ k: 'titulo', label: 'Título' }, { k: 'texto', label: 'Texto', kind: 'area' }] },
  ] },
  { id: 'planos', title: 'Planos', hint: 'Os quatro planos', blocks: [
    { path: 'planos', fields: [{ k: 'etiqueta', label: 'Etiqueta' }, { k: 'titulo', label: 'Título' }, { k: 'texto', label: 'Texto' }, { k: 'botao', label: 'Botão' }] },
    { path: 'planos.itens', array: 'Plano', fields: [{ k: 'titulo', label: 'Título' }, { k: 'texto', label: 'Texto', kind: 'area' }] },
  ] },
  { id: 'newsletter', title: 'Newsletter', hint: 'O título e o texto por cima do campo de e-mail', blocks: [
    { path: 'newsletter', fields: [{ k: 'titulo', label: 'Título' }, { k: 'destaque', label: 'Palavras a realçar no fim do título' }, { k: 'texto', label: 'Texto' }] },
  ] },
  { id: 'rodape', title: 'Rodapé e contactos', hint: 'O telefone e o e-mail só aparecem na página se forem preenchidos', blocks: [
    { path: 'rodape', fields: [{ k: 'frase', label: 'Frase do rodapé' }, { k: 'outrosServicos', label: 'Outros serviços (um por linha)', kind: 'lista' }, { k: 'telefone', label: 'Telefone' }, { k: 'email', label: 'E-mail' }] },
  ] },
];

const field = 'h-9 w-full border border-[#ccd0d4] bg-white px-3 text-[13px] text-[#1d2327] focus:border-[#00a651] focus:outline-none';
const area = 'w-full border border-[#ccd0d4] bg-white px-3 py-2 text-[13px] text-[#1d2327] focus:border-[#00a651] focus:outline-none';
const arrow = 'flex h-8 w-8 shrink-0 items-center justify-center border border-[#ccd0d4] bg-white text-[#2c3338] hover:bg-gray-50';
const btn = 'flex h-9 items-center gap-1.5 px-4 text-[13px] disabled:cursor-not-allowed disabled:opacity-60';

type Json = Record<string, unknown> | unknown[];
const getAt = (o: unknown, path: string[]): unknown => path.reduce<unknown>((cur, k) => (cur == null ? cur : (cur as Record<string, unknown>)[k]), o);
function setAt<T>(o: T, path: string[], value: unknown): T {
  if (path.length === 0) return value as T;
  const [k, ...rest] = path;
  const copy = (Array.isArray(o) ? [...o] : { ...(o as object) }) as Json;
  (copy as Record<string, unknown>)[k] = setAt((o as Record<string, unknown>)[k], rest, value);
  return copy as T;
}

export default function InstitucionalPage() {
  const [saved, setSaved] = useState<InstContent | null>(null);
  const [draft, setDraft] = useState<InstContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [open, setOpen] = useState<string[]>(['cores']);

  useEffect(() => {
    fetch('/api/admin/institucional', { credentials: 'include' })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Erro ao carregar a página.');
        const c = normalizeInstitucional(data.content);
        setSaved(c);
        setDraft(c);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar a página.'))
      .finally(() => setLoading(false));
  }, []);

  const changed = useMemo(() => !!draft && !!saved && !sameInstitucional(draft, saved), [draft, saved]);
  const edit = (path: string[], value: unknown) => {
    setDone('');
    setDraft((cur) => (cur ? setAt(cur, path, value) : cur));
  };

  const save = async (value: InstContent | null) => {
    setBusy(true);
    setError('');
    setDone('');
    try {
      const res = await fetch('/api/admin/institucional', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: value }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Não foi possível guardar.');
      const c = normalizeInstitucional(data.content);
      setSaved(c);
      setDraft(c);
      setDone(value === null ? 'Voltou ao conteúdo de origem' : 'Guardado: a página já mostra as alterações');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível guardar.');
    } finally {
      setBusy(false);
    }
  };

  const input = (f: Field, path: string[]) => {
    const v = getAt(draft, path);
    const id = path.join('-');
    if (f.kind === 'lista') return <textarea id={id} rows={4} value={Array.isArray(v) ? v.join('\n') : ''} onChange={(e) => edit(path, e.target.value.split('\n'))} className={area} />;
    if (f.kind === 'area') return <textarea id={id} rows={3} value={String(v ?? '')} onChange={(e) => edit(path, e.target.value)} className={area} />;
    if (f.kind === 'cor')
      return (
        <div className="flex items-center gap-2">
          <input type="color" aria-label={f.label} value={String(v)} onChange={(e) => edit(path, e.target.value)} className="h-9 w-12 shrink-0 cursor-pointer border border-[#ccd0d4] bg-white p-1" />
          <input id={id} value={String(v ?? '')} maxLength={7} onChange={(e) => edit(path, e.target.value)} className={`${field} sm:w-40`} />
        </div>
      );
    return <input id={id} value={String(v ?? '')} onChange={(e) => edit(path, e.target.value)} className={field} />;
  };

  const fields = (b: Block, base: string[]) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {b.fields.map((f) => (
        <label key={f.k} htmlFor={[...base, f.k].join('-')} className={f.kind === 'area' || f.kind === 'lista' ? 'block sm:col-span-2' : 'block'}>
          <span className="mb-1 block text-[12px] text-gray-500">{f.label}</span>
          {input(f, [...base, f.k])}
        </label>
      ))}
    </div>
  );

  return (
    <div className="ec-page ec-slide-popups text-[#2c3338]">
      <div className="mb-1 flex flex-wrap items-center gap-3">
        <h1 className="flex items-center gap-2 text-[23px] font-normal text-[#1d2327]">
          <LayoutTemplate className="h-5 w-5 text-gray-500" /> Layout · Página institucional
        </h1>
        <div className="ml-auto flex flex-wrap gap-2">
          <a href="/institucional" target="_blank" rel="noopener noreferrer" className={`${btn} border border-[#ccd0d4] bg-white text-[#2c3338] hover:bg-gray-50`}>
            <ExternalLink className="h-4 w-4" /> Ver no site
          </a>
          <button type="button" disabled={busy || !draft || !saved || sameInstitucional(saved, defaultInstitucional())} onClick={() => confirm('Voltar ao conteúdo de origem da página institucional?') && save(null)} className={`${btn} border border-[#ccd0d4] bg-white text-[#2c3338] hover:bg-gray-50`}>
            <RotateCcw className="h-4 w-4" /> Repor origem
          </button>
          <button type="button" disabled={busy || !changed} onClick={() => draft && save(draft)} className={`${btn} bg-[#00a651] text-white hover:bg-[#008f46]`}>
            {busy ? <Spinner size={16} /> : <Save className="h-4 w-4" />} Guardar
          </button>
        </div>
      </div>
      <p className="mb-4 text-[13px] text-gray-500">Os textos e as cores da página institucional, por secção. A fonte e os cantos arredondados seguem o site da Água Murizane</p>

      {error && <p className="mb-4 border-l-4 border-[#d63638] bg-red-50 px-3 py-2 text-[13px] text-red-800">{error}</p>}
      {done && <p className="mb-4 border-l-4 border-[#00a651] bg-green-50 px-3 py-2 text-[13px] text-green-800">{done}</p>}

      {loading || !draft ? (
        <div className="flex justify-center py-16"><Spinner size={28} className="" /></div>
      ) : (
        <ul className="divide-y divide-[#e5e7eb] border border-[#ccd0d4] bg-white">
          {GROUPS.map((g) => {
            const isOpen = open.includes(g.id);
            return (
              <li key={g.id}>
                <div className="flex items-center gap-3 px-4 py-3">
                  <button type="button" aria-label={`${isOpen ? 'Fechar' : 'Abrir'} ${g.title}`} aria-expanded={isOpen} onClick={() => setOpen((cur) => (cur.includes(g.id) ? cur.filter((x) => x !== g.id) : [...cur, g.id]))} className={arrow}>
                    <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[15px] font-semibold text-[#1d2327]">{g.title}</h2>
                    <p className="text-[12px] text-gray-500">{g.hint}</p>
                  </div>
                </div>
                <Slide open={isOpen}>
                  <div className="space-y-4 px-4 pb-4">
                    {g.blocks.map((b) => {
                      const base = b.path.split('.');
                      if (!b.array) return <div key={b.path}>{fields(b, base)}</div>;
                      const list = getAt(draft, base) as unknown[];
                      return list.map((_, i) => (
                        <div key={`${b.path}-${i}`} className="border border-[#e5e7eb] p-3">
                          <p className="mb-2 text-[13px] font-semibold text-[#1d2327]">{b.array} {i + 1}</p>
                          {fields(b, [...base, String(i)])}
                        </div>
                      ));
                    })}
                  </div>
                </Slide>
              </li>
            );
          })}
        </ul>
      )}
      {changed && <p className="mt-4 text-[13px] text-gray-500">Há alterações por guardar</p>}
    </div>
  );
}
