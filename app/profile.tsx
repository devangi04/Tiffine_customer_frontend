import React, { useState, useEffect, useRef } from 'react';
import { 
  View, TouchableOpacity, StyleSheet, ScrollView, Alert,
  TextInput, Modal, KeyboardAvoidingView, Platform, Animated,
  InteractionManager
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../app/store/store';
import { logout } from '../app/store/slices/customerslice';
import { useRouter, useFocusEffect } from 'expo-router';
import { 
  User, ChevronRight, MapPin, Share2, Info, Shield, 
  Bell, LogOut, Gift, X
} from 'lucide-react-native';
import { Text } from '@/components/ui/ztext';

// Memoized Floating Input Component
const FloatingInput = React.memo(({ 
  label, 
  value, 
  placeholder,
  editable = true,
  required = false
}: {
  label: string;
  value: string;
  placeholder?: string;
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

  return (
    <View style={styles.floatingInputContainer}>
      <Animated.View style={[
        styles.floatingInputWrapper, 
        !editable && styles.disabledInputWrapper
      ]}>
        <View style={styles.labelContainer}>
          <Animated.Text style={[
            labelStyle,
            !editable && styles.disabledLabel
          ]}>
            {label}
          </Animated.Text>
        </View>
        <TextInput
          style={[
            styles.floatingInput,
            !editable && styles.disabledInputText
          ]}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          value={value}
          placeholder={isFocused ? placeholder : ''}
          placeholderTextColor="#9CA3AF"
          editable={editable}
          selectTextOnFocus={editable}
        />
      </Animated.View>
    </View>
  );
});

// Memoized Menu Item
const MenuItem = React.memo(({ icon: Icon, label, color = '#1e293b', action }: any) => (
  <TouchableOpacity
    style={styles.menuItem}
    onPress={action}
    activeOpacity={0.7}
  >
    <View style={styles.menuItemLeft}>
      <Icon size={20} color={color} strokeWidth={1.5} />
      <Text weight="bold" style={[styles.menuItemLabel, { color }]}>{label}</Text>
    </View>
    <ChevronRight size={18} color="#94a3b8" strokeWidth={2} />
  </TouchableOpacity>
));

const ProfileScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { currentCustomer } = useSelector((state: RootState) => state.customer);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  
  // Refs for cleanup
  const mountedRef = useRef(true);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  // Focus effect for setup
  useFocusEffect(
    React.useCallback(() => {
      mountedRef.current = true;
      setIsMounted(true);
      
      // Load customer data with delay
      const task = InteractionManager.runAfterInteractions(() => {
        if (mountedRef.current && currentCustomer) {
          setName(currentCustomer.name || '');
          setEmail(currentCustomer.email || '');
          setPhone(currentCustomer.phone || '');
        }
      });

      return () => {
        mountedRef.current = false;
        setIsMounted(false);
        task.cancel();
      };
    }, [currentCustomer])
  );

  // Modal animation
  useEffect(() => {
    if (!isMounted) return;

    if (showInfoModal) {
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
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
    }
  }, [showInfoModal, isMounted]);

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
            
            // ✅ DIRECT navigation to login screen (no splash)
            // Small delay to avoid navigation error
            setTimeout(() => {
              router.replace('/login');
            }, 100);
          },
        },
      ]
    );
  };

  const menuSections = [
    {
      title: 'Your information',
      items: [
        { icon: MapPin, label: 'Profile Info', action: () => setShowInfoModal(true) },
      ]
    },
    {
      title: 'Other information',
      items: [
        { icon: Share2, label: 'Share the app', action: () => {} },
        { icon: Info, label: 'About us', action: () => router.push('/Aboutus') },
        { icon: Shield, label: 'Account privacy', action: () => router.push('/Privacy')},
        { icon: LogOut, label: 'Log out', action: handleLogout, color: '#EF4444' },
      ]
    }
  ];

  if (!currentCustomer || !isMounted) {
    return (
      <View style={styles.container}>
        <View style={styles.center}>
          <Text weight="bold" style={styles.emptyText}>Loading profile...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Profile Avatar Section - Now below the header */}
      <View style={styles.profileSection}>
        <View style={styles.avatar}>
          <User size={40} color="#dd2a2aff" strokeWidth={1.5} />
        </View>
        <Text weight="bold" style={styles.profileName}>{name || 'User Name'}</Text>
        <Text weight="bold" style={styles.profilePhone}>{phone || '+91 XXXXX XXXXX'}</Text>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={true}
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={5}
      >
        {/* Birthday Card */}
        <View style={styles.section}>
          <View style={styles.birthdayCard}>
            <View style={styles.birthdayLeft}>
              <View style={styles.birthdayIcon}>
                <Gift size={18} color="#e60c0cff" strokeWidth={2} />
              </View>
              <View>
                <Text weight="bold" style={styles.birthdayTitle}>Delicious Food</Text>
                <Text weight="bold" style={styles.birthdaySubtitle}>One Tap away from Good Food</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Menu Sections */}
        {menuSections.map((section, idx) => (
          <View key={idx} style={styles.section}>
            <Text weight="bold" style={styles.sectionTitle}>{section.title}</Text>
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
          <Text weight="bold" style={styles.footerBrand}>Tiffine</Text>
        </View>
      </ScrollView>

      {/* Profile Info Modal */}
      <Modal
        visible={showInfoModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowInfoModal(false)}
        hardwareAccelerated={true}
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
              <Text weight="bold" style={styles.modalTitle}>Profile Information</Text>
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
              <FloatingInput
                label="Name"
                value={name}
                placeholder="Enter your name"
                editable={false}
                required={true}
              />

              <FloatingInput
                label="Email"
                value={email}
                placeholder="Enter your email"
                editable={false}
                required={true}
              />

              <FloatingInput
                label="Phone"
                value={phone}
                placeholder="Enter your phone number"
                editable={false}
                required={true}
              />

              <View style={styles.infoMessage}>
                <Info size={18} color="#64748b" />
                <Text weight="bold" style={styles.infoMessageText}>
                  Profile information is display-only. Contact support to update your details.
                </Text>
              </View>
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f6f9ff',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#64748b',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  // Profile section styles
  profileSection: {
    alignItems: 'center',
    paddingTop: 110, // Account for header height
    paddingBottom: 30,
    backgroundColor: '#f4f6f9ff',
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 6,
  },
  profilePhone: {
    fontSize: 16,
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
  floatingInputContainer: {
    marginBottom: 20,
  },
  floatingInputWrapper: {
    borderWidth: 1.5,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    position: 'relative',
    minHeight: 58,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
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
  labelContainer: {
    position: 'relative',
  },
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
});

export default React.memo(ProfileScreen);