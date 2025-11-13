import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
} from 'react-native';
import { supabase } from '../services/supabase';
import { Trip, TripMember, Cost } from '../types/database.types';
import { TripOverviewNavigationProp, TripOverviewRouteProp } from '../navigation/types';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  navigation: TripOverviewNavigationProp;
  route: TripOverviewRouteProp;
}

export default function TripOverviewScreen({ navigation, route }: Props) {
  const { tripId } = route.params;
  const [trip, setTrip] = useState<Trip | null>(null);
  const [members, setMembers] = useState<TripMember[]>([]);
  const [costs, setCosts] = useState<Cost[]>([]);
  const [loading, setLoading] = useState(true);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editedTrip, setEditedTrip] = useState({
    title: '',
    destination: '',
    start_date: '',
    end_date: '',
    description: '',
  });

  useEffect(() => {
    fetchTripData();

    // Subscribe to real-time updates
    const tripsChannel = supabase
      .channel('trip_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'trips', filter: `id=eq.${tripId}` },
        () => fetchTripData()
      )
      .subscribe();

    const membersChannel = supabase
      .channel('members_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'trip_members', filter: `trip_id=eq.${tripId}` },
        () => fetchTripData()
      )
      .subscribe();

    const costsChannel = supabase
      .channel('costs_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'costs', filter: `trip_id=eq.${tripId}` },
        () => fetchTripData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(tripsChannel);
      supabase.removeChannel(membersChannel);
      supabase.removeChannel(costsChannel);
    };
  }, [tripId]);

  const fetchTripData = async () => {
    try {
      // Fetch trip details
      const { data: tripData, error: tripError } = await supabase
        .from('trips')
        .select('*')
        .eq('id', tripId)
        .single();

      if (tripError) throw tripError;
      setTrip(tripData);
      setEditedTrip({
        title: tripData.title,
        destination: tripData.destination || '',
        start_date: tripData.start_date || '',
        end_date: tripData.end_date || '',
        description: tripData.description || '',
      });

      // Fetch members
      const { data: membersData, error: membersError } = await supabase
        .from('trip_members')
        .select('*, profiles(*)')
        .eq('trip_id', tripId);

      if (membersError) throw membersError;
      setMembers(membersData || []);

      // Fetch costs
      const { data: costsData, error: costsError } = await supabase
        .from('costs')
        .select('*')
        .eq('trip_id', tripId);

      if (costsError) throw costsError;
      setCosts(costsData || []);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const updateTrip = async () => {
    try {
      const { error } = await supabase
        .from('trips')
        .update({
          title: editedTrip.title,
          destination: editedTrip.destination || null,
          start_date: editedTrip.start_date || null,
          end_date: editedTrip.end_date || null,
          description: editedTrip.description || null,
        })
        .eq('id', tripId);

      if (error) throw error;
      setEditModalVisible(false);
      Alert.alert('Success', 'Trip updated successfully');
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const totalCost = costs.reduce((sum, cost) => sum + Number(cost.amount), 0);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!trip) {
    return (
      <View style={styles.centerContainer}>
        <Text>Trip not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.title}>{trip.title}</Text>
            {trip.destination && (
              <Text style={styles.destination}>{trip.destination}</Text>
            )}
            {(trip.start_date || trip.end_date) && (
              <Text style={styles.dates}>
                {trip.start_date && new Date(trip.start_date).toLocaleDateString()}
                {trip.start_date && trip.end_date && ' - '}
                {trip.end_date && new Date(trip.end_date).toLocaleDateString()}
              </Text>
            )}
            {trip.description && (
              <Text style={styles.description}>{trip.description}</Text>
            )}
          </View>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => setEditModalVisible(true)}
          >
            <Ionicons name="pencil" size={20} color="#2563eb" />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Stats</Text>
          <View style={styles.statsContainer}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{members.length + 1}</Text>
              <Text style={styles.statLabel}>Members</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>${totalCost.toFixed(2)}</Text>
              <Text style={styles.statLabel}>Total Cost</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Manage Trip</Text>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('TravelPartners', { tripId })}
          >
            <View style={styles.menuItemLeft}>
              <Ionicons name="people" size={24} color="#2563eb" />
              <Text style={styles.menuItemText}>Travel Partners</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('Costs', { tripId })}
          >
            <View style={styles.menuItemLeft}>
              <Ionicons name="cash" size={24} color="#2563eb" />
              <Text style={styles.menuItemText}>Costs</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('Itinerary', { tripId })}
          >
            <View style={styles.menuItemLeft}>
              <Ionicons name="calendar" size={24} color="#2563eb" />
              <Text style={styles.menuItemText}>Itinerary</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('TravelDetails', { tripId })}
          >
            <View style={styles.menuItemLeft}>
              <Ionicons name="airplane" size={24} color="#2563eb" />
              <Text style={styles.menuItemText}>Travel Details</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#999" />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Trip</Text>

            <TextInput
              style={styles.input}
              placeholder="Trip Title"
              value={editedTrip.title}
              onChangeText={(text) => setEditedTrip({ ...editedTrip, title: text })}
            />

            <TextInput
              style={styles.input}
              placeholder="Destination"
              value={editedTrip.destination}
              onChangeText={(text) => setEditedTrip({ ...editedTrip, destination: text })}
            />

            <TextInput
              style={styles.input}
              placeholder="Start Date (YYYY-MM-DD)"
              value={editedTrip.start_date}
              onChangeText={(text) => setEditedTrip({ ...editedTrip, start_date: text })}
            />

            <TextInput
              style={styles.input}
              placeholder="End Date (YYYY-MM-DD)"
              value={editedTrip.end_date}
              onChangeText={(text) => setEditedTrip({ ...editedTrip, end_date: text })}
            />

            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Description"
              value={editedTrip.description}
              onChangeText={(text) => setEditedTrip({ ...editedTrip, description: text })}
              multiline
              numberOfLines={4}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={updateTrip}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  headerContent: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  destination: {
    fontSize: 16,
    color: '#2563eb',
    marginBottom: 4,
  },
  dates: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  editButton: {
    padding: 8,
  },
  section: {
    backgroundColor: '#fff',
    marginTop: 12,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statBox: {
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    flex: 1,
    marginHorizontal: 5,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2563eb',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuItemText: {
    fontSize: 16,
    color: '#1f2937',
    marginLeft: 12,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '85%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
    marginRight: 10,
  },
  cancelButtonText: {
    color: '#374151',
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#2563eb',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});
