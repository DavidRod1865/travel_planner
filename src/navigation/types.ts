import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

export type MainTabParamList = {
  TripsList: undefined;
  Profile: undefined;
};

export type TripStackParamList = {
  TripsList: undefined;
  TripOverview: { tripId: string };
  TravelPartners: { tripId: string };
  Costs: { tripId: string };
  Itinerary: { tripId: string };
  TravelDetails: { tripId: string };
  CreateTrip: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
};

// Navigation props
export type TripOverviewNavigationProp = StackNavigationProp<
  TripStackParamList,
  'TripOverview'
>;
export type TripOverviewRouteProp = RouteProp<TripStackParamList, 'TripOverview'>;

export type TravelPartnersNavigationProp = StackNavigationProp<
  TripStackParamList,
  'TravelPartners'
>;
export type TravelPartnersRouteProp = RouteProp<TripStackParamList, 'TravelPartners'>;

export type CostsNavigationProp = StackNavigationProp<TripStackParamList, 'Costs'>;
export type CostsRouteProp = RouteProp<TripStackParamList, 'Costs'>;

export type ItineraryNavigationProp = StackNavigationProp<TripStackParamList, 'Itinerary'>;
export type ItineraryRouteProp = RouteProp<TripStackParamList, 'Itinerary'>;

export type TravelDetailsNavigationProp = StackNavigationProp<
  TripStackParamList,
  'TravelDetails'
>;
export type TravelDetailsRouteProp = RouteProp<TripStackParamList, 'TravelDetails'>;
