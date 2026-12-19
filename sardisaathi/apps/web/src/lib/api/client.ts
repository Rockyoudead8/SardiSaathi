import type {
  ApiErrorEnvelope,
  CreateShelterRequest,
  CreateShelterReservationRequest,
  CreateTaskRequest,
  DonationDemandItem,
  DonationOperationalView,
  DonationStatus,
  IncidentStatus,
  IntelligenceAlertsResponse,
  IntelligenceOverviewResponse,
  IntelligenceResourceGapsResponse,
  IntelligenceRiskMapResponse,
  IntelligenceWeatherResponse,
  OperationalIncidentView,
  RecordHandoverRequest,
  ShelterInventoryItem,
  ShelterOperationalView,
  ShelterPublicView,
  ShelterRecommendation,
  ShelterReservation,
  TaskRecord,
  UpdateIncidentStatusRequest,
  UpdateShelterInventoryRequest,
  UpdateShelterRequest,
  VerifyDonationRequest,
  VerifyDonationResponse,
  VerifyIncidentRequest,
  VolunteerProfile,
} from '@sardisaathi/shared-contracts';
import { DEMO_DONATION_DEMAND_FIXTURE } from '@sardisaathi/shared-contracts';
import type { SessionState } from '../auth/session';
import {
  MOCK_DONATIONS,
  MOCK_INCIDENTS,
  MOCK_SHELTERS,
  MOCK_TASKS,
  MOCK_VOLUNTEERS,
} from '../mocks/admin.mock';
import {
  getMockAlerts,
  getMockIntelligenceOverview,
  getMockResourceGaps,
  getMockRiskMap,
  getMockWeather,
} from '../mocks/intelligence.mock';

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export interface ApiResult<T> {
  data: T;
  isMockMode: boolean;
}

function getBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000').replace(/\/$/, '');
}

function buildHeaders(
  session: Pick<SessionState, 'role' | 'userId' | 'jwtToken' | 'isDemoAuthMode'>,
): Record<string, string> {
  const headers: Record<string, string> = {};
  if (session.jwtToken) {
    headers.Authorization = `Bearer ${session.jwtToken}`;
  } else if (session.isDemoAuthMode && session.userId && session.role !== 'PUBLIC') {
    headers['x-dev-user-id'] = session.userId;
    headers['x-dev-role'] = session.role;
  }
  return headers;
}

export function watchLocalQueue(
  session: SessionState,
  refresh: () => void,
  setConnected: (connected: boolean) => void,
) {
  const base = getBaseUrl();
  if (
    !session.isDemoAuthMode ||
    session.apiMode !== 'api' ||
    !session.userId ||
    !['ADMIN', 'NGO', 'VOLUNTEER'].includes(session.role) ||
    !/^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(base)
  ) return;

  const controller = new AbortController();
  let retry: ReturnType<typeof setTimeout> | undefined;
  async function connect() {
    try {
      const response = await fetch(base + '/local-queue-updates', {
        headers: buildHeaders(session),
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!response.ok || !response.body) return;
      setConnected(true);
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = '';
      try {
        while (!controller.signal.aborted) {
          const { value, done } = await reader.read();
          if (done) break;
          const messages = (buffer + value).split('\n\n');
          buffer = messages.pop() ?? '';
          if (messages.includes('data: refresh')) refresh();
        }
      } finally {
        reader.releaseLock();
      }
    } catch {
      // Normal queue refreshes continue if the local stream is unavailable.
    } finally {
      if (!controller.signal.aborted) {
        setConnected(false);
        retry = setTimeout(() => void connect(), 3000);
      }
    }
  }
  void connect();
  return () => {
    clearTimeout(retry);
    controller.abort();
  };
}

export async function requestJson<T>(
  path: string,
  session: SessionState,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${getBaseUrl()}${path}`, {
    signal: AbortSignal.timeout(15000),
    ...init,
    headers: {
      ...buildHeaders(session),
      ...(init?.body != null ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers as Record<string, string> | undefined),
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    let code = 'HTTP_ERROR';
    let message = `Request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as ApiErrorEnvelope;
      if (errBody?.error) {
        code = errBody.error.code;
        message = errBody.error.message;
      }
    } catch {
      // ignore non-json error bodies
    }
    if (res.status === 401 && session.jwtToken) session.signOut();
    throw new ApiClientError(res.status, code, message);
  }

  return (await res.json()) as T;
}

// Mutable session-local mock store so Admin actions in pure mock mode visibly persist during review
const mockIncidentsState = MOCK_INCIDENTS;
const mockSheltersState = MOCK_SHELTERS;
const mockDonationsState = MOCK_DONATIONS;
const mockTasksState = MOCK_TASKS;

export const apiClient = {
  async balance(session: SessionState) {
    if (session.apiMode === 'mock')
      return mockDonationsState
        .filter((d) => d.donorId === session.userId)
        .reduce((n, d) => n + (d.pointsCredited ?? 0), 0);
    return (await requestJson<{ currentBalance: number }>('/rewards/balance', session))
      .currentBalance;
  },
  async getIntelligenceOverview(
    session: SessionState,
    includeSummary = false,
  ): Promise<ApiResult<IntelligenceOverviewResponse>> {
    if (session.apiMode === 'mock') {
      return { data: getMockIntelligenceOverview(session.areaId, session.role), isMockMode: true };
    }
    const qs = new URLSearchParams({ areaId: session.areaId });
    if (includeSummary) qs.set('includeSummary', 'true');
    const path =
      session.isAuthenticated && session.jwtToken
        ? `/intelligence/overview/authenticated?${qs}`
        : `/intelligence/overview?${qs}`;
    return {
      data: await requestJson<IntelligenceOverviewResponse>(path, session),
      isMockMode: false,
    };
  },

  async getWeather(session: SessionState): Promise<ApiResult<IntelligenceWeatherResponse>> {
    if (session.apiMode === 'mock') {
      return { data: getMockWeather(session.areaId), isMockMode: true };
    }
    return {
      data: await requestJson<IntelligenceWeatherResponse>(
        `/intelligence/weather?areaId=${encodeURIComponent(session.areaId)}`,
        session,
      ),
      isMockMode: false,
    };
  },

  async getAlerts(session: SessionState): Promise<ApiResult<IntelligenceAlertsResponse>> {
    if (session.apiMode === 'mock') {
      return { data: getMockAlerts(session.areaId), isMockMode: true };
    }
    return {
      data: await requestJson<IntelligenceAlertsResponse>(
        `/intelligence/alerts?areaId=${encodeURIComponent(session.areaId)}`,
        session,
      ),
      isMockMode: false,
    };
  },

  async getRiskMap(session: SessionState): Promise<ApiResult<IntelligenceRiskMapResponse>> {
    if (session.apiMode === 'mock') {
      return { data: getMockRiskMap(session.areaId), isMockMode: true };
    }
    return {
      data: await requestJson<IntelligenceRiskMapResponse>(
        `/intelligence/risk-map?areaId=${encodeURIComponent(session.areaId)}`,
        session,
      ),
      isMockMode: false,
    };
  },

  async getResourceGaps(
    session: SessionState,
  ): Promise<ApiResult<IntelligenceResourceGapsResponse>> {
    if (session.apiMode === 'mock') {
      return { data: getMockResourceGaps(session.areaId), isMockMode: true };
    }
    return {
      data: await requestJson<IntelligenceResourceGapsResponse>(
        `/intelligence/resource-gaps?areaId=${encodeURIComponent(session.areaId)}`,
        session,
      ),
      isMockMode: false,
    };
  },

  async listIncidents(
    session: SessionState,
    filters?: { areaId?: string; status?: IncidentStatus },
  ): Promise<ApiResult<OperationalIncidentView[]>> {
    if (session.apiMode === 'mock') {
      const filtered = mockIncidentsState.filter((i) => {
        if (filters?.areaId && i.areaId !== filters.areaId) return false;
        if (filters?.status && i.status !== filters.status) return false;
        return true;
      });
      return { data: filtered, isMockMode: true };
    }
    const qs = new URLSearchParams();
    if (filters?.areaId) qs.set('areaId', filters.areaId);
    if (filters?.status) qs.set('status', filters.status);
    const res = await requestJson<{ items: OperationalIncidentView[] }>(
      `/incidents?${qs}`,
      session,
    );
    return { data: res.items, isMockMode: false };
  },

  async getIncident(
    session: SessionState,
    id: string,
  ): Promise<ApiResult<OperationalIncidentView>> {
    if (session.apiMode === 'mock') {
      const found = mockIncidentsState.find((i) => i.incidentId === id);
      if (!found) throw new ApiClientError(404, 'NOT_FOUND', `Incident ${id} not found`);
      return { data: found, isMockMode: true };
    }
    return {
      data: await requestJson<OperationalIncidentView>(
        `/incidents/${encodeURIComponent(id)}/authenticated`,
        session,
      ),
      isMockMode: false,
    };
  },

  async verifyIncident(
    session: SessionState,
    id: string,
    body: VerifyIncidentRequest,
  ): Promise<ApiResult<OperationalIncidentView>> {
    if (session.apiMode === 'mock') {
      const found = mockIncidentsState.find((i) => i.incidentId === id);
      if (!found) throw new ApiClientError(404, 'NOT_FOUND', `Incident ${id} not found`);
      found.status =
        body.decision === 'MARK_DUPLICATE'
          ? 'DUPLICATE'
          : body.decision === 'REJECT'
            ? 'CANCELLED'
            : 'ASSISTANCE_REQUIRED';
      if (body.decision === 'VERIFY' || body.decision === 'ESCALATE_MEDICAL') {
        found.sourceType = 'VERIFIED_REPORT';
      }
      if (body.decision === 'ESCALATE_MEDICAL') found.medicalEscalationRequired = true;
      found.updatedAt = new Date().toISOString();
      return { data: { ...found }, isMockMode: true };
    }
    return {
      data: await requestJson<OperationalIncidentView>(
        `/incidents/${encodeURIComponent(id)}/verify`,
        session,
        { method: 'POST', body: JSON.stringify(body) },
      ),
      isMockMode: false,
    };
  },

  async updateIncidentStatus(
    session: SessionState,
    id: string,
    body: UpdateIncidentStatusRequest,
  ): Promise<ApiResult<OperationalIncidentView>> {
    if (session.apiMode === 'mock') {
      const found = mockIncidentsState.find((i) => i.incidentId === id);
      if (!found) throw new ApiClientError(404, 'NOT_FOUND', `Incident ${id} not found`);
      const now = new Date().toISOString();
      const task = mockTasksState.find((item) => item.taskId === found.assignedTaskId);
      if (body.status === 'RESOLVED' && task) {
        const latest = task.progressNotes.at(-1);
        const reviewedAt = latest?.handoff?.outcome === 'DELIVERED' ? latest.timestamp : undefined;
        if (task.status !== 'EVIDENCE_SUBMITTED' || !task.evidenceObjectKey ||
            reviewedAt !== body.reviewedHandoffAt)
          throw Error('Review the current evidence before verifying delivery.');
        task.status = 'COMPLETED';
        task.updatedAt = now;
        found.coordinatorFollowUp = false;
      }
      found.status = body.status;
      found.updatedAt = now;
      return { data: { ...found }, isMockMode: true };
    }
    return {
      data: await requestJson<OperationalIncidentView>(
        `/incidents/${encodeURIComponent(id)}/status`,
        session,
        { method: 'PATCH', body: JSON.stringify(body) },
      ),
      isMockMode: false,
    };
  },

  async listShelters(
    session: SessionState,
    params?: { areaId?: string; lat?: number; lng?: number; requiredBeds?: number },
  ): Promise<
    ApiResult<{
      shelters: Array<ShelterPublicView | ShelterOperationalView>;
      recommendations?: ShelterRecommendation[];
    }>
  > {
    if (session.apiMode === 'mock') {
      const filtered = params?.areaId
        ? mockSheltersState.filter((s) => s.areaId === params.areaId)
        : mockSheltersState;
      return {
        data: {
          shelters: ['PUBLIC', 'CITIZEN'].includes(session.role)
            ? filtered.filter((h) => h.verified && h.operatingStatus !== 'CLOSED')
            : filtered,
        },
        isMockMode: true,
      };
    }
    const qs = new URLSearchParams();
    if (params?.areaId) qs.set('areaId', params.areaId);
    if (params?.lat !== undefined) qs.set('lat', String(params.lat));
    if (params?.lng !== undefined) qs.set('lng', String(params.lng));
    if (params?.requiredBeds !== undefined) qs.set('requiredBeds', String(params.requiredBeds));
    return {
      data: await requestJson<{
        shelters: Array<ShelterPublicView | ShelterOperationalView>;
        recommendations?: ShelterRecommendation[];
      }>(`/shelters${session.isAuthenticated ? '/authenticated' : ''}?${qs}`, session),
      isMockMode: false,
    };
  },

  async createShelter(
    session: SessionState,
    body: CreateShelterRequest,
  ): Promise<ApiResult<ShelterOperationalView>> {
    if (session.apiMode === 'mock') {
      const now = new Date().toISOString();
      const occupied = body.occupiedBeds ?? 0;
      const created: ShelterOperationalView = {
        shelterId: `sh-mock-${Date.now()}`,
        name: body.name,
        areaId: body.areaId,
        approximateAddress: body.approximateAddress,
        lat: body.lat,
        lng: body.lng,
        operatingStatus: body.operatingStatus ?? 'OPEN',
        verified: Boolean(body.verified ?? true),
        capacityBeds: body.capacityBeds,
        occupiedBeds: occupied,
        availableBeds: body.capacityBeds - occupied,
        amenities: body.amenities ?? [],
        inventory: [],
        updatedAt: now,
        isSyntheticDemo: true,
      };
      mockSheltersState.unshift(created);
      return { data: created, isMockMode: true };
    }
    return {
      data: await requestJson<ShelterOperationalView>('/shelters', session, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
      isMockMode: false,
    };
  },

  async updateShelter(
    session: SessionState,
    id: string,
    body: UpdateShelterRequest,
  ): Promise<ApiResult<ShelterPublicView>> {
    if (session.apiMode === 'mock') {
      const s = mockSheltersState.find((x) => x.shelterId === id);
      if (!s) throw new ApiClientError(404, 'NOT_FOUND', `Shelter ${id} not found`);
      if ((body.occupiedBeds ?? s.occupiedBeds) > (body.capacityBeds ?? s.capacityBeds))
        throw Error('Occupancy exceeds capacity');
      if (body.capacityBeds !== undefined) s.capacityBeds = body.capacityBeds;
      if (body.occupiedBeds !== undefined) s.occupiedBeds = body.occupiedBeds;
      if (body.operatingStatus !== undefined) s.operatingStatus = body.operatingStatus;
      if (body.verified !== undefined) s.verified = body.verified;
      s.availableBeds = Math.max(0, s.capacityBeds - s.occupiedBeds);
      s.updatedAt = new Date().toISOString();
      return { data: { ...s }, isMockMode: true };
    }
    return {
      data: await requestJson<ShelterPublicView>(`/shelters/${encodeURIComponent(id)}`, session, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
      isMockMode: false,
    };
  },

  async updateShelterInventory(
    session: SessionState,
    id: string,
    body: UpdateShelterInventoryRequest,
  ): Promise<ApiResult<ShelterInventoryItem>> {
    if (session.apiMode === 'mock') {
      const s = mockSheltersState.find((x) => x.shelterId === id);
      if (!s) throw new ApiClientError(404, 'NOT_FOUND', `Shelter ${id} not found`);
      const cat = body.itemCategory.toUpperCase();
      const existing = s.inventory.find((i) => i.itemCategory === cat);
      const now = new Date().toISOString();
      const nextQty =
        body.absoluteQuantity !== undefined
          ? body.absoluteQuantity
          : (existing?.quantity ?? 0) + (body.quantityDelta ?? 0);
      if (nextQty < 0) throw new ApiClientError(409, 'CONFLICT', 'Insufficient stock');
      if (existing) {
        existing.quantity = nextQty;
        existing.updatedAt = now;
        return { data: { ...existing }, isMockMode: true };
      }
      const created: ShelterInventoryItem = {
        itemCategory: cat,
        quantity: nextQty,
        unit: body.unit,
        updatedAt: now,
      };
      s.inventory.push(created);
      return { data: created, isMockMode: true };
    }
    return {
      data: await requestJson<ShelterInventoryItem>(
        `/shelters/${encodeURIComponent(id)}/inventory`,
        session,
        { method: 'PATCH', body: JSON.stringify(body) },
      ),
      isMockMode: false,
    };
  },

  async reserveShelterBeds(
    session: SessionState,
    id: string,
    body: CreateShelterReservationRequest,
  ): Promise<ApiResult<ShelterReservation>> {
    if (session.apiMode === 'mock') {
      const s = mockSheltersState.find((x) => x.shelterId === id);
      if (
        !s ||
        !s.verified ||
        !['OPEN', 'LIMITED'].includes(s.operatingStatus) ||
        s.availableBeds < body.bedsRequested
      ) {
        throw new ApiClientError(409, 'CONFLICT', 'Insufficient shelter capacity');
      }
      s.occupiedBeds += body.bedsRequested;
      s.availableBeds -= body.bedsRequested;
      const now = new Date().toISOString();
      return {
        data: {
          reservationId: `res-mock-${Date.now()}`,
          shelterId: id,
          incidentId: body.incidentId,
          bedsReserved: body.bedsRequested,
          status: 'CONFIRMED',
          createdBy: session.userId ?? 'demo',
          expiresAt: now,
          createdAt: now,
        },
        isMockMode: true,
      };
    }
    return {
      data: await requestJson<ShelterReservation>(
        `/shelters/${encodeURIComponent(id)}/reservations`,
        session,
        { method: 'POST', body: JSON.stringify(body) },
      ),
      isMockMode: false,
    };
  },

  async listDonations(
    session: SessionState,
    filters?: { areaId?: string; status?: DonationStatus },
  ): Promise<ApiResult<DonationOperationalView[]>> {
    if (session.apiMode === 'mock') {
      const filtered = mockDonationsState.filter((d) => {
        if (filters?.areaId && d.areaId !== filters.areaId) return false;
        if (filters?.status && d.status !== filters.status) return false;
        return true;
      });
      return { data: filtered, isMockMode: true };
    }
    const qs = new URLSearchParams();
    if (filters?.areaId) qs.set('areaId', filters.areaId);
    if (filters?.status) qs.set('status', filters.status);
    const res = await requestJson<{ items: DonationOperationalView[] }>(
      `/donations?${qs}`,
      session,
    );
    return { data: res.items, isMockMode: false };
  },

  async getDonationDemand(session: SessionState): Promise<ApiResult<DonationDemandItem[]>> {
    if (session.apiMode === 'mock') {
      return {
        data: DEMO_DONATION_DEMAND_FIXTURE.filter((d) => d.areaId === session.areaId),
        isMockMode: true,
      };
    }
    const res = await requestJson<{ items: DonationDemandItem[] }>(
      `/donations/demand?areaId=${encodeURIComponent(session.areaId)}`,
      session,
    );
    return { data: res.items, isMockMode: false };
  },

  async recordHandover(
    session: SessionState,
    id: string,
    body: RecordHandoverRequest,
  ): Promise<ApiResult<DonationOperationalView>> {
    if (session.apiMode === 'mock') {
      const d = mockDonationsState.find((x) => x.donationId === id);
      if (!d) throw new ApiClientError(404, 'NOT_FOUND', `Donation ${id} not found`);
      d.status = 'PENDING_VERIFICATION';
      d.updatedAt = new Date().toISOString();
      return { data: { ...d }, isMockMode: true };
    }
    return {
      data: await requestJson<DonationOperationalView>(
        `/donations/${encodeURIComponent(id)}/handover`,
        session,
        { method: 'POST', body: JSON.stringify(body) },
      ),
      isMockMode: false,
    };
  },

  async verifyDonation(
    session: SessionState,
    id: string,
    body: VerifyDonationRequest,
  ): Promise<ApiResult<VerifyDonationResponse>> {
    if (session.apiMode === 'mock') {
      const d = mockDonationsState.find((x) => x.donationId === id);
      if (!d) throw new ApiClientError(404, 'NOT_FOUND', `Donation ${id} not found`);
      if (d.status === 'REWARDED') {
        return {
          data: {
            donationId: id,
            status: 'REWARDED',
            pointsCredited: d.pointsCredited ?? 0,
            rewardTransactionId: d.rewardTransactionId,
            alreadyCredited: true,
            verifiedAt: d.verifiedAt ?? new Date().toISOString(),
          },
          isMockMode: true,
        };
      }
      const total = body.verifiedItems.reduce((sum, i) => sum + i.receivedQuantity, 0);
      const pts =
        body.decision === 'REJECTED'
          ? 0
          : body.verifiedItems.reduce(
              (sum, line) =>
                sum +
                Math.round(
                  line.receivedQuantity *
                    {
                      BLANKETS: 50,
                      JACKETS: 45,
                      SWEATERS: 35,
                      WARM_CLOTHING: 25,
                      THERMAL_WEAR: 30,
                      FOOD_PACKETS: 15,
                    }[line.category] *
                    (line.condition === 'NEW' ? 1.2 : line.condition === 'CLEAN_USABLE' ? 0.9 : 1),
                ),
              0,
            );
      d.rewardTransactionId = pts ? 'rtx-mock-' + Date.now() : undefined;
      d.status = body.decision === 'REJECTED' ? 'REJECTED' : 'REWARDED';
      d.verifiedQuantityTotal = total;
      d.pointsCredited = pts;
      d.verifiedAt = new Date().toISOString();
      return {
        data: {
          donationId: id,
          status: d.status,
          pointsCredited: pts,
          rewardTransactionId: pts > 0 ? `rtx-mock-${Date.now()}` : undefined,
          alreadyCredited: false,
          verifiedAt: d.verifiedAt,
        },
        isMockMode: true,
      };
    }
    return {
      data: await requestJson<VerifyDonationResponse>(
        `/donations/${encodeURIComponent(id)}/verify`,
        session,
        { method: 'POST', body: JSON.stringify(body) },
      ),
      isMockMode: false,
    };
  },

  async listNearbyVolunteers(
    session: SessionState,
    includeOffDuty = false,
  ): Promise<ApiResult<VolunteerProfile[]>> {
    if (session.apiMode === 'mock') {
      return {
        data: MOCK_VOLUNTEERS.filter((v) => v.areaId === session.areaId && (v.available || includeOffDuty)),
        isMockMode: true,
      };
    }
    const query = new URLSearchParams({ areaId: session.areaId });
    if (includeOffDuty) query.set('includeOffDuty', 'true');
    const res = await requestJson<{ items: VolunteerProfile[] }>(
      `/volunteers/nearby?${query}`,
      session,
    );
    return { data: res.items, isMockMode: false };
  },

  async listNearbyTasks(session: SessionState): Promise<ApiResult<TaskRecord[]> & { onDuty?: boolean; dutyArea?: string }> {
    if (session.apiMode === 'mock') {
      const profile = MOCK_VOLUNTEERS.find(v => v.volunteerId === session.userId);
      return {
        onDuty: profile?.available, dutyArea: profile?.areaId,
        data: mockTasksState.filter(
          (t) =>
            (t.areaId === session.areaId &&
              (session.role !== 'VOLUNTEER' || t.status === 'AVAILABLE')) ||
            (session.role === 'VOLUNTEER' && t.assignedVolunteerId === session.userId &&
              !['CANCELLED', 'COMPLETED'].includes(t.status)),
        ),
        isMockMode: true,
      };
    }
    const res = await requestJson<{ items: TaskRecord[]; onDuty?: boolean; dutyArea?: string }>(
      `/tasks/nearby?areaId=${encodeURIComponent(session.areaId)}`,
      session,
    );
    return { data: res.items, onDuty: res.onDuty, dutyArea: res.dutyArea, isMockMode: false };
  },

  async getTask(session: SessionState, id: string) {
    if (session.apiMode === 'mock') {
      const task = mockTasksState.find((t) => t.taskId === id);
      if (!task) throw Error('Task unavailable');
      if (
        session.role === 'VOLUNTEER' &&
        task.status !== 'AVAILABLE' &&
        task.assignedVolunteerId !== session.userId
      )
        throw Error('Task no longer available.');
      return {
        ...task,
        evidenceDownloadUrl: task.evidenceObjectKey ? 'https://local-s3-stub.invalid/evidence' : undefined,
      };
    }
    return requestJson<TaskRecord>('/tasks/' + encodeURIComponent(id), session);
  },
  async reviewTask(
    session: SessionState,
    id: string,
    status: 'CANCELLED' | 'COMPLETED' | 'IN_PROGRESS',
    note?: string,
  ) {
    if (session.apiMode === 'mock') {
      const task = mockTasksState.find((item) => item.taskId === id);
      if (!task) throw Error('Task unavailable');
      const wasBlocked = task.status === 'REASSIGNMENT_REQUESTED';
      task.status = status;
      task.updatedAt = new Date().toISOString();
      task.progressNotes.push({
        timestamp: task.updatedAt,
        actorId: session.userId!,
        note: note || `Status changed to ${status}`,
        status,
      });
      const incident = mockIncidentsState.find((i) => i.assignedTaskId === id);
      if (incident) {
        if (status === 'CANCELLED') {
          incident.assignedTaskId = undefined;
          if (wasBlocked) incident.lastBlockedTaskId = task.taskId;
          incident.status = 'ASSISTANCE_REQUIRED';
        } else if (status === 'IN_PROGRESS') {
          incident.status = 'IN_PROGRESS';
        }
        incident.coordinatorFollowUp = false;
        incident.updatedAt = task.updatedAt;
      }
      return { ...task };
    }
    return requestJson<TaskRecord>('/tasks/' + encodeURIComponent(id) + '/status', session, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    });
  },
  async createTask(session: SessionState, body: CreateTaskRequest): Promise<ApiResult<TaskRecord>> {
    if (session.apiMode === 'mock') {
      const now = new Date().toISOString();
      const created: TaskRecord = {
        taskId: `tsk-mock-${Date.now()}`,
        taskType: body.taskType,
        incidentId: body.incidentId,
        donationId: body.donationId,
        shelterId: body.shelterId,
        areaId: body.areaId,
        title: body.title,
        instructions: body.instructions,
        needTypes: body.needTypes ?? [],
        priorityLevel: body.priorityLevel ?? 'MEDIUM',
        status: 'AVAILABLE',
        progressNotes: [
          {
            timestamp: now,
            actorId: session.userId ?? 'admin',
            note: 'Task created',
            status: 'AVAILABLE',
          },
        ],
        createdAt: now,
        updatedAt: now,
        isSyntheticDemo: true,
      };
      const incident = mockIncidentsState.find((i) => i.incidentId === body.incidentId);
      if (incident) incident.assignedTaskId = created.taskId;
      mockTasksState.unshift(created);
      return { data: created, isMockMode: true };
    }
    return {
      data: await requestJson<TaskRecord>('/tasks', session, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
      isMockMode: false,
    };
  },
};
