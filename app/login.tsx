import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ScrollView,
  Platform,
  StatusBar,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  ActivityIndicator,
  Linking // ADD THIS IMPORT
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { loginCustomer } from './store/slices/customerslice';
import { RootState, AppDispatch } from './store/store';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/ztext';
import * as Notifications from 'expo-notifications'; // ADD THIS
import * as Device from 'expo-device'; // ADD THIS
import AsyncStorage from '@react-native-async-storage/async-storage'; // ADD THIS
import { setupNotificationsOnLogin } from '@/app/utils/socket';

const { width } = Dimensions.get('window');

// Floating Input Component (same as your AuthScreen)
const FloatingInput = ({ 
  label, 
  value, 
  onChangeText, 
  keyboardType = 'default',
  secureTextEntry = false,
  showPasswordToggle = false,
  onTogglePassword,
  maxLength,
  autoCapitalize = 'none',
  autoCorrect = false,
  placeholder,
  onSubmitEditing,
  returnKeyType = 'next',
  inputRef,
  editable = true
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  keyboardType?: any;
  secureTextEntry?: boolean;
  showPasswordToggle?: boolean;
  onTogglePassword?: () => void;
  maxLength?: number;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
  placeholder?: string;
  onSubmitEditing?: () => void;
  returnKeyType?: 'next' | 'done' | 'go' | 'send';
  inputRef?: React.RefObject<TextInput>;
  editable?: boolean;
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const animatedValue = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: (isFocused || value) ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [animatedValue, isFocused, value]);

  const labelStyle = {
    position: 'absolute',
    left: 20,
    top: animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: [20, -10],
    }),
    fontSize: animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: [16, 13],
    }),
    color: animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: ['#9CA3AF', '#e71515ff'],
    }),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 4,
    fontWeight: '500',
    zIndex: 1,
  } as any;

  const containerStyle = {
    borderColor: animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: ['#E5E7EB', '#e71515ff'],
    }),
  } as any;

  return (
    <View style={styles.floatingInputContainer}>
      <Animated.View style={[
        styles.floatingInputWrapper, 
        containerStyle,
        !editable && styles.disabledInputWrapper
      ]}>
        <Animated.Text style={[
          labelStyle,
          !editable && styles.disabledLabel
        ]}>
          {label}
        </Animated.Text>
        <TextInput
          ref={inputRef}
          style={[
            styles.floatingInput,
            showPasswordToggle && styles.floatingInputWithIcon,
            !editable && styles.disabledInputText
          ]}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChangeText={onChangeText}
          value={value}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          maxLength={maxLength}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          placeholder={isFocused ? placeholder : ''}
          placeholderTextColor="#9CA3AF"
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          blurOnSubmit={false}
          editable={editable}
        />
        {showPasswordToggle && (
          <TouchableOpacity 
            style={styles.floatingEyeIcon}
            onPress={onTogglePassword}
          >
            <Ionicons 
              name={secureTextEntry ? "eye-off-outline" : "eye-outline"} 
              size={20} 
              color="#999" 
            />
          </TouchableOpacity>
        )}
      </Animated.View>
    </View>
  );
};

const LoginScreen: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();

  const { loading, error, currentCustomer } = useSelector((state: RootState) => state.customer);

  // Input refs for auto-focus navigation
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  // Check notification permission
  const checkNotificationPermission = async () => {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      console.log('📱 Current notification permission:', status);
      return status === 'granted';
    } catch (error) {
      console.error('❌ Error checking permission:', error);
      return false;
    }
  };

  // Setup notifications
  const setupNotifications = async (userId: string) => {
    try {
      console.log('🔔 Setting up notifications for user:', userId);
      
      // First check if we have permission
      const hasPermission = await checkNotificationPermission();
      
      if (!hasPermission) {
        console.log('⚠️ No notification permission, requesting...');
        // Show a friendly alert explaining why we need notifications
        Alert.alert(
          'Enable Notifications',
          'To receive menu updates from your provider, please enable notifications.',
          [
            {
              text: 'Enable',
              onPress: async () => {
                // Request permission
                const { status } = await Notifications.requestPermissionsAsync();
                if (status === 'granted') {
                  // Call setupNotificationsOnLogin
                  await setupNotificationsOnLogin(userId, null);
                }
              }
            },
            {
              text: 'Later',
              style: 'cancel'
            }
          ]
        );
        return false;
      }
      
      // We have permission, setup notifications
      const notificationSetup = await setupNotificationsOnLogin(userId, null);
      
      if (notificationSetup) {
        console.log('✅ Notifications setup successful');
        return true;
      } else {
        console.log('⚠️ Notifications setup returned null');
        return false;
      }
    } catch (error) {
      console.error('❌ Error setting up notifications:', error);
      return false;
    }
  };

  // Enhanced auto-focus navigation
  const focusNextField = (nextRef: React.RefObject<TextInput>) => {
    setTimeout(() => {
      nextRef.current?.focus();
    }, 50);
  };

// In LoginScreen.js, update the handleLogin function:

const handleLogin = async () => {
  if (!email || !password) {
    Alert.alert('Error', 'Please enter both email and password');
    return;
  }

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    Alert.alert('Error', 'Please enter a valid email address');
    return;
  }

  setIsSubmitted(true);
  
  try {
    const result = await dispatch(loginCustomer({ 
      email: email.trim().toLowerCase(), 
      password: password.trim() 
    })).unwrap();
    
    // ✅ After successful login, setup notifications
    if (result && result._id) {
      console.log('✅ Login successful, setting up notifications...');
      
      // Get stored token from AsyncStorage
      const storedToken = await AsyncStorage.getItem('expoPushToken');
      
      if (storedToken) {
        // Send token to server
        const API_BASE_URL = 'http://192.168.1.3:5001/api';
        
        try {
          const response = await fetch(`${API_BASE_URL}/customers/saveToken`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              userId: result._id,
              pushToken: storedToken
            }),
          });
          
          const data = await response.json();
          
          if (response.ok && data.success) {
            console.log('✅ Push token saved to server after login');
          } else {
            console.log('⚠️ Failed to save token:', data.message);
          }
        } catch (error) {
          console.error('❌ Error sending token:', error);
        }
      } else {
        console.log('⚠️ No push token found, requesting permission...');
        
        // Request permission if we don't have a token
        const { status } = await Notifications.requestPermissionsAsync();
        
        if (status === 'granted') {
          // Get new token
          let projectId = '3ba7a43c-5bac-49f8-8c41-649d5332cf61';
          
          try {
            if (Constants.expoConfig?.extra?.eas?.projectId) {
              projectId = Constants.expoConfig.extra.eas.projectId;
            }
          } catch (error) {
            console.log('⚠️ Using default projectId');
          }
          
          const tokenData = await Notifications.getExpoPushTokenAsync({
            projectId: projectId,
          });
          
          const newToken = tokenData.data;
          await AsyncStorage.setItem('expoPushToken', newToken);
          
          // Send to server
          const API_BASE_URL = 'http://192.168.1.3:5001/api';
          
          await fetch(`${API_BASE_URL}/customers/saveToken`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              userId: result._id,
              pushToken: newToken
            }),
          });
        }
      }
    }
    
    router.replace('/dashboard');
  } catch (err: any) {
    setIsSubmitted(false);
    
    // ✅ Handle invalid credentials specifically
    const errorMessage = err.message || err.toString();
    
    if (
      errorMessage.toLowerCase().includes('invalid credentials') ||
      errorMessage.toLowerCase().includes('incorrect password') ||
      errorMessage.toLowerCase().includes('user not found') ||
      errorMessage.toLowerCase().includes('authentication failed')
    ) {
      Alert.alert(
        'Invalid Credentials',
        'The email or password you entered is incorrect. Please try again.',
        [
          {
            text: 'OK',
            style: 'default',
            onPress: () => {
              // Clear password field for security
              setPassword('');
              // Focus back on email field
              emailRef.current?.focus();
            }
          }
        ]
      );
    } else if (errorMessage.toLowerCase().includes('network error') || 
               errorMessage.toLowerCase().includes('timeout') ||
               errorMessage.toLowerCase().includes('connection')) {
      Alert.alert(
        'Connection Error',
        'Unable to connect to the server. Please check your internet connection.',
        [
          {
            text: 'OK',
            style: 'default'
          }
        ]
      );
    } else {
      // For any other errors, show a generic message
      Alert.alert(
        'Error',
        'Something went wrong. Please try again.',
        [
          {
            text: 'OK',
            style: 'default'
          }
        ]
      );
    }
  }
};

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#ffffff"
        translucent={false}
      />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Get Started With Us</Text>
            <Text style={styles.headerSubtitle}>Sign in to your Account</Text>
          </View>

          {/* Form Container */}
          <View style={styles.formContainer}>
            <FloatingInput
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="Enter your email"
              inputRef={emailRef}
              onSubmitEditing={() => focusNextField(passwordRef)}
              returnKeyType="next"
              editable={!isSubmitted}
            />

            <FloatingInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              showPasswordToggle={true}
              onTogglePassword={() => setShowPassword(!showPassword)}
              autoCorrect={false}
              placeholder="Enter your password"
              inputRef={passwordRef}
              onSubmitEditing={handleLogin}
              returnKeyType="done"
              editable={!isSubmitted}
            />

            {/* Login Button */}
            <TouchableOpacity
              style={[styles.loginBtn, (loading || isSubmitted) && styles.disabledButton]}
              onPress={handleLogin}
              disabled={loading || isSubmitted}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.loginBtnText}>
                  {isSubmitted ? 'Logging in...' : 'Login'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContainer: {
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: 30,
    paddingBottom: 40,
    backgroundColor: '#ffffff',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1a1a1a',
    textAlign: 'center',
    lineHeight: 32,
    marginTop: 150,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  formContainer: {
    paddingHorizontal: 30,
    flex: 1,
  },
  // Floating Input Styles
  floatingInputContainer: {
    marginBottom: 20,
  },
  floatingInputWrapper: {
    borderWidth: 1.5,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    position: 'relative',
    minHeight: 58,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  floatingInput: {
    fontSize: 16,
    color: '#1F2937',
    paddingHorizontal: 20,
    paddingVertical: 20,
    fontWeight: '400',
    minHeight: 58,
  },
  floatingInputWithIcon: {
    paddingRight: 50,
  },
  floatingEyeIcon: {
    position: 'absolute',
    right: 16,
    top: 19,
    padding: 4,
  },
  disabledInputWrapper: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
  },
  disabledLabel: {
    position: 'absolute',
    left: 20,
    top: -10,
    fontSize: 13,
    color: '#6B7280',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 6,
    fontWeight: '500',
    zIndex: 1,
  },
  disabledInputText: {
    color: '#6B7280',
  },
  disabledText: {
    color: '#9CA3AF',
  },
  forgotPasswordContainer: {
    alignItems: 'flex-end',
    marginBottom: 30,
  },
  forgotPassword: {
    color: '#e71515ff',
    fontSize: 14,
    fontWeight: '500',
  },
  loginBtn: {
    backgroundColor: '#e71515ff',
    borderRadius: 25,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    shadowColor: '#e71515ff',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  disabledButton: {
    backgroundColor: '#e71515ff',
    shadowOpacity: 0.1,
  },
  loginBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  signupLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: 30,
  },
  signupText: {
    color: '#666',
    fontSize: 16,
  },
  signupLinkText: {
    color: '#e71515ff',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default LoginScreen;