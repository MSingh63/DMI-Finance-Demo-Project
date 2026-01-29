export interface Transaction {
    id: string;
    amount: number;
    type: 'debit' | 'credit' | 'unknown';
    date: string;
    bankName?: string;
    description?: string;
    category: string;
    source: 'manual' | 'sms';
    originalSMS?: string;
    isProcessed: boolean;
    notes?: string;
  }
  
  export interface Bank {
    id: string;
    name: string;
    balance: number;
    lastUpdated: string;
  }
  
  export interface Category {
    id: string;
    name: string;
    color: string;
    icon: string;
    budget: number;
  }
  
  export interface SMSMessage {
    id: string;
    address: string;
    body: string;
    timestamp: number;
  }
  
  export interface DashboardStats {
    totalBalance: number;
    monthlyExpenses: number;
    monthlyIncome: number;
    lastTransactions: Transaction[];
    categorySpending: Array<{
      category: string;
      amount: number;
      percentage: number;
    }>;
  }
  
  export type RootStackParamList = {
    Onboarding: undefined;
    App: undefined;
    Dashboard: undefined;
    AddExpense: undefined;
    TransactionHistory: undefined;
    Settings: undefined;
  };