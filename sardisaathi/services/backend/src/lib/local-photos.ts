import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { VoiceUploadUrlRequest } from '@sardisaathi/shared-contracts';
import { StubEvidenceStorage } from './s3.js';

// In-memory only, like the rest of the local backend. No directory or public file listing.
export class LocalPhotoStorage extends StubEvidenceStorage {
  private readonly tickets = new Map<string, { key: string; method: string; expires: number; size?: number; type?: string }>();
  private readonly photos = new Map<string, { bytes: Buffer; type: string }>();
  private usedBytes = 0;

  constructor(private port: number, private ttl: number) { super(ttl); }

  private ticket(key: string, method: string, size?: number, type?: string) {
    const now = Date.now();
    for (const [id, entry] of this.tickets) if (entry.expires <= now) this.tickets.delete(id);
    const id = randomUUID();
    this.tickets.set(id, { key, method, size, type, expires: now + this.ttl * 1000 });
    return `http://127.0.0.1:${this.port}/local-photo/${id}`;
  }

  override async createPresignedUploadUrl(req: VoiceUploadUrlRequest) {
    const result = await super.createPresignedUploadUrl(req);
    if (req.purpose !== 'VOICE_REPORT') {
      result.uploadUrl = this.ticket(result.objectKey, 'PUT', req.contentLengthBytes, req.contentType);
    }
    return result;
  }

  override async createPresignedDownloadUrl(key: string) {
    return this.photos.has(key) ? this.ticket(key, 'GET') : super.createPresignedDownloadUrl(key);
  }

  override async hasTaskPhoto(key: string): Promise<boolean> {
    return this.photos.has(key);
  }

  async serve(id: string, req: IncomingMessage, res: ServerResponse) {
    const t = this.tickets.get(id);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (!t || t.method !== req.method || t.expires <= Date.now()) { res.writeHead(403).end(); return; }
    if (t.method === 'GET') {
      const photo = this.photos.get(t.key);
      if (!photo) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'Content-Type': photo.type }).end(photo.bytes);
      return;
    }
    this.tickets.delete(id);
    if (!t.type || !t.size || req.headers['content-type'] !== t.type || Number(req.headers['content-length']) !== t.size) {
      res.writeHead(400).end(); return;
    }
    if (this.usedBytes + t.size > 64 * 1024 * 1024) { res.writeHead(507).end(); return; }
    this.usedBytes += t.size;
    try {
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > t.size) throw Error('Invalid size');
        chunks.push(Buffer.from(chunk));
      }
      if (size !== t.size) throw Error('Incomplete upload');
      this.photos.set(t.key, { bytes: Buffer.concat(chunks), type: t.type });
      res.writeHead(204).end();
    } catch {
      this.usedBytes -= t.size;
      res.writeHead(400).end();
    }
  }
}
