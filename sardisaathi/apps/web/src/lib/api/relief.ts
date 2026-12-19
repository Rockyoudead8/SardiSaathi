import type {
  AcceptTaskRequest,
  CompleteTaskRequest,
  CreateDonationRequest,
  CreateDonationResponse,
  CreateIncidentRequest,
  CreateIncidentResponse,
  DonationPublicView,
  PublicIncidentView,
  RewardsCatalogueResponse,
  RewardsLedgerResponse,
  TaskRecord,
  UpdateTaskStatusRequest,
  UpsertVolunteerProfileRequest,
  VolunteerProfile,
} from '@sardisaathi/shared-contracts';
import type { SessionState } from '../auth/session';
import { requestJson } from './client';
import { demoRelief } from '../mocks/relief';

const authenticated = (s: SessionState) => (s.isAuthenticated ? '/authenticated' : '');
const write = (body: unknown, method = 'POST') => ({ method, body: JSON.stringify(body) });
export function relief(s: SessionState) {
  const task = (
    id: string,
    action: string,
    body: AcceptTaskRequest | UpdateTaskStatusRequest | CompleteTaskRequest,
  ) => {
    if (!s.isAuthenticated || s.role !== 'VOLUNTEER') throw Error('Volunteer sign-in required.');
    return s.apiMode === 'mock'
      ? demoRelief.task(s, id, body)
      : requestJson<TaskRecord>(
          `/tasks/${encodeURIComponent(id)}/${action}`,
          s,
          write(body, action === 'status' ? 'PATCH' : 'POST'),
        );
  };
  return {
    report: (body: CreateIncidentRequest) =>
      s.apiMode === 'mock'
        ? demoRelief.report(body)
        : requestJson<CreateIncidentResponse>('/incidents' + authenticated(s), s, write(body)),
    donate: (body: CreateDonationRequest) =>
      s.apiMode === 'mock'
        ? demoRelief.donate(s, body)
        : requestJson<CreateDonationResponse>('/donations' + authenticated(s), s, write(body)),
    track: async (kind: 'incidents' | 'donations', id: string, token: string) => {
      if (!/^[\w-]{1,64}$/.test(id) || !token || token.length > 512)
        throw Error('Enter the reference and private token from your receipt.');
      if (s.apiMode === 'mock') return demoRelief.track(kind, id, token);
      return requestJson<DonationPublicView | PublicIncidentView>(
        `/${kind}/${id}`,
        { ...s, jwtToken: undefined, userId: undefined, role: 'PUBLIC', isAuthenticated: false },
        { headers: { 'X-Tracking-Token': token } },
      );
    },
    donation: (id: string) =>
      s.apiMode === 'mock'
        ? demoRelief.donation(id)
        : requestJson<DonationPublicView>(`/donations/${encodeURIComponent(id)}/authenticated`, s),
    ledger: () =>
      s.apiMode === 'mock'
        ? demoRelief.ledger(s)
        : requestJson<RewardsLedgerResponse>('/rewards/ledger', s),
    catalogue: () =>
      s.apiMode === 'mock'
        ? demoRelief.catalogue()
        : requestJson<RewardsCatalogueResponse>('/rewards/catalogue', s),
    profile: (body: UpsertVolunteerProfileRequest) =>
      s.apiMode === 'mock'
        ? demoRelief.profile(s, body)
        : requestJson<VolunteerProfile>('/volunteers/profile', s, write(body, 'PUT')),
    duty: (available: boolean) => s.apiMode === 'mock'
      ? demoRelief.duty(s, available)
      : requestJson<VolunteerProfile>('/volunteers/profile', s, write({ available }, 'PUT')),
    accept: (id: string, explicitConfirmation: true) =>
      task(id, 'accept', { explicitConfirmation }),
    progress: (
      id: string,
      status: 'IN_PROGRESS' | 'REASSIGNMENT_REQUESTED',
      note?: string,
      handoffBlockReason?: UpdateTaskStatusRequest['handoffBlockReason'],
    ) => task(id, 'status', { status, note, handoffBlockReason }),
    complete: (id: string, body: CompleteTaskRequest) => task(id, 'complete', body),
  };
}
