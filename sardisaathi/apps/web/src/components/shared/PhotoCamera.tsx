'use client';

import { useEffect, useRef, useState } from 'react';

export function PhotoCamera({ onCapture }: { onCapture: (file: File) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    let closed = false;
    let stream: MediaStream | undefined;
    const player = video.current;
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' } },
        });
        if (closed || !player) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        player.srcObject = stream;
      } catch {
        if (!closed) setError('Camera unavailable. Check camera permissions or choose a photo.');
      }
    }
    void start();
    return () => {
      closed = true;
      stream?.getTracks().forEach((track) => track.stop());
      if (player) player.srcObject = null;
    };
  }, [open]);

  function close() {
    setOpen(false);
    setReady(false);
    setCapturing(false);
    setError('');
  }

  function takePhoto() {
    const player = video.current;
    if (!player?.videoWidth || !player.videoHeight) return;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1600 / Math.max(player.videoWidth, player.videoHeight));
    canvas.width = Math.round(player.videoWidth * scale);
    canvas.height = Math.round(player.videoHeight * scale);
    const frame = canvas.getContext('2d');
    if (!frame) {
      setError('Could not capture a photo. You can choose a photo instead.');
      return;
    }
    frame.drawImage(player, 0, 0, canvas.width, canvas.height);
    setCapturing(true);
    canvas.toBlob((image) => {
      if (video.current !== player) return;
      setCapturing(false);
      if (!image?.size) {
        setError('Could not capture a photo. Try again or choose a photo.');
        return;
      }
      onCapture(new File([image], 'handoff-photo.jpg', { type: image.type }));
      close();
    }, 'image/jpeg', 0.85);
  }

  return (
    <div className="stack">
      {open ? (
        <>
          <video
            className="handoff-photo"
            ref={video}
            autoPlay
            muted
            playsInline
            aria-label="Camera preview"
            onLoadedData={() => setReady(true)}
          />
          <div className="line">
            <button className="primary" type="button" disabled={!ready || capturing} onClick={takePhoto}>
              Take photo
            </button>
            <button className="quiet" type="button" onClick={close}>Close camera</button>
          </div>
        </>
      ) : (
        <button className="quiet" type="button" onClick={() => setOpen(true)}>Open camera</button>
      )}
      {error && <p className="notice danger" role="alert">{error}</p>}
    </div>
  );
}
