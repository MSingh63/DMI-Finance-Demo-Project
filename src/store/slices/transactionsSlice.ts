import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Transaction } from '../../types';
import DatabaseService from '../../services/database.service';

interface TransactionsState {
  items: Transaction[];
  loading: boolean;
  error: string | null;
  filters: {
    month: number;
    year: number;
    category?: string;
    bank?: string;
    type?: string;
  };
}

const initialState: TransactionsState = {
  items: [],
  loading: false,
  error: null,
  filters: {
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  }
};

export const fetchTransactions = createAsyncThunk(
  'transactions/fetch',
  async (filters?: any) => {
    const data = await DatabaseService.getTransactions(filters);
    return data;
  }
);

export const addTransaction = createAsyncThunk(
  'transactions/add',
  async (transaction: Transaction) => {
    await DatabaseService.addTransaction(transaction);
    return transaction;
  }
);

export const deleteTransaction = createAsyncThunk(
  'transactions/delete',
  async (id: string) => {
    await DatabaseService.deleteTransaction(id);
    return id;
  }
);

export const updateTransaction = createAsyncThunk(
  'transactions/update',
  async ({ id, updates }: { id: string; updates: Partial<Transaction> }) => {
    await DatabaseService.updateTransaction(id, updates);
    return { id, updates };
  }
);

export const syncSMSTransactions = createAsyncThunk(
  'transactions/syncSMS',
  async () => {
    return await DatabaseService.getTransactions();
  }
);

const transactionsSlice = createSlice({
  name: 'transactions',
  initialState,
  reducers: {
    setFilters: (state, action: PayloadAction<Partial<TransactionsState['filters']>>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = initialState.filters;
    },
    addTransactionDirect: (state, action: PayloadAction<Transaction>) => {
      state.items.unshift(action.payload);
    },
    removeTransactionDirect: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter(item => item.id !== action.payload);
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch transactions
      .addCase(fetchTransactions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTransactions.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchTransactions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch transactions';
      })
      
      // Add transaction
      .addCase(addTransaction.pending, (state) => {
        state.error = null;
      })
      .addCase(addTransaction.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(addTransaction.rejected, (state, action) => {
        state.error = action.error.message || 'Failed to add transaction';
      })
      
      // Delete transaction
      .addCase(deleteTransaction.fulfilled, (state, action) => {
        state.items = state.items.filter(item => item.id !== action.payload);
      })
      
      // Update transaction
      .addCase(updateTransaction.fulfilled, (state, action) => {
        const index = state.items.findIndex(item => item.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = { ...state.items[index], ...action.payload.updates };
        }
      })
      
      // Sync SMS transactions
      .addCase(syncSMSTransactions.fulfilled, (state, action) => {
        state.items = action.payload;
      });
  }
});

export const { 
  setFilters, 
  clearFilters, 
  addTransactionDirect, 
  removeTransactionDirect 
} = transactionsSlice.actions;

export default transactionsSlice.reducer;