export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  role: 'user' | 'driver' | 'admin';
  createdAt: string;
  onboardingStatus?: 'not_started' | 'in_progress' | 'completed';
  driverDetails?: {
    vehicleModel: string;
    vehicleYear: string;
    licensePlate: string;
    documentsSubmitted: boolean;
    isApproved: boolean;
  };
}

export interface EarningRecord {
  id: string;
  driverId: string;
  amount: number;
  rideId: string;
  date: string;
}

export interface RideRequest {
  id: string;
  userId: string;
  driverId?: string;
  type: 'car' | 'bike';
  status: 'pending' | 'accepted' | 'ongoing' | 'completed' | 'cancelled' | 'scheduled';
  pickup: string;
  destination: string;
  pickupLocation?: { lat: number; lng: number };
  destinationLocation?: { lat: number; lng: number };
  fare: number;
  scheduledTime?: string;
  createdAt: string;
  driverLocation?: { lat: number; lng: number };
  driverName?: string;
  vehicleModel?: string;
  preferences?: {
    nonSmoking: boolean;
    quietRide: boolean;
    sameGender: boolean;
    musicGenre: string;
  };
  driverPreferences?: {
    nonSmoking: boolean;
    quietRide: boolean;
    sameGender: boolean;
    musicGenre: string;
  };
  passengerRated?: boolean;
  driverRated?: boolean;
  cancellationReason?: string;
  promoCode?: string;
  discountAmount?: number;
  paymentMethod?: 'wallet' | 'upi' | 'card';
}

export interface Review {
  id: string;
  rideId: string;
  fromId: string;
  toId: string;
  rating: number;
  comment?: string;
  type: 'passenger_to_driver' | 'driver_to_passenger';
  createdAt: string;
}

export interface CarpoolOffer {
  id: string;
  driverId: string;
  driverName: string;
  origin: string;
  destination: string;
  departureTime: string;
  seatsAvailable: number;
  pricePerSeat: number;
  passengers: string[];
  status: 'open' | 'full' | 'completed' | 'cancelled';
}
