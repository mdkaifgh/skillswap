export type EquipmentCategory =
  | 'Electronics'
  | 'Photography'
  | 'Sports'
  | 'Academic'
  | 'Accessories'
  | 'Musical Instruments';

export type EquipmentCondition = 'Excellent' | 'Good' | 'Fair';

export type SlotStatus = 'available' | 'booked';

export type RentalStatus = 'Booked' | 'Returned' | 'Cancelled';

export type TransactionType = 'Booking' | 'Refund' | 'Earning';

export interface Member {
  id: string;
  name: string;
  avatarInitials: string;
  department: string;
  year: string;
  bio: string;
  accentColor: string;
  createdAt: string;
}

export interface Slot {
  id: string;
  equipmentId: string;
  pickupTime: string; // ISO
  returnTime: string; // ISO
  status: SlotStatus;
}

export interface Equipment {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  category: EquipmentCategory;
  condition: EquipmentCondition;
  durationHours: number;
  creditCost: number; // 1-5
  averageRating: number;
  ratingCount: number;
  slots: Slot[];
  createdAt: string;
}

export interface Rental {
  id: string;
  borrowerId: string;
  ownerId: string;
  equipmentId: string;
  equipmentName: string;
  category: EquipmentCategory;
  slotId: string;
  pickupTime: string;
  returnTime: string;
  creditCost: number;
  status: RentalStatus;
  rating?: number;
  createdAt: string;
  cancelledAt?: string;
  returnedAt?: string;
  refundAmount?: number;
}

export interface Transaction {
  id: string;
  memberId: string;
  rentalId: string;
  type: TransactionType;
  amount: number; // negative for Booking, positive for Refund/Earning
  timestamp: string;
  description: string;
}

export interface CampusGearState {
  members: Member[];
  equipment: Equipment[];
  rentals: Rental[];
  transactions: Transaction[];
  activeMemberId: string;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface EquipmentRecommendation {
  equipment: Equipment;
  score: number;
  reasons: string[];
}
