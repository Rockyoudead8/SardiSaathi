import crypto from 'node:crypto';
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { VoiceUploadUrlRequest, VoiceUploadUrlResponse } from '@sardisaathi/shared-contracts';
import { Errors } from './errors.js';

export interface EvidenceStorage {
  createPresignedUploadUrl(req: VoiceUploadUrlRequest): Promise<VoiceUploadUrlResponse>;
  createPresignedDownloadUrl(objectKey: string): Promise<string>;
  hasTaskPhoto(objectKey: string): Promise<boolean>;
  putPrivateAudio(objectKey: string, audioBytes: Uint8Array, contentType: string): Promise<void>;
}

const CONTENT_TYPE_EXT: Record<VoiceUploadUrlRequest['contentType'], string> = {
  'audio/webm': 'webm',
  'audio/wav': 'wav',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_BYTES_BY_PURPOSE: Record<VoiceUploadUrlRequest['purpose'], number> = {
  VOICE_REPORT: 10 * 1024 * 1024,
  TASK_EVIDENCE: 5 * 1024 * 1024,
  DONATION_EVIDENCE: 5 * 1024 * 1024,
  REPORT_PHOTO: 5 * 1024 * 1024,
  DONATION_PHOTO: 5 * 1024 * 1024,
};

export function buildValidatedObjectKey(req: VoiceUploadUrlRequest): {
  objectKey: string;
  maxBytes: number;
} {
  const maxBytes = MAX_BYTES_BY_PURPOSE[req.purpose];
  if (req.contentLengthBytes <= 0 || req.contentLengthBytes > maxBytes) {
    throw Errors.validation(`File size must be between 1 and ${maxBytes} bytes`);
  }

  const isAudio = req.contentType.startsWith('audio/');
  if (req.purpose === 'VOICE_REPORT' && !isAudio) {
    throw Errors.validation('VOICE_REPORT requires an audio/* contentType');
  }
  if (req.purpose !== 'VOICE_REPORT' && isAudio) {
    throw Errors.validation(`${req.purpose} requires an image/* contentType`);
  }

  const prefix = req.purpose === 'VOICE_REPORT' ? 'voice'
    : req.purpose === 'REPORT_PHOTO' ? 'evidence/report'
    : req.purpose === 'DONATION_PHOTO' ? 'evidence/donation' : 'evidence';
  const ext = CONTENT_TYPE_EXT[req.contentType];
  const datePart = new Date().toISOString().slice(0, 10);
  const id = crypto.randomUUID();
  return {
    objectKey: `${prefix}/${datePart}/${id}.${ext}`,
    maxBytes,
  };
}

export class S3EvidenceStorage implements EvidenceStorage {
  private readonly s3: S3Client;

  constructor(
    private readonly bucketName: string,
    region: string,
    private readonly ttlSeconds = 300,
    client?: S3Client,
  ) {
    this.s3 = client ?? new S3Client({ region });
  }

  async createPresignedUploadUrl(req: VoiceUploadUrlRequest): Promise<VoiceUploadUrlResponse> {
    const { objectKey, maxBytes } = buildValidatedObjectKey(req);
    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: objectKey,
      ContentType: req.contentType,
      ContentLength: req.contentLengthBytes,
    });
    const uploadUrl = await getSignedUrl(this.s3, command, { expiresIn: this.ttlSeconds });
    return {
      objectKey,
      uploadUrl,
      expiresInSeconds: this.ttlSeconds,
      maxBytes,
      requiredContentType: req.contentType,
    };
  }

  async createPresignedDownloadUrl(objectKey: string): Promise<string> {
    if (!objectKey.startsWith('voice/') && !objectKey.startsWith('evidence/')) {
      throw Errors.validation('Invalid private evidence object key');
    }
    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: objectKey,
    });
    return getSignedUrl(this.s3, command, { expiresIn: this.ttlSeconds });
  }

  async hasTaskPhoto(objectKey: string): Promise<boolean> {
    try {
      const photo = await this.s3.send(new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: objectKey,
      }));
      return Boolean(
        photo.ContentType && ['image/jpeg', 'image/png', 'image/webp'].includes(photo.ContentType) &&
        photo.ContentLength && photo.ContentLength <= MAX_BYTES_BY_PURPOSE.TASK_EVIDENCE,
      );
    } catch (error) {
      if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404)
        return false;
      throw error;
    }
  }

  async putPrivateAudio(
    objectKey: string,
    audioBytes: Uint8Array,
    contentType: string,
  ): Promise<void> {
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: objectKey,
        Body: audioBytes,
        ContentType: contentType,
      }),
    );
  }
}

export class StubEvidenceStorage implements EvidenceStorage {
  constructor(private readonly ttlSeconds = 300) {}

  async createPresignedUploadUrl(req: VoiceUploadUrlRequest): Promise<VoiceUploadUrlResponse> {
    const { objectKey, maxBytes } = buildValidatedObjectKey(req);
    return {
      objectKey,
      uploadUrl: `https://local-s3-stub.invalid/${objectKey}?expiresIn=${this.ttlSeconds}`,
      expiresInSeconds: this.ttlSeconds,
      maxBytes,
      requiredContentType: req.contentType,
    };
  }

  async createPresignedDownloadUrl(objectKey: string): Promise<string> {
    return `https://local-s3-stub.invalid/${objectKey}?expiresIn=${this.ttlSeconds}`;
  }

  async hasTaskPhoto(_objectKey: string): Promise<boolean> {
    return true;
  }

  async putPrivateAudio(): Promise<void> {
    // no-op in local stub
  }
}
