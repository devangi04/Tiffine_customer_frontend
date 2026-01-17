// components/DashboardHeader.tsx
import React from 'react';
import { View, TouchableOpacity, StyleSheet, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAppSelector } from '../app/store/hooks';
import { Text } from '@/components/ui/ztext';

interface DashboardHeaderProps {
  onSearch?: (text: string) => void;
}

const DashboardHeader: React.FC<DashboardHeaderProps> = ({ onSearch }) => {
  const router = useRouter();
  const customer = useAppSelector((state) => state.customer.currentCustomer);
  const customerName = customer?.name || 'Customer';

  return (
    <LinearGradient
 colors={['#e71515ff', '#ed2314ff']}
 // Soft tomato red → Rich dark red
      style={styles.headerSection}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <View style={styles.circleTop} />
      <View style={styles.circleBottom} />
      
      <View style={styles.headerContent}>
        <View>
          <Text weight="bold" style={styles.greeting}>Welcome back</Text>
          <Text weight="bold" style={styles.userName}>{customerName}!</Text>
        </View>
        <TouchableOpacity 
          style={styles.profileIcon}
          onPress={() => router.push('/profile')}
        >
          <Feather name="user" size={20} color="white" />
        </TouchableOpacity>
      </View>
      
      {/* <View style={styles.searchBar}>
        <Ionicons name="search" size={16} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search menus or activities..."
          placeholderTextColor="#888"
          onChangeText={onSearch}
        />
      </View> */}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  headerSection: {
    padding: 20,
    paddingTop: 60,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
    position: 'relative',
  },
  circleTop: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 150,
    height: 150,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 100,
  },
  circleBottom: {
    position: 'absolute',
    bottom: -30,
    left: -30,
    width: 100,
    height: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 100,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 4,
  },
  userName: {
    fontSize: 24,
    fontWeight: '600',
    color: 'white',
  },
  profileIcon: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 30,
    paddingHorizontal: 16,
    height: 48,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
});

export default DashboardHeader;