import type { ReservationStatus, ShelterOperatingStatus } from './enums.js';

export interface ShelterInventoryItem {
  itemCategory: string;
  quantity: number;
  unit: string;
  updatedAt: string;
  isStale?: boolean;
}

export interface ShelterPublicView {
  shelterId: string;
  name: string;
  areaId: string;
  approximateAddress: string;
  lat: number;
  lng: number;
  operatingStatus: ShelterOperatingStatus;
  verified: boolean;
  capacityBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  amenities: string[];
  publicPhone?: string;
  updatedAt: string;
  isSyntheticDemo?: boolean;
}

export interface ShelterOperationalView extends ShelterPublicView {
  inventory: ShelterInventoryItem[];
  contactRoleLabel?: string;
}

export interface CreateShelterRequest {
  name: string;
  areaId: string;
  approximateAddress: string;
  lat: number;
  lng: number;
  capacityBeds: number;
  occupiedBeds?: number;
  operatingStatus?: ShelterOperatingStatus;
  verified?: boolean;
  amenities?: string[];
  publicPhone?: string;
  initialInventory?: Array<{ itemCategory: string; quantity: number; unit: string }>;
}

export interface UpdateShelterRequest {
  expectedUpdatedAt?: string;
  operatingStatus?: ShelterOperatingStatus;
  capacityBeds?: number;
  occupiedBeds?: number;
  verified?: boolean;
  amenities?: string[];
  publicPhone?: string | null;
}

export interface UpdateShelterInventoryRequest {
  itemCategory: string;
  quantityDelta?: number;
  absoluteQuantity?: number;
  unit: string;
  reason: string;
}

export interface CreateShelterReservationRequest {
  incidentId: string;
  bedsRequested: number;
  notes?: string;
}

export interface ShelterReservation {
  reservationId: string;
  shelterId: string;
  incidentId: string;
  bedsReserved: number;
  status: ReservationStatus;
  createdBy: string;
  expiresAt: string;
  createdAt: string;
}

export interface ShelterRecommendation {
  shelter: ShelterPublicView;
  distanceKm: number;
  fitScore: number;
  fitReasons: string[];
  recommendationOnly: true;
}
