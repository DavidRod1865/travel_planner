# Supabase Database Schema

## Setup Instructions

1. Create a new Supabase project at https://supabase.com
2. Copy your project URL and anon key
3. Create a `.env` file in the root directory with:
   ```
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
4. Run the SQL commands below in your Supabase SQL editor

## Database Tables

### profiles
Extends Supabase auth.users with additional user information.

```sql
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public profiles are viewable by everyone"
  ON profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Trigger to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

### trips
Main trip information.

```sql
CREATE TABLE trips (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  destination TEXT,
  start_date DATE,
  end_date DATE,
  description TEXT,
  created_by UUID REFERENCES auth.users(id) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view trips they're part of"
  ON trips FOR SELECT
  USING (
    auth.uid() = created_by OR
    EXISTS (
      SELECT 1 FROM trip_members
      WHERE trip_members.trip_id = trips.id
      AND trip_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create trips"
  ON trips FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Trip creators and members can update trips"
  ON trips FOR UPDATE
  USING (
    auth.uid() = created_by OR
    EXISTS (
      SELECT 1 FROM trip_members
      WHERE trip_members.trip_id = trips.id
      AND trip_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Trip creators can delete trips"
  ON trips FOR DELETE
  USING (auth.uid() = created_by);
```

### trip_members
Travel partners for each trip.

```sql
CREATE TABLE trip_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  trip_id UUID REFERENCES trips(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role TEXT DEFAULT 'member',
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(trip_id, user_id)
);

-- Enable RLS
ALTER TABLE trip_members ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view members of their trips"
  ON trip_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = trip_members.trip_id
      AND (trips.created_by = auth.uid() OR
           EXISTS (SELECT 1 FROM trip_members tm WHERE tm.trip_id = trips.id AND tm.user_id = auth.uid()))
    )
  );

CREATE POLICY "Trip creators can add members"
  ON trip_members FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = trip_id
      AND trips.created_by = auth.uid()
    )
  );

CREATE POLICY "Trip creators and the member themselves can remove members"
  ON trip_members FOR DELETE
  USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = trip_id
      AND trips.created_by = auth.uid()
    )
  );
```

### costs
Trip expenses tracking.

```sql
CREATE TABLE costs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  trip_id UUID REFERENCES trips(id) ON DELETE CASCADE NOT NULL,
  description TEXT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  paid_by UUID REFERENCES auth.users(id) NOT NULL,
  category TEXT,
  date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE costs ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view costs for their trips"
  ON costs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = costs.trip_id
      AND (trips.created_by = auth.uid() OR
           EXISTS (SELECT 1 FROM trip_members WHERE trip_members.trip_id = trips.id AND trip_members.user_id = auth.uid()))
    )
  );

CREATE POLICY "Trip members can create costs"
  ON costs FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = trip_id
      AND (trips.created_by = auth.uid() OR
           EXISTS (SELECT 1 FROM trip_members WHERE trip_members.trip_id = trips.id AND trip_members.user_id = auth.uid()))
    )
  );

CREATE POLICY "Users can update costs they created"
  ON costs FOR UPDATE
  USING (auth.uid() = paid_by);

CREATE POLICY "Users can delete costs they created"
  ON costs FOR DELETE
  USING (auth.uid() = paid_by);
```

### itinerary_items
Day-by-day itinerary planning.

```sql
CREATE TABLE itinerary_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  trip_id UUID REFERENCES trips(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  location TEXT,
  created_by UUID REFERENCES auth.users(id) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE itinerary_items ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view itinerary for their trips"
  ON itinerary_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = itinerary_items.trip_id
      AND (trips.created_by = auth.uid() OR
           EXISTS (SELECT 1 FROM trip_members WHERE trip_members.trip_id = trips.id AND trip_members.user_id = auth.uid()))
    )
  );

CREATE POLICY "Trip members can create itinerary items"
  ON itinerary_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = trip_id
      AND (trips.created_by = auth.uid() OR
           EXISTS (SELECT 1 FROM trip_members WHERE trip_members.trip_id = trips.id AND trip_members.user_id = auth.uid()))
    )
  );

CREATE POLICY "Users can update itinerary items they created"
  ON itinerary_items FOR UPDATE
  USING (auth.uid() = created_by);

CREATE POLICY "Users can delete itinerary items they created"
  ON itinerary_items FOR DELETE
  USING (auth.uid() = created_by);
```

### travel_details
Accommodation, transportation, and other travel logistics.

```sql
CREATE TABLE travel_details (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  trip_id UUID REFERENCES trips(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL, -- 'accommodation', 'transportation', 'other'
  title TEXT NOT NULL,
  description TEXT,
  booking_reference TEXT,
  start_date TIMESTAMP WITH TIME ZONE,
  end_date TIMESTAMP WITH TIME ZONE,
  location TEXT,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE travel_details ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view travel details for their trips"
  ON travel_details FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = travel_details.trip_id
      AND (trips.created_by = auth.uid() OR
           EXISTS (SELECT 1 FROM trip_members WHERE trip_members.trip_id = trips.id AND trip_members.user_id = auth.uid()))
    )
  );

CREATE POLICY "Trip members can create travel details"
  ON travel_details FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = trip_id
      AND (trips.created_by = auth.uid() OR
           EXISTS (SELECT 1 FROM trip_members WHERE trip_members.trip_id = trips.id AND trip_members.user_id = auth.uid()))
    )
  );

CREATE POLICY "Users can update travel details they created"
  ON travel_details FOR UPDATE
  USING (auth.uid() = created_by);

CREATE POLICY "Users can delete travel details they created"
  ON travel_details FOR DELETE
  USING (auth.uid() = created_by);
```

## Enable Realtime

After creating all tables, enable realtime for all tables:

```sql
-- Enable realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE trips;
ALTER PUBLICATION supabase_realtime ADD TABLE trip_members;
ALTER PUBLICATION supabase_realtime ADD TABLE costs;
ALTER PUBLICATION supabase_realtime ADD TABLE itinerary_items;
ALTER PUBLICATION supabase_realtime ADD TABLE travel_details;
```

## Indexes for Performance

```sql
-- Trips
CREATE INDEX trips_created_by_idx ON trips(created_by);

-- Trip Members
CREATE INDEX trip_members_trip_id_idx ON trip_members(trip_id);
CREATE INDEX trip_members_user_id_idx ON trip_members(user_id);

-- Costs
CREATE INDEX costs_trip_id_idx ON costs(trip_id);
CREATE INDEX costs_paid_by_idx ON costs(paid_by);

-- Itinerary Items
CREATE INDEX itinerary_items_trip_id_idx ON itinerary_items(trip_id);
CREATE INDEX itinerary_items_date_idx ON itinerary_items(date);

-- Travel Details
CREATE INDEX travel_details_trip_id_idx ON travel_details(trip_id);
CREATE INDEX travel_details_type_idx ON travel_details(type);
```
