// app/(tabs)/index.tsx OR app/index.tsx
import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';

export default function IndexRedirect() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Mark as mounted once the component is rendered
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return; // Wait until mounted
    router.replace('/welcome'); // Redirect to your welcome page
  }, [mounted, router]);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" />
    </View>
  );
}
