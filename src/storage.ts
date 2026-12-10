import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StorageAdapter } from './config';

export const appStorage: StorageAdapter = {
  getItem: key => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  removeItem: key => AsyncStorage.removeItem(key),
};
