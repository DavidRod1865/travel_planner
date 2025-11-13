# Travel Planner - Group Trip Planning App

A mobile application built with Expo and React Native that allows users to collaboratively plan group trips, track expenses, manage itineraries, and share travel details in real-time.

## Features

- **User Authentication**: Secure sign up and login with Supabase Auth
- **Trip Management**: Create and manage multiple trips
- **Travel Partners**: Add and manage trip participants
- **Expense Tracking**: Track shared costs with automatic total calculations
- **Itinerary Planning**: Create detailed day-by-day itineraries
- **Travel Details**: Store accommodation, transportation, and other booking information
- **Real-time Sync**: All changes sync instantly across all users via Supabase real-time subscriptions
- **Responsive UI**: Clean, intuitive interface optimized for mobile devices

## Tech Stack

- **Frontend**: React Native with Expo
- **Backend**: Supabase (PostgreSQL database)
- **Authentication**: Supabase Auth
- **Real-time**: Supabase Real-time subscriptions
- **Navigation**: React Navigation
- **Language**: TypeScript

## Prerequisites

- Node.js (v14 or later)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Supabase account (free tier available at https://supabase.com)
- Expo Go app on your mobile device (optional, for testing)

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd travel_planner
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Supabase

1. Go to https://supabase.com and create a new project
2. Wait for the project to be provisioned
3. Go to Project Settings > API
4. Copy your project URL and anon key

### 4. Configure Database

1. Open the SQL Editor in your Supabase dashboard
2. Open the `SUPABASE_SCHEMA.md` file in this project
3. Copy and paste the SQL commands from that file into the SQL Editor
4. Execute the SQL to create all tables, policies, and indexes

### 5. Enable Real-time

In the Supabase dashboard:
1. Go to Database > Replication
2. Enable replication for the following tables:
   - profiles
   - trips
   - trip_members
   - costs
   - itinerary_items
   - travel_details

### 6. Configure Environment Variables

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Update `.env` with your Supabase credentials:
   ```
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

### 7. Run the Application

Start the development server:

```bash
npm start
```

Then:
- Press `a` to open in Android emulator
- Press `i` to open in iOS simulator (macOS only)
- Scan the QR code with Expo Go app on your physical device

## Project Structure

```
travel_planner/
├── src/
│   ├── contexts/          # React contexts (Auth)
│   ├── navigation/        # Navigation configuration
│   ├── screens/           # Screen components
│   ├── services/          # External services (Supabase)
│   └── types/             # TypeScript type definitions
├── App.tsx                # Main app component
├── SUPABASE_SCHEMA.md     # Database schema and setup
└── README.md              # This file
```

## Key Screens

1. **Authentication**: Login and Sign Up screens
2. **Trips List**: View all trips you're part of
3. **Trip Overview**: High-level trip information with quick stats
4. **Travel Partners**: Manage trip participants
5. **Costs**: Track and view all trip expenses
6. **Itinerary**: Plan day-by-day activities
7. **Travel Details**: Store booking information for accommodations, transportation, etc.

## Features in Detail

### Real-time Synchronization

All data changes are automatically synced across devices in real-time using Supabase subscriptions:
- When one user adds a cost, all other users see it immediately
- Trip updates, new itinerary items, and partner additions sync instantly
- No need to refresh - everything updates automatically

### Row-Level Security

The app uses Supabase Row-Level Security (RLS) policies to ensure:
- Users can only see trips they created or are members of
- Only trip creators can add/remove members
- Users can only edit/delete items they created
- All data is secure and properly scoped

### Expense Tracking

- Add expenses with description, amount, and category
- Track who paid for each expense
- Automatic total calculation
- Real-time updates across all devices

### Itinerary Planning

- Create time-based activities
- Add locations and descriptions
- Organize by date and time
- View chronological schedule

## Testing the App

### Create a Test Trip

1. Sign up with a test account
2. Create a new trip with a title and destination
3. Add some dates to your trip
4. Navigate through each section and add data:
   - Add a travel partner (you'll need another test account)
   - Add some expenses
   - Create itinerary items
   - Add travel details

### Test Real-time Features

1. Sign in on two different devices with different accounts
2. Add one user as a partner on a trip
3. Have one user make changes (add cost, update itinerary)
4. Watch the changes appear instantly on the other device

## Troubleshooting

### Common Issues

**"Access denied" when running Expo commands:**
- This is a network-related issue with Expo CLI
- Use `npm install` instead of `npx expo install` for packages

**Real-time not working:**
- Ensure you've enabled replication in Supabase dashboard
- Check that the SQL scripts ran successfully
- Verify your Supabase URL and keys are correct

**Authentication errors:**
- Double-check your `.env` file has the correct credentials
- Make sure you're using the anon key, not the service role key
- Verify email confirmation is disabled in Supabase Auth settings (for testing)

**Database errors:**
- Review the SQL execution logs in Supabase
- Ensure all tables were created successfully
- Check that RLS policies are enabled

## Future Enhancements

Potential features to add:
- Photo uploads for itinerary items and accommodations
- Expense splitting calculations
- Push notifications for trip updates
- Offline mode with sync when back online
- Export trip details to PDF
- Map integration for locations
- Currency conversion
- Comments and discussions per trip

## Contributing

Contributions are welcome! Please feel free to submit pull requests or open issues for bugs and feature requests.

## License

MIT License - feel free to use this project for learning or commercial purposes.

## Support

For issues or questions:
1. Check the Troubleshooting section above
2. Review the Supabase documentation
3. Open an issue in the repository
