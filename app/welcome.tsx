// app/welcome.tsx
import React, { useEffect, useRef, useState } from 'react';
import { 
  View, 
  StyleSheet, 
  TouchableOpacity, 
  Dimensions, 
  Image 
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '../components/ui/ztext';
import { useDispatch } from 'react-redux';
import { setHasCompletedWelcome } from './store/slices/appslice';
import Animated, { 
  useSharedValue,
  withTiming,
  withSpring,
  useAnimatedStyle,
  withDelay
} from 'react-native-reanimated';

interface WelcomeScreenProps {
  onComplete: () => void;
}

const { width, height } = Dimensions.get('window');

export default function CustomerWelcomeFlow({ onComplete }: WelcomeScreenProps) {
  const dispatch = useDispatch();
  
  // Animation values
  const fadeAnim = useSharedValue(0);
  const scaleAnim = useSharedValue(0.5);
  const slideUpAnim = useSharedValue(100);
  
  const [loadingProgress, setLoadingProgress] = useState(0);

  useEffect(() => {
    console.log('🎬 Welcome screen mounted');
    
    // Welcome screen entrance animation
    fadeAnim.value = withTiming(1, { duration: 800 });
    scaleAnim.value = withSpring(1, { tension: 40, friction: 8 });
    slideUpAnim.value = withDelay(300, withSpring(0, { tension: 50, friction: 9 }));

    // Loading progress animation
    const progressTimer = setInterval(() => {
      setLoadingProgress(prev => {
        const newProgress = prev + 0.035;
        
        if (newProgress >= 1) {
          clearInterval(progressTimer);
          
          console.log('✅ Loading complete, navigating...');
          // Auto-navigate after loading completes
          setTimeout(() => {
            handleWelcomeComplete();
          }, 500);
          
          return 1;
        }
        return newProgress;
      });
    }, 150);

    return () => {
      console.log('👋 Welcome screen unmounted');
      clearInterval(progressTimer);
    };
  }, []);

  const handleWelcomeComplete = () => {
    console.log('🎯 Welcome completion triggered');
    dispatch(setHasCompletedWelcome(true));
    
    // ✅ Ensure onComplete exists before calling it
    if (onComplete && typeof onComplete === 'function') {
      onComplete();
    } else {
      console.error('❌ onComplete is not a function:', onComplete);
    }
  };

  const handleSkip = () => {
    console.log('⏭️ Skip button pressed');
    handleWelcomeComplete();
  };

  const animatedStyles = {
    content: useAnimatedStyle(() => ({
      opacity: fadeAnim.value,
      transform: [{ scale: scaleAnim.value }]
    })),
    textContainer: useAnimatedStyle(() => ({
      transform: [{ translateY: slideUpAnim.value }]
    }))
  };

  const LoadingBar = () => (
    <View style={styles.loadingContainer}>
      <View style={styles.loadingBar}>
        <View style={[styles.loadingProgress, { width: `${loadingProgress * 100}%` }]} />
      </View>
    </View>
  );

  return (
    <LinearGradient
      colors={['#ec2020ff', '#e71515ff', '#f47272ff']}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <Animated.View style={[styles.content, animatedStyles.content]}>
        <View style={styles.logoCircle}>
          <Image 
            source={require('@/assets/images/splashnew.png')} 
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>

        <Animated.View style={[styles.textContent, animatedStyles.textContainer]}>
          <View style={styles.imagecontainer}>
            <Image 
              source={require('@/assets/images/White_Logo_Transnew.png')}
              style={styles.imagetext}
              resizeMode="contain"
            />
          </View>
          
          <View style={styles.customerBadgeContainer}>
            <Text style={styles.customerBadge}>CUSTOMER</Text>
          </View>
          
          <Text style={styles.tagline}>Eat Well. Every Day</Text>
          
          <TouchableOpacity 
            style={styles.skipButton}
            onPress={handleSkip}
          >
            <Text style={styles.skipButtonText}>Skip Intro</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>

      <View style={styles.footer}>
        <LoadingBar />
        <Text style={styles.loadingText}>
          {loadingProgress < 1 ? 'Getting everything ready...' : 'Ready to start!'}
        </Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  logoCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.3,
    shadowRadius: 25,
    elevation: 20,
  },
  logoImage: {
    width: 120,
    height: 120,
  },
  textContent: {
    alignItems: 'center',
  },
  imagecontainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  imagetext: {
    height: 120,
    width: 120,
  },
  customerBadgeContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 30,
    alignSelf: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    marginBottom: 16,
  },
  customerBadge: {
    fontSize: 16,
    color: '#fff',
    letterSpacing: 4,
    fontWeight: '800',
  },
  tagline: {
    fontSize: 14,
    color: '#fff',
    letterSpacing: 2,
    fontWeight: '500',
    opacity: 0.95,
    textAlign: 'center',
    marginBottom: 30,
  },
  skipButton: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  skipButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    position: 'absolute',
    bottom: 80,
    left: 40,
    right: 40,
    alignItems: 'center',
  },
  loadingContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 16,
  },
  loadingBar: {
    width: '100%',
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  loadingProgress: {
    height: '100%',
    backgroundColor: '#fff',
    borderRadius: 3,
  },
  loadingText: {
    fontSize: 13,
    color: '#fff',
    opacity: 0.9,
    letterSpacing: 1,
    fontWeight: '600',
  },
});