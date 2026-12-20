'use client';

import { useEffect, useRef, useState } from 'react';
import { FileText, ImagePlus, Paperclip, X } from 'lucide-react';
import Link from 'next/link';

export function PhotoChip({ file, onRemove, disabled }: {
  file: File; onRemove: () => void; disabled: boolean;
}) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return (
    <div className="chat-photo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && <img src={url} alt="Selected photo" />}
      <div><strong>{file.name}</strong><small>Ready on this device</small></div>
      <button type="button" className="chat-icon" aria-label="Remove photo" disabled={disabled} onClick={onRemove}><X size={17} /></button>
    </div>
  );
}

export function ChatAttachments({ disabled, onPhoto, onText, onNotice }: {
  disabled: boolean; onPhoto?: (file: File) => void;
  onText: (text: string) => void; onNotice: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const photo = useRef<HTMLInputElement>(null);
  const note = useRef<HTMLInputElement>(null);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  return (
    <div className="chat-attachments">
      <button type="button" className="chat-icon" aria-label="Add attachment" title="Add attachment"
        aria-expanded={open} disabled={disabled} onClick={() => setOpen(!open)}><Paperclip size={19} /></button>
      {open && <div className="chat-tools" onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
        {onPhoto ? <button type="button" disabled={disabled} onClick={() => { setOpen(false); photo.current?.click(); }}>
          <ImagePlus size={18} /><span>Add photo<small>JPEG, PNG or WebP · up to 5 MB</small></span>
        </button> : <Link href="/volunteer/assignments" onClick={() => setOpen(false)}>
          <ImagePlus size={18} /><span>Add evidence photo<small>Choose the assignment for this photo</small></span>
        </Link>}
        <button type="button" disabled={disabled} onClick={() => { setOpen(false); note.current?.click(); }}>
          <FileText size={18} /><span>Import text file<small>Editable message · up to 1,000 characters</small></span>
        </button>
      </div>}
      <input hidden ref={photo} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose chat photo"
        onChange={e => {
          const file = e.target.files?.[0]; e.target.value = '';
          if (!file) return;
          if (!['image/jpeg','image/png','image/webp'].includes(file.type) || !file.size || file.size > 5 * 1024 * 1024)
            return onNotice('Choose a JPEG, PNG or WebP image up to 5 MB.');
          onPhoto?.(file);
        }} />
      <input hidden ref={note} type="file" accept=".txt,text/plain" aria-label="Choose text file"
        onChange={async e => {
          const file = e.target.files?.[0]; e.target.value = '';
          if (!file) return;
          if (!/\.txt$/i.test(file.name) || file.size > 4096)
            return onNotice('Choose a .txt file containing up to 1,000 characters.');
          try {
            const text = (await file.text()).trim();
            if (!mounted.current) return;
            if (!text || text.length > 1000 || text.includes('\0'))
              return onNotice('Use a non-empty plain text file of up to 1,000 characters.');
            onText(text);
          } catch { if (mounted.current) onNotice('This file could not be read. Try another text file.'); }
        }} />
    </div>
  );
}
