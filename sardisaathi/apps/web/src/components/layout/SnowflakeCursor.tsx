'use client';

import { useEffect } from 'react';

function parseRgb(color: string): [number, number, number, number] | null {
  const match = color.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)/i);
  if (!match) return null;
  return [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    match[4] === undefined ? 1 : Number(match[4]),
  ];
}

function isDarkSurfaceAt(x: number, y: number): boolean {
  let node = document.elementFromPoint(x, y) as HTMLElement | null;
  if (node?.closest('.display-title, .brand')) {
    return true;
  }
  while (node && node !== document.documentElement) {
    if (node.tagName === 'DIALOG' && node.classList.contains('navigation-drawer')) {
      return true;
    }
    if (
      node.classList.contains('weather') ||
      node.classList.contains('shiftbar') ||
      node.classList.contains('primary')
    ) {
      return true;
    }
    const style = getComputedStyle(node);
    const rgba = parseRgb(style.backgroundColor);
    if (rgba && rgba[3] > 0.25) {
      const [r, g, b] = rgba;
      const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      return luminance < 0.52;
    }
    node = node.parentElement;
  }
  return false;
}

export function SnowflakeCursor() {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.cursorSurface = 'light';

    let raf = 0;
    let lastX = 0;
    let lastY = 0;
    let lastTone: 'dark' | 'light' = 'light';

    const update = () => {
      raf = 0;
      const nextTone = isDarkSurfaceAt(lastX, lastY) ? 'dark' : 'light';
      if (nextTone !== lastTone) {
        lastTone = nextTone;
        root.dataset.cursorSurface = nextTone;
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      lastX = event.clientX;
      lastY = event.clientY;
      if (!raf) raf = requestAnimationFrame(update);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (raf) cancelAnimationFrame(raf);
      delete root.dataset.cursorSurface;
    };
  }, []);

  return null;
}
