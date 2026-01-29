import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  RefreshControl
} from 'react-native';
import {
  Card,
  Title,
  Text,
  Searchbar,
  Menu,
  Chip,
  Divider,
  FAB,
  Button,
  Portal,
  Dialog,
  TextInput as PaperTextInput
} from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import { RectButton } from 'react-native-gesture-handler';
import { format, parseISO } from 'date-fns';

import { RootState } from '../store';
import { 
  fetchTransactions, 
  deleteTransaction, 
  updateTransaction,
  setFilters,
  clearFilters 
} from '../store/slices/transactionsSlice';
import { Transaction } from '../types';

const categories = [
  'All Categories',
  'Food & Dining',
  'Shopping',
  'Transport',
  'Entertainment',
  'Bills',
  'Healthcare',
  'Transfer',
  'Salary',
  'Investments',
  'Groceries',
  'Other'
];

const banks = [
  'All Banks',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'SBI',
  'Kotak Mahindra Bank',
  'Manual Entry'
];

const types = ['All Types', 'Debit', 'Credit'];

export default function TransactionHistoryScreen() {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  
  const { items: transactions, loading, filters } = useSelector(
    (state: RootState) => state.transactions
  );
  
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  
  
  const [showCategoryMenu, setShowCategoryMenu] = useState(false);
  const [showBankMenu, setShowBankMenu] = useState(false);
  const [showTypeMenu, setShowTypeMenu] = useState(false);
  

  const [editDialogVisible, setEditDialogVisible] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDescription, setEditDescription] = useState('');
  
  useEffect(() => {
    dispatch(fetchTransactions(filters));
  }, [filters]);
  
  useEffect(() => {
    filterTransactions();
  }, [transactions, searchQuery]);
  
  const filterTransactions = () => {
    let filtered = [...transactions];
    

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(t => 
        t.description?.toLowerCase().includes(query) ||
        t.category.toLowerCase().includes(query) ||
        t.bankName?.toLowerCase().includes(query) ||
        t.amount.toString().includes(query)
      );
    }
    
    setFilteredTransactions(filtered);
  };
  
  const onRefresh = async () => {
    setRefreshing(true);
    await dispatch(fetchTransactions(filters) as any);
    setRefreshing(false);
  };
  
  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };
  
  const formatDate = (dateString: string) => {
    try {
      const date = parseISO(dateString);
      return format(date, 'dd MMM yyyy');
    } catch (error) {
      return dateString;
    }
  };
  
  const getCategoryColor = (category: string) => {
    const categoryColors: Record<string, string> = {
      'Food & Dining': '#FF6B6B',
      'Shopping': '#4ECDC4',
      'Transport': '#45B7D1',
      'Entertainment': '#96CEB4',
      'Bills': '#FFEAA7',
      'Healthcare': '#DDA0DD',
      'Transfer': '#98D8C8',
      'Salary': '#F7DC6F',
      'Investments': '#FF8A65',
      'Groceries': '#81C784',
      'Other': '#BBBBBB'
    };
    return categoryColors[category] || '#BBBBBB';
  };
  
  const handleDelete = (id: string) => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => dispatch(deleteTransaction(id))
        }
      ]
    );
  };
  
  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setEditAmount(transaction.amount.toString());
    setEditDescription(transaction.description || '');
    setEditDialogVisible(true);
  };
  
  const saveEdit = () => {
    if (!editingTransaction) return;
    
    const updates: Partial<Transaction> = {};
    const newAmount = parseFloat(editAmount);
    
    if (!isNaN(newAmount) && newAmount !== editingTransaction.amount) {
      updates.amount = newAmount;
    }
    
    if (editDescription !== editingTransaction.description) {
      updates.description = editDescription;
    }
    
    if (Object.keys(updates).length > 0) {
      dispatch(updateTransaction({
        id: editingTransaction.id,
        updates
      }));
    }
    
    setEditDialogVisible(false);
    setEditingTransaction(null);
  };
  
  const renderRightActions = (transaction: Transaction) => (
    <View style={styles.swipeActions}>
      <RectButton
        style={[styles.swipeButton, styles.editButton]}
        onPress={() => handleEdit(transaction)}
      >
        <Icon name="pencil" size={20} color="white" />
        <Text style={styles.swipeButtonText}>Edit</Text>
      </RectButton>
      <RectButton
        style={[styles.swipeButton, styles.deleteButton]}
        onPress={() => handleDelete(transaction.id)}
      >
        <Icon name="delete" size={20} color="white" />
        <Text style={styles.swipeButtonText}>Delete</Text>
      </RectButton>
    </View>
  );
  
  const renderTransaction = ({ item }: { item: Transaction }) => (
    <Swipeable
      renderRightActions={() => renderRightActions(item)}
      overshootRight={false}
    >
      <Card style={styles.transactionCard}>
        <Card.Content style={styles.transactionContent}>
          <View style={styles.transactionIconContainer}>
            <View 
              style={[
                styles.transactionIcon,
                { backgroundColor: getCategoryColor(item.category) + '20' }
              ]}
            >
              <Icon 
                name={item.type === 'debit' ? 'arrow-down' : 'arrow-up'} 
                size={20} 
                color={getCategoryColor(item.category)} 
              />
            </View>
          </View>
          
          <View style={styles.transactionDetails}>
            <Text style={styles.transactionDescription} numberOfLines={1}>
              {item.description || 'No description'}
            </Text>
            <View style={styles.transactionMeta}>
              <Chip 
                compact 
                style={[styles.categoryChip, { backgroundColor: getCategoryColor(item.category) + '20' }]}
                textStyle={{ color: getCategoryColor(item.category), fontSize: 10 }}
              >
                {item.category}
              </Chip>
              {item.bankName && (
                <Chip 
                  compact 
                  style={styles.bankChip}
                  textStyle={{ fontSize: 10 }}
                  icon="bank"
                >
                  {item.bankName}
                </Chip>
              )}
              <Text style={styles.transactionDate}>
                {formatDate(item.date)}
              </Text>
            </View>
          </View>
          
          <View style={styles.transactionAmountContainer}>
            <Text 
              style={[
                styles.transactionAmount,
                { color: item.type === 'debit' ? '#F44336' : '#4CAF50' }
              ]}
            >
              {item.type === 'debit' ? '-' : '+'}{formatCurrency(item.amount)}
            </Text>
            {item.source === 'sms' && (
              <Icon name="message-text" size={12} color="#666" style={styles.smsIcon} />
            )}
          </View>
        </Card.Content>
      </Card>
    </Swipeable>
  );
  
  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon name="receipt" size={80} color="#e0e0e0" />
      <Title style={styles.emptyStateTitle}>No Transactions</Title>
      <Text style={styles.emptyStateText}>
        {searchQuery || filters.category || filters.bank || filters.type
          ? 'No transactions match your filters'
          : 'Start by adding your first transaction or enable SMS tracking'}
      </Text>
      <Button 
        mode="contained" 
        onPress={() => navigation.navigate('Add' as never)}
        style={styles.emptyStateButton}
        icon="plus"
      >
        Add Transaction
      </Button>
    </View>
  );
  
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Search transactions..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
          iconColor="#666"
        />
      </View>
      
      <View style={styles.filtersContainer}>
        <Menu
          visible={showCategoryMenu}
          onDismiss={() => setShowCategoryMenu(false)}
          anchor={
            <Chip
              onPress={() => setShowCategoryMenu(true)}
              style={styles.filterChip}
              icon="tag-multiple"
            >
              {filters.category || 'Category'}
            </Chip>
          }
        >
          {categories.map((category) => (
            <Menu.Item
              key={category}
              onPress={() => {
                if (category === 'All Categories') {
                  dispatch(setFilters({ category: undefined }));
                } else {
                  dispatch(setFilters({ category }));
                }
                setShowCategoryMenu(false);
              }}
              title={category}
              style={[
                styles.menuItem,
                filters.category === category && styles.selectedMenuItem
              ]}
            />
          ))}
        </Menu>
        
        <Menu
          visible={showBankMenu}
          onDismiss={() => setShowBankMenu(false)}
          anchor={
            <Chip
              onPress={() => setShowBankMenu(true)}
              style={styles.filterChip}
              icon="bank"
            >
              {filters.bank || 'Bank'}
            </Chip>
          }
        >
          {banks.map((bank) => (
            <Menu.Item
              key={bank}
              onPress={() => {
                if (bank === 'All Banks') {
                  dispatch(setFilters({ bank: undefined }));
                } else {
                  dispatch(setFilters({ bank }));
                }
                setShowBankMenu(false);
              }}
              title={bank}
              style={[
                styles.menuItem,
                filters.bank === bank && styles.selectedMenuItem
              ]}
            />
          ))}
        </Menu>
        
        <Menu
          visible={showTypeMenu}
          onDismiss={() => setShowTypeMenu(false)}
          anchor={
            <Chip
              onPress={() => setShowTypeMenu(true)}
              style={styles.filterChip}
              icon="swap-vertical"
            >
              {filters.type ? filters.type.charAt(0).toUpperCase() + filters.type.slice(1) : 'Type'}
            </Chip>
          }
        >
          {types.map((type) => (
            <Menu.Item
              key={type}
              onPress={() => {
                if (type === 'All Types') {
                  dispatch(setFilters({ type: undefined }));
                } else {
                  dispatch(setFilters({ type: type.toLowerCase() }));
                }
                setShowTypeMenu(false);
              }}
              title={type}
              style={[
                styles.menuItem,
                filters.type === type.toLowerCase() && styles.selectedMenuItem
              ]}
            />
          ))}
        </Menu>
        
        {(filters.category || filters.bank || filters.type) && (
          <Chip
            onPress={() => dispatch(clearFilters())}
            style={styles.clearFilterChip}
            icon="close"
          >
            Clear Filters
          </Chip>
        )}
      </View>
      
      
      <View style={styles.countContainer}>
        <Text style={styles.countText}>
          {filteredTransactions.length} transaction{filteredTransactions.length !== 1 ? 's' : ''}
        </Text>
      </View>
      
      
      <FlatList
        data={filteredTransactions}
        renderItem={renderTransaction}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ItemSeparatorComponent={() => <Divider style={styles.divider} />}
        showsVerticalScrollIndicator={false}
      />
      
    
      <Portal>
        <Dialog 
          visible={editDialogVisible} 
          onDismiss={() => setEditDialogVisible(false)}
          style={styles.dialog}
        >
          <Dialog.Title>Edit Transaction</Dialog.Title>
          <Dialog.Content>
            <PaperTextInput
              label="Amount"
              value={editAmount}
              onChangeText={setEditAmount}
              keyboardType="decimal-pad"
              mode="outlined"
              style={styles.dialogInput}
              left={<PaperTextInput.Icon icon="currency-inr" />}
            />
            <PaperTextInput
              label="Description"
              value={editDescription}
              onChangeText={setEditDescription}
              mode="outlined"
              style={styles.dialogInput}
              multiline
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setEditDialogVisible(false)}>Cancel</Button>
            <Button onPress={saveEdit}>Save</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      
    
      <FAB
        style={styles.fab}
        icon="plus"
        color="white"
        onPress={() => navigation.navigate('Add' as never)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8
  },
  searchBar: {
    elevation: 0,
    backgroundColor: 'white',
    borderRadius: 8
  },
  filtersContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8
  },
  filterChip: {
    backgroundColor: 'white',
    elevation: 1
  },
  clearFilterChip: {
    backgroundColor: '#6200ee',
    elevation: 1
  },
  menuItem: {
    paddingVertical: 8
  },
  selectedMenuItem: {
    backgroundColor: '#6200ee10'
  },
  countContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'white',
    marginBottom: 8
  },
  countText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'right'
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 80
  },
  transactionCard: {
    elevation: 1,
    backgroundColor: 'white',
    borderRadius: 8
  },
  transactionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12
  },
  transactionIconContainer: {
    marginRight: 12
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center'
  },
  transactionDetails: {
    flex: 1
  },
  transactionDescription: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4
  },
  transactionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6
  },
  categoryChip: {
    height: 24
  },
  bankChip: {
    height: 24,
    backgroundColor: '#f0f0f0'
  },
  transactionDate: {
    fontSize: 12,
    color: '#999'
  },
  transactionAmountContainer: {
    alignItems: 'flex-end'
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold'
  },
  smsIcon: {
    marginTop: 2
  },
  swipeActions: {
    flexDirection: 'row',
    width: 160,
    marginVertical: 4
  },
  swipeButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20
  },
  editButton: {
    backgroundColor: '#2196F3'
  },
  deleteButton: {
    backgroundColor: '#F44336'
  },
  swipeButtonText: {
    color: 'white',
    fontSize: 12,
    marginTop: 4
  },
  divider: {
    height: 8,
    backgroundColor: 'transparent'
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80
  },
  emptyStateTitle: {
    fontSize: 20,
    color: '#666',
    marginTop: 16,
    marginBottom: 8
  },
  emptyStateText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 32
  },
  emptyStateButton: {
    backgroundColor: '#6200ee',
    borderRadius: 8
  },
  dialog: {
    backgroundColor: 'white',
    borderRadius: 12
  },
  dialogInput: {
    marginBottom: 12
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#6200ee'
  }
});