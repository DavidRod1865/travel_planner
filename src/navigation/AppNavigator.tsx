import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuth } from '../contexts/AuthContext';
import { ActivityIndicator, View } from 'react-native';

// Auth Screens
import LoginScreen from '../screens/LoginScreen';
import SignUpScreen from '../screens/SignUpScreen';

// Main Screens
import TripsListScreen from '../screens/TripsListScreen';
import TripOverviewScreen from '../screens/TripOverviewScreen';
import TravelPartnersScreen from '../screens/TravelPartnersScreen';
import CostsScreen from '../screens/CostsScreen';
import ItineraryScreen from '../screens/ItineraryScreen';
import TravelDetailsScreen from '../screens/TravelDetailsScreen';

import { RootStackParamList, AuthStackParamList, TripStackParamList } from './types';

const RootStack = createStackNavigator<RootStackParamList>();
const AuthStack = createStackNavigator<AuthStackParamList>();
const TripStack = createStackNavigator<TripStackParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="SignUp" component={SignUpScreen} />
    </AuthStack.Navigator>
  );
}

function TripNavigator() {
  return (
    <TripStack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#2563eb',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <TripStack.Screen
        name="TripsList"
        component={TripsListScreen}
        options={{ headerShown: false }}
      />
      <TripStack.Screen
        name="TripOverview"
        component={TripOverviewScreen}
        options={{ title: 'Trip Overview' }}
      />
      <TripStack.Screen
        name="TravelPartners"
        component={TravelPartnersScreen}
        options={{ title: 'Travel Partners' }}
      />
      <TripStack.Screen
        name="Costs"
        component={CostsScreen}
        options={{ title: 'Costs' }}
      />
      <TripStack.Screen
        name="Itinerary"
        component={ItineraryScreen}
        options={{ title: 'Itinerary' }}
      />
      <TripStack.Screen
        name="TravelDetails"
        component={TravelDetailsScreen}
        options={{ title: 'Travel Details' }}
      />
    </TripStack.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <RootStack.Screen name="Main" component={TripNavigator} />
        ) : (
          <RootStack.Screen name="Auth" component={AuthNavigator} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}
