import React from 'react';
import { 
  View, TouchableOpacity, StyleSheet, ScrollView, Linking 
} from 'react-native';
import { 
  ArrowLeft, MapPin, Phone, Mail, Globe, Facebook, 
  Instagram, Twitter, Award, Users, Clock, Heart
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Text } from '@/components/ui/ztext'; 

const AboutUsScreen = () => {
  const router = useRouter();

  const stats = [
    { icon: Users, label: 'Happy Customers', value: '50,000+' },
    { icon: Award, label: 'Years of Service', value: '5+' },
    { icon: Clock, label: 'Daily Orders', value: '1,000+' },
    { icon: Heart, label: 'Satisfaction Rate', value: '98%' },
  ];

  const contactInfo = [
    { icon: Phone, label: 'Phone', value: '+91 98765 43210', action: () => Linking.openURL('tel:+919876543210') },
    { icon: Mail, label: 'Email', value: 'hello@tiffine.com', action: () => Linking.openURL('mailto:hello@tiffine.com') },
    { icon: Globe, label: 'Website', value: 'www.tiffine.com', action: () => Linking.openURL('https://www.tiffine.com') },
    { icon: MapPin, label: 'Address', value: 'Ahmedabad, Gujarat, India', action: null },
  ];

  const socialMedia = [
    { icon: Facebook, name: 'Facebook', color: '#1877f2' },
    { icon: Instagram, name: 'Instagram', color: '#e4405f' },
    { icon: Twitter, name: 'Twitter', color: '#1da1f2' },
  ];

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
          >
            <ArrowLeft size={24} color="#1e293b" strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>About Us</Text>
          <View style={styles.placeholder} />
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Logo Section */}
        <View style={styles.logoSection}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>Tiffine</Text>
          </View>
          <Text style={styles.tagline}>Delicious Food, One Tap Away</Text>
        </View>

        {/* About Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Our Story</Text>
          <View style={styles.card}>
            <Text style={styles.aboutText}>
              Welcome to Tiffine, your trusted partner for delicious home-cooked meals delivered right to your doorstep. Founded with a passion for bringing authentic flavors and healthy eating to busy lives, we've been serving happy customers across Ahmedabad for over 5 years.
            </Text>
            <Text style={[styles.aboutText, styles.aboutTextSpaced]}>
              Our mission is simple: to make quality food accessible to everyone. We work with talented home chefs and carefully selected restaurants to ensure every meal is prepared with love, care, and the finest ingredients.
            </Text>
          </View>
        </View>

        {/* Stats Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Our Impact</Text>
          <View style={styles.statsGrid}>
            {stats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <View key={index} style={styles.statCard}>
                  <View style={styles.statIconWrapper}>
                    <Icon size={24} color="#e60c0cff" strokeWidth={2} />
                  </View>
                  <Text style={styles.statValue}>{stat.value}</Text>
                  <Text style={styles.statLabel}>{stat.label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Contact Section */}
        {/* <View style={styles.section}>
          <Text style={styles.sectionTitle}>Get in Touch</Text>
          <View style={styles.card}>
            {contactInfo.map((info, index) => {
              const Icon = info.icon;
              return (
                <TouchableOpacity
                  key={index}
                  style={styles.contactItem}
                  onPress={info.action}
                  disabled={!info.action}
                  activeOpacity={info.action ? 0.6 : 1}
                >
                  <View style={styles.contactIconWrapper}>
                    <Icon size={20} color="#e60c0cff" strokeWidth={2} />
                  </View>
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactLabel}>{info.label}</Text>
                    <Text style={styles.contactValue}>{info.value}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View> */}

        {/* Social Media Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Follow Us</Text>
          <View style={styles.socialContainer}>
            {socialMedia.map((social, index) => {
              const Icon = social.icon;
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.socialButton, { backgroundColor: `${social.color}15` }]}
                  activeOpacity={0.7}
                >
                  <Icon size={24} color={social.color} strokeWidth={2} />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Version Info */}
        <View style={styles.versionSection}>
          <Text style={styles.versionText}>Version 17.63.1</Text>
          <Text style={styles.copyrightText}>© 2025 Tiffine. All rights reserved.</Text>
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
    paddingTop: 58,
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
  logoSection: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#e60c0cff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  logoText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
  },
  tagline: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '500',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  aboutText: {
    fontSize: 14,
    lineHeight: 22,
    color: '#475569',
  },
  aboutTextSpaced: {
    marginTop: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  statIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  contactIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 2,
  },
  contactValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1e293b',
  },
  socialContainer: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
  },
  socialButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  versionSection: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  versionText: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 4,
  },
  copyrightText: {
    fontSize: 12,
    color: '#cbd5e1',
  },
});

export default AboutUsScreen;