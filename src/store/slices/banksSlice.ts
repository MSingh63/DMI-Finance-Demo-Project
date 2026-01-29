import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { Bank } from '../../types';
import DatabaseService from '../../services/database.service';

interface BanksState {
  items: Bank[];
  loading: boolean;
  error: string | null;
  totalBalance: number;
}

const initialState: BanksState = {
  items: [],
  loading: false,
  error: null,
  totalBalance: 0
};

export const fetchBanks = createAsyncThunk(
  'banks/fetch',
  async () => {
    const banks = await DatabaseService.getAllBanks();
    const total = await DatabaseService.getTotalBalance();
    return { banks, total };
  }
);

export const updateBank = createAsyncThunk(
  'banks/update',
  async ({ name, balance }: { name: string; balance: number }) => {
    return { name, balance };
  }
);

const banksSlice = createSlice({
  name: 'banks',
  initialState,
  reducers: {
    updateBankBalance: (state, action) => {
      const { bankName, amount, type } = action.payload;
      const bankIndex = state.items.findIndex(bank => bank.name === bankName);
      
      if (bankIndex !== -1) {
        const bank = state.items[bankIndex];
        bank.balance = type === 'credit' 
          ? bank.balance + amount 
          : bank.balance - amount;
        bank.lastUpdated = new Date().toISOString();
        state.totalBalance = state.items.reduce((sum, b) => sum + b.balance, 0);
      }
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBanks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBanks.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.banks;
        state.totalBalance = action.payload.total;
      })
      .addCase(fetchBanks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch banks';
      });
  }
});

export const { updateBankBalance } = banksSlice.actions;
export default banksSlice.reducer;