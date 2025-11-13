import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
  ScrollView,
} from 'react-native';
import { supabase } from '../services/supabase';
import { TravelDetail } from '../types/database.types';
import { TravelDetailsNavigationProp, TravelDetailsRouteProp } from '../navigation/types';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

interface Props {
  navigation: TravelDetailsNavigationProp;
  route: TravelDetailsRouteProp;
}

type DetailType = 'accommodation' | 'transportation' | 'other';

export default function TravelDetailsScreen({ navigation, route }: Props) {
  const { tripId } = route.params;
  const { user } = useAuth();
  const [details, setDetails] = useState<TravelDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [newDetail, setNewDetail] = useState({
    type: 'accommodation' as DetailType,
    title: '',
    description: '',
    booking_reference: '',
    start_date: '',
    end_date: '',
    location: '',
    notes: '',
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchDetails();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('travel_details_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'travel_details', filter: `trip_id=eq.${tripId}` },
        () => fetchDetails()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tripId]);

  const fetchDetails = async () => {
    try {
      const { data, error } = await supabase
        .from('travel_details')
        .select('*')
        .eq('trip_id', tripId)
        .order('start_date', { ascending: true });

      if (error) throw error;
      setDetails(data || []);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const createDetail = async () => {
    if (!newDetail.title.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }

    setCreating(true);
    try {
      const { error } = await supabase.from('travel_details').insert({
        trip_id: tripId,
        type: newDetail.type,
        title: newDetail.title,
        description: newDetail.description || null,
        booking_reference: newDetail.booking_reference || null,
        start_date: newDetail.start_date || null,
        end_date: newDetail.end_date || null,
        location: newDetail.location || null,
        notes: newDetail.notes || null,
        created_by: user!.id,
      });

      if (error) throw error;

      setModalVisible(false);
      setNewDetail({
        type: 'accommodation',
        title: '',
        description: '',
        booking_reference: '',
        start_date: '',
        end_date: '',
        location: '',
        notes: '',
      });
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setCreating(false);
    }
  };

  const deleteDetail = async (detailId: string) => {
    Alert.alert(
      'Delete Detail',
      'Are you sure you want to delete this travel detail?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('travel_details')
                .delete()
                .eq('id', detailId);

              if (error) throw error;
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case 'accommodation':
        return 'bed-outline';
      case 'transportation':
        return 'car-outline';
      default:
        return 'document-outline';
    }
  };

  const renderDetail = ({ item }: { item: TravelDetail }) => (
    <View style={styles.detailCard}>
      <View style={styles.detailHeader}>
        <View style={styles.detailHeaderLeft}>
          <Ionicons name={getIconForType(item.type)} size={24} color="#2563eb" />
          <View style={styles.detailHeaderText}>
            <Text style={styles.detailType}>{item.type.toUpperCase()}</Text>
            <Text style={styles.detailTitle}>{item.title}</Text>
          </View>
        </View>
        {item.created_by === user?.id && (
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => deleteDetail(item.id)}
          >
            <Ionicons name="trash-outline" size={18} color="#ef4444" />
          </TouchableOpacity>
        )}
      </View>

      {item.description && (
        <Text style={styles.detailDescription}>{item.description}</Text>
      )}

      {item.booking_reference && (
        <View style={styles.detailInfo}>
          <Text style={styles.detailLabel}>Booking Ref:</Text>
          <Text style={styles.detailValue}>{item.booking_reference}</Text>
        </View>
      )}

      {item.location && (
        <View style={styles.detailInfo}>
          <Ionicons name="location-outline" size={14} color="#666" />
          <Text style={styles.detailValue}>{item.location}</Text>
        </View>
      )}

      {(item.start_date || item.end_date) && (
        <View style={styles.detailInfo}>
          <Ionicons name="calendar-outline" size={14} color="#666" />
          <Text style={styles.detailValue}>
            {item.start_date && new Date(item.start_date).toLocaleString()}
            {item.start_date && item.end_date && ' - '}
            {item.end_date && new Date(item.end_date).toLocaleString()}
          </Text>
        </View>
      )}

      {item.notes && (
        <View style={styles.notesContainer}>
          <Text style={styles.notesLabel}>Notes:</Text>
          <Text style={styles.notesText}>{item.notes}</Text>
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={details}
        renderItem={renderDetail}
        keyExtractor={(item) => item.id}
        contentContainerStyle={details.length === 0 ? styles.emptyContainer : styles.list}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="airplane-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No travel details yet</Text>
            <Text style={styles.emptySubtext}>Add accommodation, transportation, and more</Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <ScrollView contentContainerStyle={styles.modalScrollContent}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Add Travel Detail</Text>

              <Text style={styles.inputLabel}>Type</Text>
              <View style={styles.typeButtons}>
                {(['accommodation', 'transportation', 'other'] as DetailType[]).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeButton,
                      newDetail.type === type && styles.typeButtonActive,
                    ]}
                    onPress={() => setNewDetail({ ...newDetail, type })}
                    disabled={creating}
                  >
                    <Text
                      style={[
                        styles.typeButtonText,
                        newDetail.type === type && styles.typeButtonTextActive,
                      ]}
                    >
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput
                style={styles.input}
                placeholder="Title"
                value={newDetail.title}
                onChangeText={(text) => setNewDetail({ ...newDetail, title: text })}
                editable={!creating}
              />

              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Description (optional)"
                value={newDetail.description}
                onChangeText={(text) => setNewDetail({ ...newDetail, description: text })}
                multiline
                numberOfLines={2}
                editable={!creating}
              />

              <TextInput
                style={styles.input}
                placeholder="Booking Reference (optional)"
                value={newDetail.booking_reference}
                onChangeText={(text) => setNewDetail({ ...newDetail, booking_reference: text })}
                editable={!creating}
              />

              <TextInput
                style={styles.input}
                placeholder="Location (optional)"
                value={newDetail.location}
                onChangeText={(text) => setNewDetail({ ...newDetail, location: text })}
                editable={!creating}
              />

              <TextInput
                style={styles.input}
                placeholder="Start Date (YYYY-MM-DD HH:MM)"
                value={newDetail.start_date}
                onChangeText={(text) => setNewDetail({ ...newDetail, start_date: text })}
                editable={!creating}
              />

              <TextInput
                style={styles.input}
                placeholder="End Date (YYYY-MM-DD HH:MM)"
                value={newDetail.end_date}
                onChangeText={(text) => setNewDetail({ ...newDetail, end_date: text })}
                editable={!creating}
              />

              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Notes (optional)"
                value={newDetail.notes}
                onChangeText={(text) => setNewDetail({ ...newDetail, notes: text })}
                multiline
                numberOfLines={3}
                editable={!creating}
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => {
                    setModalVisible(false);
                    setNewDetail({
                      type: 'accommodation',
                      title: '',
                      description: '',
                      booking_reference: '',
                      start_date: '',
                      end_date: '',
                      location: '',
                      notes: '',
                    });
                  }}
                  disabled={creating}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalButton, styles.addButton, creating && styles.buttonDisabled]}
                  onPress={createDetail}
                  disabled={creating}
                >
                  <Text style={styles.addButtonText}>
                    {creating ? 'Adding...' : 'Add'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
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
  list: {
    padding: 15,
  },
  emptyContainer: {
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#666',
    marginTop: 20,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  detailCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  detailHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  detailHeaderText: {
    marginLeft: 12,
    flex: 1,
  },
  detailType: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2563eb',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  deleteButton: {
    padding: 4,
  },
  detailDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    lineHeight: 20,
  },
  detailInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    marginRight: 8,
  },
  detailValue: {
    fontSize: 13,
    color: '#666',
    marginLeft: 4,
    flex: 1,
  },
  notesContainer: {
    marginTop: 8,
    padding: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  typeButtons: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  typeButton: {
    flex: 1,
    padding: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    alignItems: 'center',
    marginRight: 8,
  },
  typeButtonActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  typeButtonText: {
    fontSize: 12,
    color: '#666',
    textTransform: 'capitalize',
  },
  typeButtonTextActive: {
    color: '#fff',
    fontWeight: '600',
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
    height: 60,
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
  addButton: {
    backgroundColor: '#2563eb',
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
