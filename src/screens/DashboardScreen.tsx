import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  SafeAreaView,
  Dimensions
} from 'react-native';
import { Card, Title, Text, Button, FAB } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { VictoryPie, VictoryChart, VictoryBar, VictoryTheme } from 'victory-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { RootState } from '../store';
import { fetchTransactions } from '../store/slices/transactionsSlice';
import { fetchBanks } from '../store/slices/banksSlice';
import DatabaseService from '../services/database.service';
import { Transaction } from '../types';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  
  const [refreshing, setRefreshing] = useState(false);
  const [totalBalance, setTotalBalance] = useState(0);
  const [monthlyExpenses, setMonthlyExpenses] = useState(0);
  const [monthlyIncome, setMonthlyIncome] = useState(0);
  const [lastTransactions, setLastTransactions] = useState<Transaction[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  
  const transactions = useSelector((state: RootState) => state.transactions.items);
  const banks = useSelector((state: RootState) => state.banks.items);
  
  useEffect(() => {
    loadDashboardData();
    dispatch(fetchTransactions());
    dispatch(fetchBanks());
  }, []);
  
  const loadDashboardData = async () => {
    try {
      const now = new Date();
      const month = now.getMonth() + 1;
      const year = now.getFullYear();
      
      // Get total balance
      const balance = await DatabaseService.getTotalBalance();
      setTotalBalance(balance);
      
      // Get monthly expenses and income
      const expenses = await DatabaseService.getMonthlyExpenses(year, month);
      const income = await DatabaseService.getMonthlyIncome(year, month);
      setMonthlyExpenses(expenses);
      setMonthlyIncome(income);
      
      // Get last 5 transactions
      const lastTrx = await DatabaseService.getTransactions({}, 5);
      setLastTransactions(lastTrx);
      
      // Get category-wise spending
      const categorySpending = await DatabaseService.getCategoryWiseSpending(year, month);
      const totalSpending = categorySpending.reduce((sum, item) => sum + item.amount, 0);
      
      const chartData = categorySpending.map(item => ({
        x: item.category.length > 10 ? item.category.substring(0, 8) + '..' : item.category,
        y: item.amount,
        label: `₹${item.amount.toLocaleString('en-IN')}`,
        percentage: totalSpending > 0 ? Math.round((item.amount / totalSpending) * 100) : 0
      }));
      setCategoryData(chartData);
      
      // Generate monthly data for bar chart (last 6 months)
      const monthlyChartData = [];
      for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const m = date.getMonth() + 1;
        const y = date.getFullYear();
        const monthlyExpense = await DatabaseService.getMonthlyExpenses(y, m);
        
        monthlyChartData.push({
          x: date.toLocaleString('default', { month: 'short' }),
          y: monthlyExpense
        });
      }
      setMonthlyData(monthlyChartData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };
  
  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    dispatch(fetchTransactions());
    dispatch(fetchBanks());
    setRefreshing(false);
  };
  
  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };
  
  const getBalanceColor = (balance: number) => {
    if (balance > 100000) return '#4CAF50';
    if (balance > 50000) return '#8BC34A';
    if (balance > 10000) return '#FFC107';
    return '#F44336';
  };
  
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        
        <View style={styles.header}>
          <View style={styles.balanceContainer}>
            <Text style={styles.balanceLabel}>Total Balance</Text>
            <Title style={[styles.balanceAmount, { color: getBalanceColor(totalBalance) }]}>
              {formatCurrency(totalBalance)}
            </Title>
            <Text style={styles.balanceSubtitle}>
              Updated just now
            </Text>
          </View>
          <Button 
            mode="contained" 
            onPress={() => navigation.navigate('Add' as never)}
            style={styles.addButton}
            icon="plus"
          >
            Add
          </Button>
        </View>
        
        
        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <Card.Content style={styles.statContent}>
              <Icon name="arrow-down" size={24} color="#F44336" />
              <View style={styles.statText}>
                <Text style={styles.statLabel}>Monthly Expenses</Text>
                <Title style={styles.statValue}>
                  {formatCurrency(monthlyExpenses)}
                </Title>
              </View>
            </Card.Content>
          </Card>
          
          <Card style={styles.statCard}>
            <Card.Content style={styles.statContent}>
              <Icon name="arrow-up" size={24} color="#4CAF50" />
              <View style={styles.statText}>
                <Text style={styles.statLabel}>Monthly Income</Text>
                <Title style={styles.statValue}>
                  {formatCurrency(monthlyIncome)}
                </Title>
              </View>
            </Card.Content>
          </Card>
        </View>
        
        
        {monthlyData.length > 0 && (
          <Card style={styles.chartCard}>
            <Card.Content>
              <Title style={styles.chartTitle}>Monthly Spending Trend</Title>
              <View style={styles.chartContainer}>
                <VictoryChart
                  theme={VictoryTheme.material}
                  width={width - 64}
                  height={200}
                  domainPadding={20}
                >
                  <VictoryBar
                    data={monthlyData}
                    style={{
                      data: {
                        fill: "#6200ee",
                        width: 20
                      }
                    }}
                  />
                </VictoryChart>
              </View>
            </Card.Content>
          </Card>
        )}
        
        
        {categoryData.length > 0 && (
          <Card style={styles.chartCard}>
            <Card.Content>
              <Title style={styles.chartTitle}>Spending by Category</Title>
              <View style={styles.chartContainer}>
                <VictoryPie
                  data={categoryData}
                  width={300}
                  height={220}
                  colorScale={[
                    "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", 
                    "#FFEAA7", "#DDA0DD", "#98D8C8", "#F7DC6F",
                    "#FF8A65", "#81C784"
                  ]}
                  innerRadius={60}
                  padAngle={2}
                  labels={({ datum }) => `${datum.percentage}%`}
                  style={{
                    labels: { 
                      fill: 'white', 
                      fontSize: 12,
                      fontWeight: 'bold'
                    }
                  }}
                />
              </View>
              <View style={styles.legendContainer}>
                {categoryData.slice(0, 4).map((item, index) => (
                  <View key={index} style={styles.legendItem}>
                    <View style={[styles.legendColor, { backgroundColor: item.fill }]} />
                    <Text style={styles.legendText}>{item.x}</Text>
                    <Text style={styles.legendAmount}>{formatCurrency(item.y)}</Text>
                  </View>
                ))}
              </View>
            </Card.Content>
          </Card>
        )}
        

        <Card style={styles.transactionsCard}>
          <Card.Content>
            <View style={styles.transactionsHeader}>
              <Title style={styles.sectionTitle}>Recent Transactions</Title>
              <Button 
                mode="text" 
                onPress={() => navigation.navigate('Transactions' as never)}
                labelStyle={styles.viewAllButton}
              >
                View All
              </Button>
            </View>
            
            {lastTransactions.length > 0 ? (
              lastTransactions.map((transaction) => (
                <View key={transaction.id} style={styles.transactionItem}>
                  <View style={styles.transactionIcon}>
                    <Icon 
                      name={transaction.type === 'debit' ? 'arrow-down' : 'arrow-up'} 
                      size={20} 
                      color={transaction.type === 'debit' ? '#F44336' : '#4CAF50'} 
                    />
                  </View>
                  <View style={styles.transactionDetails}>
                    <Text style={styles.transactionDesc}>
                      {transaction.description || 'No description'}
                    </Text>
                    <Text style={styles.transactionCategory}>
                      {transaction.category} • {new Date(transaction.date).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text style={[
                    styles.transactionAmount,
                    { color: transaction.type === 'debit' ? '#F44336' : '#4CAF50' }
                  ]}>
                    {transaction.type === 'debit' ? '-' : '+'}{formatCurrency(transaction.amount)}
                  </Text>
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Icon name="receipt" size={60} color="#e0e0e0" />
                <Text style={styles.emptyStateText}>No transactions yet</Text>
                <Button 
                  mode="contained" 
                  onPress={() => navigation.navigate('Add' as never)}
                  style={styles.emptyStateButton}
                >
                  Add Your First Transaction
                </Button>
              </View>
            )}
          </Card.Content>
        </Card>
        
        
        {banks.length > 0 && (
          <Card style={styles.banksCard}>
            <Card.Content>
              <Title style={styles.sectionTitle}>Bank Balances</Title>
              {banks.map((bank) => (
                <View key={bank.id} style={styles.bankItem}>
                  <Text style={styles.bankName}>{bank.name}</Text>
                  <Text style={[
                    styles.bankBalance,
                    { color: getBalanceColor(bank.balance) }
                  ]}>
                    {formatCurrency(bank.balance)}
                  </Text>
                </View>
              ))}
            </Card.Content>
          </Card>
        )}
      </ScrollView>
      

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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2
  },
  balanceContainer: {
    flex: 1
  },
  balanceLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 4
  },
  balanceSubtitle: {
    fontSize: 12,
    color: '#999'
  },
  addButton: {
    backgroundColor: '#6200ee',
    borderRadius: 8
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 12
  },
  statCard: {
    flex: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2
  },
  statContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  statText: {
    flex: 1
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333'
  },
  chartCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#333'
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  legendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 16,
    gap: 8
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flexBasis: '48%',
    marginBottom: 8
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 6
  },
  legendText: {
    fontSize: 12,
    color: '#666',
    flex: 1
  },
  legendAmount: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333'
  },
  transactionsCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333'
  },
  transactionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  viewAllButton: {
    color: '#6200ee',
    fontSize: 14
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  transactionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12
  },
  transactionDetails: {
    flex: 1
  },
  transactionDesc: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2
  },
  transactionCategory: {
    fontSize: 12,
    color: '#666'
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold'
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
    marginBottom: 20
  },
  emptyStateButton: {
    backgroundColor: '#6200ee',
    borderRadius: 8
  },
  banksCard: {
    marginHorizontal: 16,
    marginBottom: 80,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2
  },
  bankItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  bankName: {
    fontSize: 14,
    color: '#333'
  },
  bankBalance: {
    fontSize: 16,
    fontWeight: 'bold'
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#6200ee'
  }
});