export interface VoiceUploadUrlRequest {
  purpose: 'VOICE_REPORT' | 'TASK_EVIDENCE' | 'DONATION_EVIDENCE' | 'REPORT_PHOTO' | 'DONATION_PHOTO';
  contentType: 'audio/webm' | 'audio/wav' | 'audio/mpeg' | 'audio/mp4' | 'image/jpeg' | 'image/png' | 'image/webp';
  contentLengthBytes: number;
  areaId?: string;
}

export interface VoiceUploadUrlResponse {
  objectKey: string;
  uploadUrl: string;
  expiresInSeconds: number;
  maxBytes: number;
  requiredContentType: string;
}

export interface StartTranscriptionRequest {
  objectKey: string;
  languageHint?: 'hi-IN' | 'en-IN' | 'auto';
}

export interface TranscriptionStatusResponse {
  jobId: string;
  objectKey: string;
  status: 'QUEUED' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  transcriptText?: string;
  detectedLanguage?: string;
  provider: 'AMAZON_TRANSCRIBE' | 'FALLBACK_STUB';
  updatedAt: string;
}

export interface SynthesizeSpeechRequest {
  text: string;
  language: 'hi-IN' | 'en-IN';
}

export interface SynthesizeSpeechResponse {
  audioUrl?: string;
  objectKey?: string;
  voiceId: string;
  provider: 'AMAZON_POLLY' | 'FALLBACK_STUB';
  expiresInSeconds: number;
}
