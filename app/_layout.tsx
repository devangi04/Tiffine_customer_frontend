// app/_layout.tsx
import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from './store/store';
import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { useFonts } from "expo-font";
import * as SplashScreen from 'expo-splash-screen';
import { useSelector } from 'react-redux';
import { RootState } from './store/store';

// Custom UI Components
import Header from '../components/header';
import BottomNavBar from '../components/navbar';
import DashboardHeader from '../components/dahsboardheader';

import {
  NunitoSans_200ExtraLight,
  NunitoSans_300Light,
  NunitoSans_400Regular,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
  NunitoSans_800ExtraBold,
  NunitoSans_900Black,
} from '@expo-google-fonts/nunito-sans';

// Keep splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

function LayoutContent() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const currentCustomer = useSelector((state: RootState) => state.customer.currentCustomer);
  
  const [isAppReady, setIsAppReady] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // Check auth state on mount
  useEffect(() => {
    const checkAuth = async () => {
      // Wait a moment for redux-persist to rehydrate
      await new Promise(resolve => setTimeout(resolve, 100));
      
      setIsCheckingAuth(false);
      
      // If user is logged in and on auth screens, redirect to dashboard
      if (currentCustomer) {
        if (pathname === '/login' || pathname === '/welcome' || pathname === '/') {
          router.replace('/dashboard');
        }
      } else {
        // If user is not logged in and on protected screens, redirect to login
        const protectedRoutes = ['/dashboard', '/response', '/billing', '/history'];
        if (protectedRoutes.some(route => pathname.startsWith(route))) {
          router.replace('/login');
        }
      }
    };

    checkAuth();
  }, [currentCustomer, pathname]);

  // ✅ Route config with header + navbar visibility
  const routeConfig: Record<
    string,
    { 
      title: string; 
      subtitle?: string; 
      showHeader?: boolean; 
      showNavbar?: boolean; 
      headerType?: 'default' | 'dashboard' | 'none'; 
      requiresAuth?: boolean;
    }
  > = {
    // Auth screens - no header/navbar
    '/welcome': { 
      title: '', 
      showHeader: false, 
      showNavbar: false, 
      headerType: 'none',
      requiresAuth: false 
    },
    '/login': { 
      title: '', 
      showHeader: false, 
      showNavbar: false, 
      headerType: 'none',
      requiresAuth: false 
    },
    
    // Main app screens with header and navbar - require auth
    '/dashboard': { 
      title: 'Dashboard', 
      subtitle: 'Overview', 
      showHeader: true, 
      showNavbar: true, 
      headerType: 'dashboard',
      requiresAuth: true 
    },
    '/response': { 
      title: 'Responses', 
      subtitle: 'Latest updates', 
      showHeader: true, 
      showNavbar: true, 
      headerType: 'default',
      requiresAuth: true 
    },
    '/billing': { 
      title: 'Billing', 
      subtitle: 'Payment information', 
      showHeader: true, 
      showNavbar: true, 
      headerType: 'default',
      requiresAuth: true 
    },
    '/history': { 
      title: 'History', 
      subtitle: 'Past activities', 
      showHeader: true, 
      showNavbar: true, 
      headerType: 'default',
      requiresAuth: true 
    },
    '/(tabs)': { 
      title: '', 
      showHeader: false, 
      showNavbar: true, 
      headerType: 'none',
      requiresAuth: true 
    },
  };

  // Find current route config
  const current = Object.keys(routeConfig).find((route) =>
    pathname.startsWith(route)
  );
  
  const headerData = current
    ? routeConfig[current]
    : { 
        title: '', 
        subtitle: '', 
        showHeader: false, 
        showNavbar: false, 
        headerType: 'none' as const,
        requiresAuth: true 
      };

  // Don't render UI while checking auth for protected routes
  if (isCheckingAuth && headerData.requiresAuth && !currentCustomer) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#e71515ff" />
      </View>
    );
  }

  const renderHeader = () => {
    if (!headerData.showHeader) return null;

    switch (headerData.headerType) {
      case 'dashboard':
        return <DashboardHeader />;
      case 'default':
        return <Header title={headerData.title} subtitle={headerData.subtitle} />;
      case 'none':
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {/* ✅ Sticky Header */}
      <View style={styles.stickyHeader}>
        {renderHeader()}
      </View>
      
      {/* ✅ Main Content Area */}
      <View style={styles.content}>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade_from_bottom',
            gestureEnabled: true,
            presentation: 'card',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="welcome" />
          <Stack.Screen name="login" />
          <Stack.Screen name="response" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="billing" />
          <Stack.Screen name="dashboard" />
          <Stack.Screen name="history" />
          <Stack.Screen name="modal" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="+not-found" />
        </Stack>
      </View>

      {/* ✅ Bottom Navbar */}
      {headerData.showNavbar && <BottomNavBar />}

      <StatusBar style="light" />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    'NunitoSans-ExtraLight': NunitoSans_200ExtraLight,
    'NunitoSans-Light': NunitoSans_300Light,
    'NunitoSans-Regular': NunitoSans_400Regular,
    'NunitoSans-SemiBold': NunitoSans_600SemiBold,
    'NunitoSans-Bold': NunitoSans_700Bold,
    'NunitoSans-ExtraBold': NunitoSans_800ExtraBold,
    'NunitoSans-Black': NunitoSans_900Black,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <Provider store={store}>
      <PersistGate 
        loading={
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#e71515ff" />
          </View>
        } 
        persistor={persistor}
      >
        <SafeAreaProvider>
          <LayoutContent />
        </SafeAreaProvider>
      </PersistGate>
    </Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  stickyHeader: {
    zIndex: 1000,
    elevation: 1000,
  },
  content: {
    flex: 1,
  },
});