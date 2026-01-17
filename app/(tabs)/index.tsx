// app/index.tsx
import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useSelector } from 'react-redux';
import { RootState } from '../store/store';

export default function IndexRedirect() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  
  const hasCompletedWelcome = useSelector((state: RootState) => state.app.hasCompletedWelcome);
  const currentCustomer = useSelector((state: RootState) => state.customer.currentCustomer);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    
    // Quick redirect logic
    if (currentCustomer) {
      router.replace('/dashboard');
    } else if (hasCompletedWelcome) {
      router.replace('/login');
    } else {
      router.replace('/welcome');
    }
  }, [mounted, currentCustomer, hasCompletedWelcome, router]);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color="#e71515ff" />
    </View>
  );
}