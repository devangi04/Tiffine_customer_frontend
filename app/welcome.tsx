import React from 'react';
import { View, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, G ,Ellipse} from 'react-native-svg';
import { Text } from '@/components/ui/ztext';

const { width, height } = Dimensions.get('window');

// Tiffin delivery icon component
const TiffinDeliveryIcon = () => (
  <View style={styles.iconContainer}>
    <View style={styles.iconCircle}>
      <Svg width="100" height="100" viewBox="0 0 100 100" fill="none">
        {/* Shadow base */}
        <Ellipse cx="50" cy="85" rx="25" ry="4" fill="rgba(0,0,0,0.15)" />

        {/* Tiffin tiers */}
        {/* Bottom tier */}
        <Path
          d="M25 65H75C77 65 78 67 78 69V73C78 75 77 77 75 77H25C23 77 22 75 22 73V69C22 67 23 65 25 65Z"
          fill="#e71515ff"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Middle tier */}
        <Path
          d="M27 54H73C75 54 76 56 76 58V62C76 64 75 66 73 66H27C25 66 24 64 24 62V58C24 56 25 54 27 54Z"
          fill="#e71515ff"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Top tier */}
        <Path
          d="M29 43H71C73 43 74 45 74 47V51C74 53 73 55 71 55H29C27 55 26 53 26 51V47C26 45 27 43 29 43Z"
          fill="#e71515ff"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Lid */}
        <Path
          d="M30 36H70C72 36 73 38 73 40V43H27V40C27 38 28 36 30 36Z"
          fill="#e71515ff"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Handle */}
        <Path
          d="M42 28C42 25 45 22 50 22C55 22 58 25 58 28V36H42V28Z"
          fill="none"
          stroke="#fff"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Steam lines */}
        <Path
          d="M36 25 C36 18, 34 15, 33 12"
          stroke="#fff"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.8"
        />
        <Path
          d="M50 23 C50 16, 50 13, 50 10"
          stroke="#fff"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.8"
        />
        <Path
          d="M64 25 C64 18, 66 15, 67 12"
          stroke="#fff"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.8"
        />

        {/* Side hooks / locks */}
        <Path
          d="M22 50L18 50L18 70L22 70"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <Path
          d="M78 50L82 50L82 70L78 70"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Decorative leaves */}
        <Path
          d="M17 42 C17 42, 15 40, 13 40 C13 40, 15 38, 17 38"
          fill="#e71515ff"
        />
        <Path
          d="M83 42 C83 42, 85 40, 87 40 C87 40, 85 38, 83 38"
          fill="#e71515ff"
        />
      </Svg>
    </View>
  </View>
);


// Decorative circles
const DecorativeCircles = () => (
  <>
    <View style={[styles.circle, { top: 80, left: 40, width: 60, height: 60, opacity: 0.3 }]} />
    <View style={[styles.circle, { top: 200, right: 50, width: 40, height: 40, opacity: 0.25 }]} />
    <View style={[styles.circle, { bottom: 180, left: 30, width: 50, height: 50, opacity: 0.2 }]} />
    <View style={[styles.circle, { bottom: 300, right: 40, width: 35, height: 35, opacity: 0.25 }]} />
  </>
);

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <LinearGradient
      colors={['#e71515ff', '#ed2314ff']}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <DecorativeCircles />
      
      <View style={styles.content}>
        <TiffinDeliveryIcon />
        
        <Text style={styles.brandName}>Tiffine</Text>
        <Text style={styles.tagline}>TIFFIN CUSTOMER SERVICE</Text>
      </View>

      <TouchableOpacity 
        style={styles.button} 
        onPress={() => router.push('/login')}
        activeOpacity={0.8}
      >
        <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <Path
            d="M19 12L5 12M19 12L15 8M19 12L15 16"
            stroke="#e71515ff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </TouchableOpacity>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  iconContainer: {
    marginBottom: 40,
  },
  iconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 8,
  },
  brandName: {
    fontSize: 42,
    // fontWeight: '700',
    color: '#fff',
    letterSpacing: 4,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 13,
    color: '#fff',
    letterSpacing: 3,
    // fontWeight: '400',
    opacity: 0.95,
  },
  button: {
    position: 'absolute',
    bottom: 100,
    alignSelf: 'center',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fbfaf8ff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  circle: {
    position: 'absolute',
    backgroundColor: 'rgba(235, 224, 224, 0.32)',
    borderRadius: 1000,
  },
});