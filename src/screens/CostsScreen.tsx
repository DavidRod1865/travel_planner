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
} from 'react-native';
import { supabase } from '../services/supabase';
import { Cost } from '../types/database.types';
import { CostsNavigationProp, CostsRouteProp } from '../navigation/types';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

interface Props {
  navigation: CostsNavigationProp;
  route: CostsRouteProp;
}

export default function CostsScreen({ navigation, route }: Props) {
  const { tripId } = route.params;
  const { user } = useAuth();
  const [costs, setCosts] = useState<Cost[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [newCost, setNewCost] = useState({
    description: '',
    amount: '',
    category: '',
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchCosts();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('costs_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'costs', filter: `trip_id=eq.${tripId}` },
        () => fetchCosts()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tripId]);

  const fetchCosts = async () => {
    try {
      const { data, error } = await supabase
        .from('costs')
        .select('*, profiles(*)')
        .eq('trip_id', tripId)
        .order('date', { ascending: false });

      if (error) throw error;
      setCosts(data || []);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const createCost = async () => {
    if (!newCost.description.trim() || !newCost.amount.trim()) {
      Alert.alert('Error', 'Please fill in description and amount');
      return;
    }

    const amount = parseFloat(newCost.amount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    setCreating(true);
    try {
      const { error } = await supabase.from('costs').insert({
        trip_id: tripId,
        description: newCost.description,
        amount: amount,
        category: newCost.category || null,
        paid_by: user!.id,
        currency: 'USD',
      });

      if (error) throw error;

      setModalVisible(false);
      setNewCost({ description: '', amount: '', category: '' });
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setCreating(false);
    }
  };

  const deleteCost = async (costId: string) => {
    Alert.alert(
      'Delete Cost',
      'Are you sure you want to delete this cost?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('costs')
                .delete()
                .eq('id', costId);

              if (error) throw error;
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const totalCost = costs.reduce((sum, cost) => sum + Number(cost.amount), 0);

  const renderCost = ({ item }: { item: Cost }) => (
    <View style={styles.costCard}>
      <View style={styles.costInfo}>
        <Text style={styles.costDescription}>{item.description}</Text>
        <Text style={styles.costDetails}>
          Paid by: {item.profiles?.full_name || 'Unknown'}
        </Text>
        {item.category && (
          <Text style={styles.costCategory}>{item.category}</Text>
        )}
        <Text style={styles.costDate}>
          {new Date(item.date).toLocaleDateString()}
        </Text>
      </View>
      <View style={styles.costRight}>
        <Text style={styles.costAmount}>
          ${Number(item.amount).toFixed(2)}
        </Text>
        {item.paid_by === user?.id && (
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => deleteCost(item.id)}
          >
            <Ionicons name="trash-outline" size={18} color="#ef4444" />
          </TouchableOpacity>
        )}
      </View>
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
      <View style={styles.totalContainer}>
        <Text style={styles.totalLabel}>Total Expenses</Text>
        <Text style={styles.totalAmount}>${totalCost.toFixed(2)}</Text>
      </View>

      <FlatList
        data={costs}
        renderItem={renderCost}
        keyExtractor={(item) => item.id}
        contentContainerStyle={costs.length === 0 ? styles.emptyContainer : styles.list}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="cash-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No expenses yet</Text>
            <Text style={styles.emptySubtext}>Add costs to track trip expenses</Text>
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
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Expense</Text>

            <TextInput
              style={styles.input}
              placeholder="Description"
              value={newCost.description}
              onChangeText={(text) => setNewCost({ ...newCost, description: text })}
              editable={!creating}
            />

            <TextInput
              style={styles.input}
              placeholder="Amount"
              value={newCost.amount}
              onChangeText={(text) => setNewCost({ ...newCost, amount: text })}
              keyboardType="decimal-pad"
              editable={!creating}
            />

            <TextInput
              style={styles.input}
              placeholder="Category (optional)"
              value={newCost.category}
              onChangeText={(text) => setNewCost({ ...newCost, category: text })}
              editable={!creating}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setModalVisible(false);
                  setNewCost({ description: '', amount: '', category: '' });
                }}
                disabled={creating}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.addButton, creating && styles.buttonDisabled]}
                onPress={createCost}
                disabled={creating}
              >
                <Text style={styles.addButtonText}>
                  {creating ? 'Adding...' : 'Add'}
                </Text>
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
  totalContainer: {
    backgroundColor: '#2563eb',
    padding: 20,
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    color: '#fff',
    marginBottom: 4,
  },
  totalAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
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
  costCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  costInfo: {
    flex: 1,
  },
  costDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  costDetails: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
  },
  costCategory: {
    fontSize: 12,
    color: '#2563eb',
    marginBottom: 2,
  },
  costDate: {
    fontSize: 12,
    color: '#999',
  },
  costRight: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  costAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  deleteButton: {
    padding: 4,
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
