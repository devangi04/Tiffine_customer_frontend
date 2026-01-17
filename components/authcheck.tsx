// app/components/AuthChecker.tsx
import React, { useEffect, useState, useRef } from 'react';
import { useRouter, usePathname } from 'expo-router';
import { useSelector } from 'react-redux';
import { RootState } from '../app/store/store';
import SplashScreen from './splashscreen';
import WelcomeScreen from '../app/welcome';

export default function AuthChecker({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hasNavigatedRef = useRef(false);
  const [showSplash, setShowSplash] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);

  const currentCustomer = useSelector((state: RootState) => state.customer.currentCustomer);
  const hasCompletedWelcome = useSelector((state: RootState) => state.app?.hasCompletedWelcome || false);

  const isAuthenticated = currentCustomer !== null;

  // 🔹 Show splash screen for 2 seconds on every app start
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  // 🔹 After splash, check if we need to show welcome screen
  useEffect(() => {
    if (showSplash) return;

    if (!hasCompletedWelcome) {
      setShowWelcome(true);
      return;
    }
  }, [showSplash, hasCompletedWelcome]);

  // 🔹 Handle welcome completion
  const handleWelcomeComplete = () => {
    setShowWelcome(false);
  };

  // 🔹 Handle navigation logic after splash/welcome
  useEffect(() => {
    if (showSplash || showWelcome) return;
    if (hasNavigatedRef.current) return;

    console.log('AuthChecker checking:', {
      isAuthenticated,
      hasCompletedWelcome,
      pathname
    });

    // ✅ Authenticated flow
    if (isAuthenticated) {
      if (pathname === '/login' || pathname === '/welcome' || pathname === '/') {
        hasNavigatedRef.current = true;
        router.replace('/dashboard');
        return;
      }
    }

    // 🚪 Unauthenticated flow
    if (!isAuthenticated) {
      // Protect main app routes
      const protectedRoutes = ['/dashboard', '/response', '/billing', '/history', '/profile'];
      if (protectedRoutes.some(route => pathname.startsWith(route))) {
        hasNavigatedRef.current = true;
        router.replace('/login');
        return;
      }

      // If already on login, stay there
      if (pathname !== '/login') {
        hasNavigatedRef.current = true;
        router.replace('/login');
      }
    }

  }, [isAuthenticated, hasCompletedWelcome, pathname, showSplash, showWelcome]);

  // Reset navigation flag
  useEffect(() => {
    hasNavigatedRef.current = false;
  });

  if (showSplash) {
    return <SplashScreen />;
  }

  if (showWelcome) {
    return <WelcomeScreen onComplete={handleWelcomeComplete} />;
  }

  return <>{children}</>;
}