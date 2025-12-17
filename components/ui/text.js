// components/ui/Text.js
import React from 'react';
import { Text as RNText, StyleSheet } from 'react-native';

export const Text = ({ style, ...props }) => {
  return (
    <RNText 
      style={[styles.defaultFont, style]} 
      {...props} 
    />
  );
};

const styles = StyleSheet.create({
  defaultFont: {
    fontFamily: 'Playwrite',
  },
});

export default Text;