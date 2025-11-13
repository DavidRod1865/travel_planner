export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Profile, 'id' | 'created_at'>>;
      };
      trips: {
        Row: Trip;
        Insert: Omit<Trip, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Trip, 'id' | 'created_by' | 'created_at'>>;
      };
      trip_members: {
        Row: TripMember;
        Insert: Omit<TripMember, 'id' | 'joined_at'>;
        Update: Partial<Omit<TripMember, 'id' | 'trip_id' | 'user_id'>>;
      };
      costs: {
        Row: Cost;
        Insert: Omit<Cost, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Cost, 'id' | 'trip_id' | 'created_at'>>;
      };
      itinerary_items: {
        Row: ItineraryItem;
        Insert: Omit<ItineraryItem, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<ItineraryItem, 'id' | 'trip_id' | 'created_at'>>;
      };
      travel_details: {
        Row: TravelDetail;
        Insert: Omit<TravelDetail, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<TravelDetail, 'id' | 'trip_id' | 'created_at'>>;
      };
    };
  };
}

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Trip {
  id: string;
  title: string;
  destination: string | null;
  start_date: string | null;
  end_date: string | null;
  description: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface TripMember {
  id: string;
  trip_id: string;
  user_id: string;
  role: string;
  joined_at: string;
  profiles?: Profile;
}

export interface Cost {
  id: string;
  trip_id: string;
  description: string;
  amount: number;
  currency: string;
  paid_by: string;
  category: string | null;
  date: string;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
}

export interface ItineraryItem {
  id: string;
  trip_id: string;
  title: string;
  description: string | null;
  date: string;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface TravelDetail {
  id: string;
  trip_id: string;
  type: 'accommodation' | 'transportation' | 'other';
  title: string;
  description: string | null;
  booking_reference: string | null;
  start_date: string | null;
  end_date: string | null;
  location: string | null;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface TripWithDetails extends Trip {
  trip_members?: TripMember[];
  costs?: Cost[];
  itinerary_items?: ItineraryItem[];
  travel_details?: TravelDetail[];
}
