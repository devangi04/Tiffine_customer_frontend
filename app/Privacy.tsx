import React, { useState } from 'react';
import { 
  View,  TouchableOpacity, StyleSheet, ScrollView, Switch, Alert 
} from 'react-native';
import { 
  ArrowLeft, Shield, Eye, EyeOff, Lock, Smartphone, 
  Users, Mail, Bell, MapPin, Camera, FileText, Trash2
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Text } from '@/components/ui/ztext'; 
const AccountPrivacyScreen = () => {
  const router = useRouter();
  
  const [settings, setSettings] = useState({
    twoFactor: true,
    loginAlerts: true,
    profileVisibility: false,
    shareLocation: true,
    shareEmail: false,
    sharePhone: false,
    orderHistory: true,
    activityStatus: true,
  });

  const toggleSetting = (key) => {
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleDownloadData = () => {
    Alert.alert(
      'Download My Data',
      'We will prepare your data and send it to your registered email within 24-48 hours.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Request Download', onPress: () => {
          Alert.alert('Success', 'Your data download request has been submitted.');
        }}
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Confirm Deletion',
              'Please confirm that you want to permanently delete your account.',
              [
                { text: 'Cancel', style: 'cancel' },
                { 
                  text: 'Yes, Delete', 
                  style: 'destructive',
                  onPress: () => {
                    // Handle account deletion logic here
                    Alert.alert('Account Deleted', 'Your account has been deleted successfully.');
                  }
                }
              ]
            );
          }
        }
      ]
    );
  };

  const privacySections = [
    {
      title: 'Security',
      items: [
        {
          key: 'twoFactor',
          icon: Shield,
          label: 'Two-Factor Authentication',
          description: 'Add an extra layer of security to your account',
        },
        {
          key: 'loginAlerts',
          icon: Smartphone,
          label: 'Login Alerts',
          description: 'Get notified of new login attempts',
        },
      ]
    },
    // {
    //   title: 'Profile Privacy',
    //   items: [
    //     {
    //       key: 'profileVisibility',
    //       icon: Eye,
    //       label: 'Public Profile',
    //       description: 'Make your profile visible to other users',
    //     },
    //     {
    //       key: 'shareLocation',
    //       icon: MapPin,
    //       label: 'Share Location',
    //       description: 'Allow app to access your location for delivery',
    //     },
    //   ]
    // },
    // {
    //   title: 'Contact Information',
    //   items: [
    //     {
    //       key: 'shareEmail',
    //       icon: Mail,
    //       label: 'Share Email',
    //       description: 'Allow restaurants to contact you via email',
    //     },
    //     {
    //       key: 'sharePhone',
    //       icon: Smartphone,
    //       label: 'Share Phone Number',
    //       description: 'Allow delivery partners to call you',
    //     },
    //   ]
    // },
    {
      title: 'Activity',
      items: [
        {
          key: 'orderHistory',
          icon: FileText,
          label: 'Order History Visibility',
          description: 'Show your order history in your profile',
        },
        {
          key: 'activityStatus',
          icon: Users,
          label: 'Activity Status',
          description: 'Show when you\'re active on the app',
        },
      ]
    },
  ];

  const PrivacyItem = ({ item }) => {
    const Icon = item.icon;
    return (
      <View style={styles.privacyItem}>
        <View style={styles.privacyItemLeft}>
          <View style={styles.privacyIconWrapper}>
            <Icon size={20} color="#e60c0cff" strokeWidth={2} />
          </View>
          <View style={styles.privacyItemText}>
            <Text style={styles.privacyLabel}>{item.label}</Text>
            <Text style={styles.privacyDescription}>{item.description}</Text>
          </View>
        </View>
        <Switch
          value={settings[item.key]}
          onValueChange={() => toggleSetting(item.key)}
          trackColor={{ false: '#e2e8f0', true: '#fecaca' }}
          thumbColor={settings[item.key] ? '#e60c0cff' : '#f4f4f5'}
          ios_backgroundColor="#e2e8f0"
        />
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#c7c5c5ff', '#e6e6e6ff', '#f4f6f9ff']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <ArrowLeft size={24} color="#1e293b" strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Account Privacy</Text>
          <View style={styles.placeholder} />
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoIconWrapper}>
            <Shield size={24} color="#e60c0cff" strokeWidth={2} />
          </View>
          <View style={styles.infoTextContainer}>
            <Text style={styles.infoTitle}>Your Privacy Matters</Text>
            <Text style={styles.infoText}>
              Control who can see your information and how we use your data to improve your experience.
            </Text>
          </View>
        </View>

        {/* Privacy Sections */}
        {privacySections.map((section, idx) => (
          <View key={idx} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.card}>
              {section.items.map((item, itemIdx) => (
                <React.Fragment key={item.key}>
                  <PrivacyItem item={item} />
                  {itemIdx < section.items.length - 1 && (
                    <View style={styles.divider} />
                  )}
                </React.Fragment>
              ))}
            </View>
          </View>
        ))}

        {/* Data Management */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data Management</Text>
          <View style={styles.card}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleDownloadData}
              activeOpacity={0.6}
            >
              <View style={styles.actionButtonLeft}>
                <View style={styles.actionIconWrapper}>
                  <FileText size={20} color="#3b82f6" strokeWidth={2} />
                </View>
                <View style={styles.actionTextContainer}>
                  <Text style={styles.actionButtonText}>Download My Data</Text>
                  <Text style={styles.actionButtonSubtext}>
                    Get a copy of your information
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
            
            <View style={styles.divider} />
            
            <TouchableOpacity 
              style={styles.actionButton}
              activeOpacity={0.6}
            >
              <View style={styles.actionButtonLeft}>
                <View style={[styles.actionIconWrapper, styles.actionIconWrapperSecondary]}>
                  <Lock size={20} color="#8b5cf6" strokeWidth={2} />
                </View>
                <View style={styles.actionTextContainer}>
                  <Text style={styles.actionButtonText}>Privacy Policy</Text>
                  <Text style={styles.actionButtonSubtext}>
                    Read our privacy terms
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
            
            <View style={styles.divider} />
            
            <TouchableOpacity 
              style={[styles.actionButton, styles.dangerButton]}
              onPress={handleDeleteAccount}
              activeOpacity={0.6}
            >
              <View style={styles.actionButtonLeft}>
                <View style={[styles.actionIconWrapper, styles.actionIconWrapperDanger]}>
                  <Trash2 size={20} color="#ef4444" strokeWidth={2} />
                </View>
                <View style={styles.actionTextContainer}>
                  <Text style={[styles.actionButtonText, styles.dangerText]}>
                    Delete Account
                  </Text>
                  <Text style={[styles.actionButtonSubtext, styles.dangerSubtext]}>
                    Permanently remove your account
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Footer Note */}
        <View style={styles.footerNote}>
          <Lock size={16} color="#94a3b8" strokeWidth={2} />
          <Text style={styles.footerNoteText}>
            We take your privacy seriously. Learn more about how we protect your data in our Privacy Policy.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f6f9ff',
  },
  header: {
    paddingTop: 48,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  backButton: {
    width: 40,
    height: 40,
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
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1e293b',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    margin: 20,
    marginBottom: 24,
    padding: 16,
    borderRadius: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  infoIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 18,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
    paddingLeft: 4,
  },
  card: {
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
  privacyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  privacyItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
    marginRight: 12,
  },
  privacyIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyItemText: {
    flex: 1,
  },
  privacyLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1e293b',
    marginBottom: 2,
  },
  privacyDescription: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginLeft: 68,
  },
  actionButton: {
    padding: 16,
  },
  actionButtonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIconWrapperSecondary: {
    backgroundColor: '#f5f3ff',
  },
  actionIconWrapperDanger: {
    backgroundColor: '#fef2f2',
  },
  actionTextContainer: {
    flex: 1,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1e293b',
    marginBottom: 2,
  },
  actionButtonSubtext: {
    fontSize: 12,
    color: '#64748b',
  },
  dangerButton: {
    backgroundColor: '#fefefe',
  },
  dangerText: {
    color: '#ef4444',
  },
  dangerSubtext: {
    color: '#f87171',
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 20,
    paddingTop: 8,
  },
  footerNoteText: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 18,
    flex: 1,
  },
});

export default AccountPrivacyScreen;