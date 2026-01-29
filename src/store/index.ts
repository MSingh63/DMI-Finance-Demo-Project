import { configureStore } from '@reduxjs/toolkit';
import transactionsReducer from './slices/transactionsSlice';
import banksReducer from './slices/banksSlice';
import settingsReducer from './slices/settingsSlice';

export const store = configureStore({
  reducer: {
    transactions: transactionsReducer,
    banks: banksReducer,
    settings: settingsReducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false
    })
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;