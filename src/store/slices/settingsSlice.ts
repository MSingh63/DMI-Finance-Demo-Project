import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface SettingsState {
  isOnboardingComplete: boolean;
  isSMSEnabled: boolean;
  currency: string;
  theme: 'light' | 'dark';
  passcodeEnabled: boolean;
  biometricEnabled: boolean;
  notificationsEnabled: boolean;
}

const initialState: SettingsState = {
  isOnboardingComplete: false,
  isSMSEnabled: true,
  currency: '₹',
  theme: 'light',
  passcodeEnabled: false,
  biometricEnabled: false,
  notificationsEnabled: true
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setOnboardingComplete: (state, action: PayloadAction<boolean>) => {
      state.isOnboardingComplete = action.payload;
    },
    setSMSEnabled: (state, action: PayloadAction<boolean>) => {
      state.isSMSEnabled = action.payload;
    },
    setCurrency: (state, action: PayloadAction<string>) => {
      state.currency = action.payload;
    },
    setTheme: (state, action: PayloadAction<'light' | 'dark'>) => {
      state.theme = action.payload;
    },
    setPasscodeEnabled: (state, action: PayloadAction<boolean>) => {
      state.passcodeEnabled = action.payload;
    },
    setBiometricEnabled: (state, action: PayloadAction<boolean>) => {
      state.biometricEnabled = action.payload;
    },
    setNotificationsEnabled: (state, action: PayloadAction<boolean>) => {
      state.notificationsEnabled = action.payload;
    },
    resetSettings: () => initialState
  }
});

export const {
  setOnboardingComplete,
  setSMSEnabled,
  setCurrency,
  setTheme,
  setPasscodeEnabled,
  setBiometricEnabled,
  setNotificationsEnabled,
  resetSettings
} = settingsSlice.actions;

export default settingsSlice.reducer;