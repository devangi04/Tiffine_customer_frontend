import React, { useEffect, useState } from 'react';
import { 
  View, 
  TouchableOpacity, 
  StyleSheet, 
  Dimensions,
  Animated,
  Keyboard,
  Platform
} from 'react-native';
import { Ionicons, MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Text } from '@/components/ui/ztext';

const { width } = Dimensions.get('window');

interface BottomNavBarProps {
  navbarOpacity?: Animated.Value;
}

const BottomNavBar: React.FC<BottomNavBarProps> = ({ navbarOpacity }) => {
  const router = useRouter();
  const pathname = usePathname();
  const [activeNav, setActiveNav] = useState('Home');
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const insets = useSafeAreaInsets();

  // Keyboard listeners
  useEffect(() => {
    const showSubscription = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        setIsKeyboardVisible(true);
      }
    );
    const hideSubscription = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setIsKeyboardVisible(false);
      }
    );

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  // Update activeNav based on current route
  useEffect(() => {
    const routeToNavMap: Record<string, string> = {
      '/dashboard': 'Home',
      '/response': 'Response',
      '/history': 'History',
      '/billing': 'Billing',
    };
    
    const matchedRoute = Object.keys(routeToNavMap).find(route => 
      pathname === route
    );
    
    if (matchedRoute) {
      setActiveNav(routeToNavMap[matchedRoute]);
    }
  }, [pathname]);

  const handleNavPress = (screenName: string) => {
    const targetRoutes: Record<string, string> = {
      'Home': '/dashboard',
      'Response': '/response',
      'History': '/history',
      'Billing': '/billing'
    };

    if (pathname === targetRoutes[screenName]) {
      return;
    }

    setActiveNav(screenName);
    
    switch(screenName) {
      case 'Home':
        router.push('/dashboard');
        break;
      case 'Response':
        router.push('/response');
        break;
      case 'History':
        router.push('/history');
        break;
      case 'Billing':
        router.push('/billing');
        break;
      default:
        router.push('/dashboard');
    }
  };

  if (isKeyboardVisible) {
    return null;
  }

  // Android Nav Button (Simple design)
  const AndroidNavButton = ({ 
    name, 
    IconComponent, 
    iconName,
    label
  }: { 
    name: string; 
    IconComponent: React.ComponentType<any>; 
    iconName: string;
    label: string;
  }) => {
    const isActive = activeNav === name;
    
    return (
      <TouchableOpacity 
        style={styles.androidNavItem}
        onPress={() => handleNavPress(name)}
      >
        <IconComponent 
          name={iconName} 
          size={24} 
          color={isActive ? '#FF3B30' : '#6B7280'} 
        />
        <Text style={[
          styles.androidNavLabel,
          isActive ? styles.androidActiveNavLabel : styles.androidInactiveNavLabel
        ]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  // iOS Nav Button (Glass effect design)
  const IOSNavButton = ({ 
    name, 
    IconComponent, 
    iconName,
    label
  }: { 
    name: string; 
    IconComponent: React.ComponentType<any>; 
    iconName: string;
    label: string;
  }) => {
    const isActive = activeNav === name;
    
    return (
      <TouchableOpacity 
        style={styles.navItem}
        onPress={() => handleNavPress(name)}
      >
        {isActive ? (
          <LinearGradient
            colors={['#fc493fff', '#b50606ff']}
            style={styles.activeIconContainer}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <IconComponent 
              name={iconName} 
              size={20} 
              color="#fff" 
            />
          </LinearGradient>
        ) : (
          <View style={styles.inactiveIconContainer}>
            <IconComponent 
              name={iconName} 
              size={20} 
              color="#6B7280" 
              align="center"
            />
          </View>
        )}
        <Text style={[
          styles.navLabel,
          isActive ? styles.activeNavLabel : styles.inactiveNavLabel
        ]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  // Render Android Navigation
  const renderAndroidNav = () => (
    <Animated.View 
      style={[
        styles.androidNavbar,
        {
          opacity: navbarOpacity || 1,
          paddingBottom: insets.bottom,
          height: 70 + insets.bottom,
        },
      ]}
    >
      <View style={styles.androidNavContainer}>
        <View style={styles.androidNavContent}>
          <AndroidNavButton 
            name="Home" 
            IconComponent={Ionicons} 
            iconName="home-outline" 
            label="Home"
          />
          
          <AndroidNavButton 
            name="Response" 
            IconComponent={MaterialIcons} 
            iconName="swap-horiz" 
            label="Response"
          />
          
          <AndroidNavButton 
            name="History" 
            IconComponent={MaterialCommunityIcons} 
            iconName="history" 
            label="History"
          />
          
          <AndroidNavButton 
            name="Billing" 
            IconComponent={Ionicons} 
            iconName="grid-outline" 
            label="Billing"
          />
        </View>
      </View>
    </Animated.View>
  );

  // Render iOS Navigation
  const renderIOSNav = () => (
    <Animated.View 
      style={[
        styles.navbar,
        {
          opacity: navbarOpacity || 1,
          transform: navbarOpacity ? [
            {
              translateY: navbarOpacity.interpolate({
                inputRange: [0, 1],
                outputRange: [100, 0],
              }),
            },
          ] : [],
          paddingBottom: insets.bottom + 8,
          height: 76 + insets.bottom,
        },
      ]}
    >
      {/* Glass Effect Capsule Container */}
      <BlurView 
        intensity={80} 
        tint="light"
        style={styles.glassContainer}
      >
        <View style={styles.capsuleOverlay}>
          <View style={styles.navContainer}>
            <IOSNavButton 
              name="Home" 
              IconComponent={Ionicons} 
              iconName="home-outline" 
              label="Home"
            />
            
            <IOSNavButton 
              name="Response" 
              IconComponent={MaterialIcons} 
              iconName="swap-horiz" 
              label="Response"
            />
            
            <IOSNavButton 
              name="History" 
              IconComponent={MaterialCommunityIcons} 
              iconName="history" 
              label="History"
            />
            
            <IOSNavButton 
              name="Billing" 
              IconComponent={Ionicons} 
              iconName="grid-outline" 
              label="Billing"
            />
          </View>
        </View>
      </BlurView>
    </Animated.View>
  );

  // Return platform-specific navigation
  return Platform.OS === 'ios' ? renderIOSNav() : renderAndroidNav();
};

const styles = StyleSheet.create({
  // iOS Styles (your existing styles)
  navbar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: 'transparent',
  },
  glassContainer: {
    borderRadius: 50,
    overflow: 'hidden',
    width: '100%',
    maxWidth: 320,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  capsuleOverlay: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: 50,
  },
  navContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 20,
    minWidth: 60,
  },
  activeIconContainer: {
    width: 54,
    height: 34,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
    marginBottom: 2,
  },
  inactiveIconContainer: {
    width: 54,
    height: 34,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  navLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 3,
  },
  activeNavLabel: {
    color: '#FF3B30',
  },
  inactiveNavLabel: {
    color: '#6B7280',
  },

  // Android Styles (simple design)
  androidNavbar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  androidNavContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  androidNavContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  androidNavItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    flex: 1,
  },
  androidNavLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
  androidActiveNavLabel: {
    color: '#FF3B30',
  },
  androidInactiveNavLabel: {
    color: '#6B7280',
  },
});

export default BottomNavBar;