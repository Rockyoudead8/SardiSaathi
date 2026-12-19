'use client';
import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { useSession } from '@/lib/auth/session';
import { upload } from '@/lib/voice/speech';
import { PhotoCamera } from './PhotoCamera';

export function usePhotoAttachment(purpose: 'REPORT_PHOTO' | 'DONATION_PHOTO' | 'TASK_EVIDENCE') {
  const handoff = purpose === 'TASK_EVIDENCE';
  const session = useSession();
  const [file, select] = useState<File>();
  const [preview, setPreview] = useState('');
  const uploaded = useRef<{ file: File; key: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const url = file ? URL.createObjectURL(file) : '';
    setPreview(url);
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);
  return {
    picker: (
      <div className={handoff ? 'stack' : undefined}>
        {handoff && (
          <PhotoCamera onCapture={(image) => {
            if (inputRef.current) {
              inputRef.current.value = '';
              inputRef.current.setCustomValidity('');
            }
            select(image);
          }} />
        )}
        <label>
          <span className="line">
            <Camera size={18} />
            {handoff ? 'Choose an existing photo · up to 5 MB' : 'Add a photo (optional)'}
          </span>
          <input
            ref={inputRef}
            name={handoff ? 'photo' : undefined}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const input = e.currentTarget,
                next = input.files?.[0];
              const invalid =
                next &&
                (!['image/jpeg', 'image/png', 'image/webp'].includes(next.type) ||
                  !next.size ||
                  next.size > 5242880);
              input.setCustomValidity(
                invalid ? 'Choose a JPEG, PNG or WebP image up to 5 MB.' : '',
              );
              if (invalid) input.reportValidity();
              select(invalid ? undefined : next);
            }}
          />
          <small>
            Avoid faces and identifying details.{' '}
            {session.apiMode === 'mock'
              ? 'Simulated attachment.'
              : session.isDemoAuthMode
                ? 'Private demo photo · cleared on server restart.'
                : 'Private · for relief coordination.'}
          </small>
        </label>
        {file && (
          <button
            type="button"
            className="link"
            onClick={() => {
              if (inputRef.current) {
                inputRef.current.value = '';
                inputRef.current.setCustomValidity('');
              }
              select(undefined);
            }}
          >
            Remove photo
          </button>
        )}
      </div>
    ),
    preview: file && (
      <figure>
        {preview && (
          // Keep the temporary photo in the browser.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className={handoff ? 'handoff-photo' : 'attachment'}
            src={preview}
            alt={handoff ? 'Handoff photo preview' : 'Selected attachment'}
          />
        )}
        <figcaption>{file.name}</figcaption>
      </figure>
    ),
    async objectKey() {
      if (!file) return undefined;
      if (uploaded.current?.file === file) return uploaded.current.key;
      const key = await upload(session, file, purpose);
      uploaded.current = { file, key };
      return key;
    },
  };
}

export function PrivatePhoto({ url }: { url?: string }) {
  if (!url) return null;
  return url.startsWith('https://local-s3-stub.invalid/') ? (
    <small>Photo attached · demo reference</small>
  ) : (
    <a className="link" href={url} target="_blank" rel="noreferrer">
      View private photo
    </a>
  );
}
