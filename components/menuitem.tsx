// components/MenuItem.tsx
import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { Text } from '@/components/ui/ztext';

interface MenuItemProps {
  icon: React.ComponentType<any>;
  label: string;
  color?: string;
  action: () => void;
}

const MenuItem: React.FC<MenuItemProps> = ({ 
  icon: Icon, 
  label, 
  color = '#1e293b', 
  action 
}) => (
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
);

const styles = StyleSheet.create({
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
});

export default React.memo(MenuItem);