import crypto from 'node:crypto';
import { PollyClient, SynthesizeSpeechCommand } from '@aws-sdk/client-polly';
import {
  GetTranscriptionJobCommand,
  StartTranscriptionJobCommand,
  TranscribeClient,
} from '@aws-sdk/client-transcribe';
import type {
  StartTranscriptionRequest,
  SynthesizeSpeechRequest,
  SynthesizeSpeechResponse,
  TranscriptionStatusResponse,
  VoiceUploadUrlRequest,
  VoiceUploadUrlResponse,
} from '@sardisaathi/shared-contracts';
import type { BackendConfig } from '../lib/config.js';
import { Errors } from '../lib/errors.js';
import { logWarn } from '../lib/logger.js';
import type { EvidenceStorage } from '../lib/s3.js';

export class VoiceService {
  private readonly transcribeClient?: TranscribeClient;
  private readonly pollyClient?: PollyClient;

  constructor(
    private readonly storage: EvidenceStorage,
    private readonly config: BackendConfig,
    useAwsSpeech = false,
  ) {
    if (useAwsSpeech) {
      this.transcribeClient = new TranscribeClient({ region: config.awsRegion });
      this.pollyClient = new PollyClient({ region: config.awsRegion });
    }
  }

  async createUploadUrl(req: VoiceUploadUrlRequest): Promise<VoiceUploadUrlResponse> {
    return this.storage.createPresignedUploadUrl(req);
  }

  async startTranscription(req: StartTranscriptionRequest): Promise<TranscriptionStatusResponse> {
    if (!/^voice\/\d{4}-\d{2}-\d{2}\/[a-f0-9-]{36}\.(webm|wav|mp3|m4a)$/.test(req.objectKey)) {
      throw Errors.validation('Transcription objectKey must reference a private voice/* S3 object');
    }

    const jobId = `ss-${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    if (!this.transcribeClient) {
      return {
        jobId,
        objectKey: req.objectKey,
        status: 'QUEUED',
        provider: 'FALLBACK_STUB',
        updatedAt: now,
      };
    }

    const mediaFormat = req.objectKey.endsWith('.wav')
      ? 'wav'
      : req.objectKey.endsWith('.mp3')
        ? 'mp3'
        : req.objectKey.endsWith('.m4a')
          ? 'mp4'
          : 'webm';

    try {
      await this.transcribeClient.send(
        new StartTranscriptionJobCommand({
          TranscriptionJobName: jobId,
          Media: {
            MediaFileUri: `s3://${this.config.evidenceBucketName}/${req.objectKey}`,
          },
          MediaFormat: mediaFormat,
          IdentifyLanguage: req.languageHint === 'auto' || !req.languageHint,
          LanguageCode:
            req.languageHint === 'hi-IN' || req.languageHint === 'en-IN'
              ? req.languageHint
              : undefined,
          LanguageOptions:
            req.languageHint === 'auto' || !req.languageHint ? ['hi-IN', 'en-IN'] : undefined,
        }),
      );

      return {
        jobId,
        objectKey: req.objectKey,
        status: 'IN_PROGRESS',
        provider: 'AMAZON_TRANSCRIBE',
        updatedAt: now,
      };
    } catch (err) {
      logWarn('transcribe_start_failed', {
        jobId,
        error: err instanceof Error ? err.message : String(err),
      });
      return {
        jobId,
        objectKey: req.objectKey,
        status: 'FAILED',
        provider: 'AMAZON_TRANSCRIBE',
        updatedAt: now,
      };
    }
  }

  async getTranscriptionStatus(jobId: string): Promise<TranscriptionStatusResponse> {
    if (!/^ss-[0-9a-f-]{36}$/.test(jobId)) throw Errors.validation('Invalid job reference');
    const now = new Date().toISOString();
    if (!this.transcribeClient) {
      return {
        jobId,
        objectKey: 'voice/stub',
        status: 'FAILED',
        provider: 'FALLBACK_STUB',
        updatedAt: now,
      };
    }

    const res = await this.transcribeClient.send(
      new GetTranscriptionJobCommand({ TranscriptionJobName: jobId }),
    );
    const job = res.TranscriptionJob;
    const rawStatus = job?.TranscriptionJobStatus;

    let status: TranscriptionStatusResponse['status'] = 'IN_PROGRESS';
    if (rawStatus === 'COMPLETED') status = 'COMPLETED';
    else if (rawStatus === 'FAILED') status = 'FAILED';

    let transcriptText: string | undefined;
    const transcriptUri = job?.Transcript?.TranscriptFileUri;
    if (status === 'COMPLETED' && transcriptUri) {
      const resp = await fetch(transcriptUri);
      if (resp.ok) {
        const json = (await resp.json()) as {
          results?: { transcripts?: Array<{ transcript?: string }> };
        };
        transcriptText = json.results?.transcripts?.[0]?.transcript;
      }
    }

    return {
      jobId,
      objectKey: job?.Media?.MediaFileUri ?? '',
      status,
      transcriptText,
      detectedLanguage: job?.LanguageCode,
      provider: 'AMAZON_TRANSCRIBE',
      updatedAt: now,
    };
  }

  async synthesizeSpeech(req: SynthesizeSpeechRequest): Promise<SynthesizeSpeechResponse> {
    const voiceId = req.language === 'hi-IN' ? 'Kajal' : 'Aditi';
    if (!this.pollyClient) {
      return {
        voiceId,
        provider: 'FALLBACK_STUB',
        expiresInSeconds: this.config.presignedUrlTtlSeconds,
      };
    }

    try {
      const out = await this.pollyClient.send(
        new SynthesizeSpeechCommand({
          OutputFormat: 'mp3',
          Text: req.text.slice(0, 1500),
          VoiceId: voiceId,
          LanguageCode: req.language,
          Engine: voiceId === 'Kajal' ? 'neural' : 'standard',
        }),
      );

      if (!out.AudioStream) {
        throw new Error('Empty Polly AudioStream');
      }
      const bytes = await out.AudioStream.transformToByteArray();
      const datePart = new Date().toISOString().slice(0, 10);
      const objectKey = `voice/tts/${datePart}/${crypto.randomUUID()}.mp3`;
      await this.storage.putPrivateAudio(objectKey, bytes, 'audio/mpeg');
      const audioUrl = await this.storage.createPresignedDownloadUrl(objectKey);

      return {
        audioUrl,
        objectKey,
        voiceId,
        provider: 'AMAZON_POLLY',
        expiresInSeconds: this.config.presignedUrlTtlSeconds,
      };
    } catch (err) {
      logWarn('polly_synthesize_failed', {
        voiceId,
        error: err instanceof Error ? err.message : String(err),
      });
      return {
        voiceId,
        provider: 'FALLBACK_STUB',
        expiresInSeconds: this.config.presignedUrlTtlSeconds,
      };
    }
  }
}
