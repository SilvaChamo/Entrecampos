'use client';

import { useEffect, useRef, useState } from 'react';

const KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

/** A home do WordPress (cópia em public/home-wp), numa moldura com a altura do conteúdo: o CSS dela não toca no resto do site. */
export default function HomeWpFrame() {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(2800);

  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;
    let observer: ResizeObserver | undefined;
    const watch = () => {
      const body = frame.contentDocument?.body;
      if (!body?.firstChild) return;
      observer?.disconnect();
      observer = new ResizeObserver(() => setHeight(Math.ceil(body.getBoundingClientRect().height)));
      observer.observe(body);
    };
    frame.addEventListener('load', watch);
    watch(); // já carregada antes de o React ligar
    return () => {
      frame.removeEventListener('load', watch);
      observer?.disconnect();
    };
  }, []);

  return <iframe ref={ref} src={`/home-wp/index.html?k=${encodeURIComponent(KEY)}`} title="Home wp" scrolling="no" style={{ height }} className="block w-full border-0" />;
}
