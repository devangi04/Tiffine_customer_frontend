// app/_layout.tsx
import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from './store/store';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useFonts } from "expo-font";
import * as SplashScreen from 'expo-splash-screen';
import { useSelector } from 'react-redux';
import { RootState } from './store/store';

// Notification imports
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Custom UI Components
import Header from '../components/header';
import BottomNavBar from '../components/navbar';
import DashboardHeader from '../components/dahsboardheader';
import { ProfileHeader } from '../components/profileheader';
import AuthChecker from '../components/authcheck';

// Font imports
import {
  NunitoSans_200ExtraLight,
  NunitoSans_300Light,
  NunitoSans_400Regular,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
  NunitoSans_800ExtraBold,
  NunitoSans_900Black,
} from '@expo-google-fonts/nunito-sans';

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Keep splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

function LayoutContent() {
  const pathname = usePathname();
  const currentCustomer = useSelector((state: RootState) => state.customer.currentCustomer);

  // ✅ Route config
  const routeConfig: Record<
    string,
    { 
      title: string; 
      subtitle?: string; 
      showHeader?: boolean; 
      showNavbar?: boolean; 
      headerType?: 'default' | 'dashboard' | 'profile' | 'none'; 
    }
  > = {
    // Auth screens - no header/navbar
    '/welcome': { 
      title: '', 
      showHeader: false, 
      showNavbar: false, 
      headerType: 'none'
    },
    '/login': { 
      title: '', 
      showHeader: false, 
      showNavbar: false, 
      headerType: 'none'
    },
    
    // Main app screens with header and navbar
    '/dashboard': { 
      title: 'Dashboard', 
      subtitle: 'Overview', 
      showHeader: true, 
      showNavbar: true, 
      headerType: 'dashboard'
    },
    '/response': { 
      title: 'Responses', 
      subtitle: 'Latest updates', 
      showHeader: true, 
      showNavbar: true, 
      headerType: 'default'
    },
    '/billing': { 
      title: 'Billing', 
      subtitle: 'Payment information', 
      showHeader: true, 
      showNavbar: true, 
      headerType: 'default'
    },
    '/history': { 
      title: 'History', 
      subtitle: 'Past activities', 
      showHeader: true, 
      showNavbar: true, 
      headerType: 'default'
    },
    '/profile': { 
      title: 'Profile', 
      showHeader: true,
      showNavbar: false, 
      headerType: 'profile'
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
        headerType: 'none' as const
      };

  const renderHeader = () => {
    if (!headerData.showHeader) return null;

    switch (headerData.headerType) {
      case 'dashboard':
        return <DashboardHeader />;
      case 'profile':
        return <ProfileHeader />;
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
      <View style={[
        styles.stickyHeader,
        { 
          opacity: headerData.showHeader ? 1 : 0,
          height: headerData.showHeader ? (headerData.headerType === 'dashboard' ? 160 : 110) : 0,
        }
      ]}>
        {renderHeader()}
      </View>
      
      {/* ✅ Main Content Area */}
      <View style={styles.content}>
        <Stack
          screenOptions={{
            headerShown: false,
            animationDuration: 300,
            animation: 'none',
            gestureEnabled: true,
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="welcome" />
          <Stack.Screen name="login" />
          <Stack.Screen name="response" />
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
  const [fontsLoaded] = useFonts({
    NunitoSans_200ExtraLight,
    NunitoSans_300Light,
    NunitoSans_400Regular,
    NunitoSans_600SemiBold,
    NunitoSans_700Bold,
    NunitoSans_800ExtraBold,
    NunitoSans_900Black,
  });

  // Hide splash screen when fonts are loaded
  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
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
          {/* ✅ Use AuthChecker similar to provider app */}
          <AuthChecker>
            <LayoutContent />
          </AuthChecker>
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
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    elevation: 1000,
    backgroundColor: 'transparent',
  },
  content: {
    flex: 1,
    marginTop: 0,
  },
});