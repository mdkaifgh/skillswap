export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SkillCategory =
  | 'Programming'
  | 'Design'
  | 'Media'
  | 'Communication'
  | 'Academics'
  | 'Productivity'
  | 'Music';

export type SessionDuration = 30 | 60;

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerTransactionType =
  | 'INITIAL_GRANT'
  | 'BOOKING_DEBIT'
  | 'CANCELLATION_REFUND'
  | 'MENTOR_EARNING';

export interface Member {
  id: string;
  name: string;
  avatarInitials: string;
  major: string;
  year: string;
  bio: string;
  skillsToTeach: string[];
  learningInterests: string[];
  accentColor: string;
}

export interface TimeSlot {
  id: string;
  offerId: string;
  startTime: string; // ISO string
  endTime: string; // ISO string
  isBooked: boolean;
}

export interface SkillOffer {
  id: string;
  mentorId: string;
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: SessionDuration;
  creditCost: number; // 1-5
  averageRating: number;
  ratingCount: number;
  slots: TimeSlot[];
  createdAt: string;
}

export interface BookingRating {
  stars: number; // 1-5
  comment?: string;
  ratedAt: string;
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  skillTitle: string;
  category: SkillCategory;
  startTime: string;
  endTime: string;
  creditsPaid: number;
  status: BookingStatus;
  createdAt: string;
  cancelledAt?: string;
  completedAt?: string;
  refundAmount?: number;
  rating?: BookingRating;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerTransactionType;
  amount: number; // positive for credit, negative for debit
  description: string;
  relatedBookingId?: string;
  relatedSkillTitle?: string;
  createdAt: string;
}

export interface AppState {
  members: Member[];
  offers: SkillOffer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  activeMemberId: string;
  participantRollNumber: string;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface SmartMatchRecommendation {
  offer: SkillOffer;
  score: number;
  reasons: string[];
}
