import React, { useState, useEffect, useRef } from 'react';
import { 
  View, TouchableOpacity, StyleSheet, ScrollView, Alert,
  TextInput, Modal, KeyboardAvoidingView, Platform, Animated
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../app/store/store';
import { updateProfile, logout } from '../app/store/slices/customerslice';
import { useRouter } from 'expo-router';
import { 
  User, ChevronRight, MapPin, Receipt, Share2, Info, Shield, 
  Bell, LogOut, Gift, ArrowLeft, X, Check, Eye, EyeOff
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '@/components/ui/ztext';
// Floating Input Component - Disabled version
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
  editable = true,
  required = false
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
  required?: boolean;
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
      outputRange: ['#9CA3AF', '#0d0d0dff'],
    }),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 4,
    fontWeight: '500',
    zIndex: 1,
  } as any;

  const containerStyle = {
    borderColor: animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: ['#E5E7EB', '#0f0e0eff'],
    }),
  } as any;

  return (
    <View style={styles.floatingInputContainer}>
      <Animated.View style={[
        styles.floatingInputWrapper, 
        containerStyle,
        !editable && styles.disabledInputWrapper
      ]}>
        <View style={styles.labelContainer}>
          <Animated.Text style={[
            labelStyle,
            !editable && styles.disabledLabel
          ]}>
            {label}
          </Animated.Text>

          {required && (
            <Animated.Text
              style={[
                styles.requiredStar,
                {
                  position: 'absolute',
                  left: 20 + (label.length * 8),
                  top: animatedValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, -10],
                  }),
                  fontSize: animatedValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: [16, 19],
                  }),
                  backgroundColor: '#fdfbfbff',
                  paddingHorizontal: 4,
                  fontWeight: '500',
                  zIndex: 1,
                },
              ]}
            >
              *
            </Animated.Text>
          )}
        </View>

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
          selectTextOnFocus={editable}
        />
        {showPasswordToggle && (
          <TouchableOpacity 
            style={styles.floatingEyeIcon}
            onPress={onTogglePassword}
          >
            {secureTextEntry ? (
              <EyeOff size={20} color="#999" strokeWidth={1.5} />
            ) : (
              <Eye size={20} color="#999" strokeWidth={1.5} />
            )}
          </TouchableOpacity>
        )}
      </Animated.View>
    </View>
  );
};

const ProfileScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { currentCustomer } = useSelector((state: RootState) => state.customer);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [showInfoModal, setShowInfoModal] = useState(false);
  
  // Animation values
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(50));

  // Input refs for modal (kept for structure but not used for editing)
  const nameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);

  useEffect(() => {
    if (currentCustomer) {
      setName(currentCustomer.name || '');
      setEmail(currentCustomer.email || '');
      setPhone(currentCustomer.phone || '');
    }
  }, [currentCustomer]);

  useEffect(() => {
    if (showInfoModal) {
      // Animate in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Reset values when modal closes
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
    }
  }, [showInfoModal]);

  const handleOpenInfoModal = () => {
    setShowInfoModal(true);
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => {
            dispatch(logout());
            router.replace('/login');
          },
        },
      ]
    );
  };

  const menuSections = [
    {
      title: 'Your information',
      items: [
        { icon: MapPin, label: 'Profile Info', action: handleOpenInfoModal },
        // { icon: Receipt, label: 'Your Bills', action: () => {} },
      ]
    },
    {
      title: 'Other information',
      items: [
        { icon: Share2, label: 'Share the app', action: () => {} },
        { icon: Info, label: 'About us', action: () => router.push('/Aboutus') },
        { icon: Shield, label: 'Account privacy', action: () => router.push('/Privacy')},
        { icon: Bell, label: 'Notification preferences', action: () => {} },
        { icon: LogOut, label: 'Log out', action: handleLogout, color: '#EF4444' },
      ]
    }
  ];

  const MenuItem = ({ icon: Icon, label, color = '#1e293b', action }) => (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={action}
      activeOpacity={0.6}
    >
      <View style={styles.menuItemLeft}>
        <Icon size={20} color={color} strokeWidth={1.5} />
        <Text style={[styles.menuItemLabel, { color }]}>{label}</Text>
      </View>
      <ChevronRight size={18} color="#94a3b8" strokeWidth={2} />
    </TouchableOpacity>
  );

  if (!currentCustomer) {
    return (
      <View style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.emptyText}>No customer logged in</Text>
          <TouchableOpacity 
            style={styles.loginButton} 
            onPress={() => router.replace('/login')}
          >
            <Text style={styles.loginButtonText}>Go to Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Gradient Header */}
      <LinearGradient
        colors={['#c7c5c5ff', '#e6e6e6ff', '#f4f6f9ff']}
        style={styles.gradientHeader}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      >
        <View style={styles.headerTop}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <ArrowLeft size={24} color="#1e293b" strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {/* Profile Avatar Section */}
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <User size={40} color="#dd2a2aff" strokeWidth={1.5} />
          </View>
          <Text style={styles.profileName}>{name || 'User Name'}</Text>
          <Text style={styles.profilePhone}>{phone || '+91 XXXXX XXXXX'}</Text>
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Birthday Card */}
        <View style={styles.section}>
          <View style={styles.birthdayCard}>
            <View style={styles.birthdayLeft}>
              <View style={styles.birthdayIcon}>
                <Gift size={18} color="#e60c0cff" strokeWidth={2} />
              </View>
              <View>
                <Text style={styles.birthdayTitle}>Delicious Food</Text>
                <Text style={styles.birthdaySubtitle}>One Tap away from Good Food</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Menu Sections */}
        {menuSections.map((section, idx) => (
          <View key={idx} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.menuCard}>
              {section.items.map((item, itemIdx) => (
                <React.Fragment key={itemIdx}>
                  <MenuItem {...item} />
                  {itemIdx < section.items.length - 1 && (
                    <View style={styles.menuDivider} />
                  )}
                </React.Fragment>
              ))}
            </View>
          </View>
        ))}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerBrand}>Tiffine</Text>
          {/* <Text style={styles.footerVersion}>v17.63.1</Text> */}
        </View>
      </ScrollView>

      {/* Profile Info Modal - Display Only */}
      <Modal
        visible={showInfoModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowInfoModal(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <Animated.View 
            style={[
              styles.modalContent, 
              { 
                transform: [{ translateY: slideAnim }],
                opacity: fadeAnim 
              }
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Profile Information</Text>
              <TouchableOpacity 
                onPress={() => setShowInfoModal(false)}
                style={styles.closeButton}
              >
                <X size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView 
              style={styles.modalForm}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Floating Input Fields - Disabled for display only */}
              <FloatingInput
                label="Name"
                value={name}
                onChangeText={() => {}} // Empty function since editing is disabled
                placeholder="Enter your name"
                inputRef={nameRef}
                editable={false} // This disables editing
                required={true}
              />

              <FloatingInput
                label="Email"
                value={email}
                onChangeText={() => {}} // Empty function since editing is disabled
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Enter your email"
                inputRef={emailRef}
                editable={false} // This disables editing
                required={true}
              />

              <FloatingInput
                label="Phone "
                value={phone}
                onChangeText={() => {}} // Empty function since editing is disabled
                keyboardType="phone-pad"
                placeholder="Enter your phone number"
                inputRef={phoneRef}
                editable={false} // This disables editing
                required={true}
              />

              {/* Information message */}
              <View style={styles.infoMessage}>
                <Info size={18} color="#64748b" />
                <Text style={styles.infoMessageText}>
                  Profile information is display-only. Contact support to update your details.
                </Text>
              </View>
            </ScrollView>

            {/* <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.closeInfoButton}
                onPress={() => setShowInfoModal(false)}
              >
                <Text style={styles.closeInfoButtonText}>Close</Text>
              </TouchableOpacity>
            </View> */}
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f6f9ff',
  },
  gradientHeader: {
    paddingTop: 18,
    paddingBottom: 22,
  },
  headerTop: {
    paddingHorizontal: 20,
    marginBottom: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    marginTop: 30,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 16,
  },
  loginButton: {
    backgroundColor: '#FDE047',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  loginButtonText: {
    color: '#1e293b',
    fontSize: 15,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 0,
    paddingBottom: 32,
  },
  profileSection: {
    alignItems: 'center',
    paddingTop: 0,
    paddingBottom: 0,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  profilePhone: {
    fontSize: 14,
    color: '#101010ff',
    fontWeight: '500',
  },
  section: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  birthdayCard: {
    backgroundColor: '#ffff',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  birthdayLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  birthdayIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#f6dedeb2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  birthdayTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 2,
  },
  birthdaySubtitle: {
    fontSize: 12,
    color: '#64748b',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
    paddingLeft: 4,
  },
  menuCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuItemLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginLeft: 48,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  footerBrand: {
    fontSize: 24,
    fontWeight: '700',
    color: '#cbd5e1',
    letterSpacing: 1,
  },
  footerVersion: {
    fontSize: 12,
    color: '#cbd5e1',
    marginTop: 4,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalForm: {
    paddingHorizontal: 24,
    paddingTop: 24,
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
    color: '#6B7280',
  },
  disabledInputText: {
    color: '#6B7280',
  },
  // Required field styles
  labelContainer: {
    position: 'relative',
  },
  requiredStar: {
    color: '#EF4444',
  },
  // Info Message Styles
  infoMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#f1f5f9',
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
    marginBottom: 16,
  },
  infoMessageText: {
    fontSize: 14,
    color: '#64748b',
    flex: 1,
    lineHeight: 20,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  closeInfoButton: {
    flex: 1,
    backgroundColor: '#dd2a2aff',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeInfoButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
});