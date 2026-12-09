import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { FinanceProvider } from './src/context/FinanceContext';
import { HomeScreen } from './src/screens/HomeScreen';

export default function App() {
  return (
    <FinanceProvider>
      <StatusBar style="dark" />
      <HomeScreen />
    </FinanceProvider>
  );
}