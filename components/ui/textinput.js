// components/ui/ZTextInput.tsx
import React, { forwardRef } from 'react';
import { 
  TextInput as RNTextInput, 
  TextInputProps as RNTextInputProps, 
  StyleSheet, 
  View, 
  Text,
  TouchableOpacity 
} from 'react-native';

type FontWeight = 
  | 'extraLight' 
  | 'light' 
  | 'regular' 
  | 'semiBold' 
  | 'bold' 
  | 'extraBold' 
  | 'black';

interface ZTextInputProps extends RNTextInputProps {
  label?: string;
  error?: string;
  weight?: FontWeight;
  containerStyle?: any;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onRightIconPress?: () => void;
  onLeftIconPress?: () => void;
  variant?: 'default' | 'outlined' | 'filled';
  size?: 'small' | 'medium' | 'large';
}

export const ZTextInput = forwardRef<RNTextInput, ZTextInputProps>(({
  label,
  error,
  weight = 'regular',
  containerStyle,
  leftIcon,
  rightIcon,
  onRightIconPress,
  onLeftIconPress,
  variant = 'default',
  size = 'medium',
  style,
  placeholderTextColor = '#9B9B9B',
  ...props
}, ref) => {
  
  const getFontFamily = () => {
    switch (weight) {
      case 'extraLight': return 'NunitoSans-ExtraLight';
      case 'light': return 'NunitoSans-Light';
      case 'regular': return 'NunitoSans-Regular';
      case 'semiBold': return 'NunitoSans-SemiBold';
      case 'bold': return 'NunitoSans-Bold';
      case 'extraBold': return 'NunitoSans-ExtraBold';
      case 'black': return 'NunitoSans-Black';
      default: return 'NunitoSans-Regular';
    }
  };

  const getSize = () => {
    switch (size) {
      case 'small': return 14;
      case 'medium': return 16;
      case 'large': return 18;
      default: return 16;
    }
  };

  const getVariantStyle = () => {
    switch (variant) {
      case 'outlined':
        return styles.outlined;
      case 'filled':
        return styles.filled;
      case 'default':
      default:
        return styles.default;
    }
  };

  const getHeight = () => {
    switch (size) {
      case 'small': return 40;
      case 'medium': return 48;
      case 'large': return 56;
      default: return 48;
    }
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <Text style={[styles.label, { fontFamily: 'NunitoSans-SemiBold' }]}>
          {label}
        </Text>
      )}
      
      <View style={[
        getVariantStyle(), 
        { height: getHeight() },
        error ? styles.errorBorder : null
      ]}>
        {leftIcon && (
          onLeftIconPress ? (
            <TouchableOpacity onPress={onLeftIconPress} style={styles.leftIcon}>
              {leftIcon}
            </TouchableOpacity>
          ) : (
            <View style={styles.leftIcon}>
              {leftIcon}
            </View>
          )
        )}
        
        <RNTextInput
          ref={ref}
          style={[
            styles.input,
            {
              fontFamily: getFontFamily(),
              fontSize: getSize(),
              paddingLeft: leftIcon ? 40 : 16,
              paddingRight: rightIcon ? 40 : 16,
            },
            style
          ]}
          placeholderTextColor={placeholderTextColor}
          {...props}
        />
        
        {rightIcon && (
          onRightIconPress ? (
            <TouchableOpacity onPress={onRightIconPress} style={styles.rightIcon}>
              {rightIcon}
            </TouchableOpacity>
          ) : (
            <View style={styles.rightIcon}>
              {rightIcon}
            </View>
          )
        )}
      </View>
      
      {error && (
        <Text style={[styles.errorText, { fontFamily: 'NunitoSans-Regular' }]}>
          {error}
        </Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: '#4A4A4A',
    marginBottom: 8,
  },
  default: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  outlined: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#CB202D',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  filled: {
    backgroundColor: '#F5F5F5',
    borderWidth: 0,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    color: '#1C1C1C',
    paddingVertical: 12,
  },
  leftIcon: {
    position: 'absolute',
    left: 12,
    zIndex: 1,
  },
  rightIcon: {
    position: 'absolute',
    right: 12,
    zIndex: 1,
  },
  errorBorder: {
    borderColor: '#FF5252',
  },
  errorText: {
    fontSize: 12,
    color: '#FF5252',
    marginTop: 4,
  },
});

// Pre-styled variants for common use cases
export const SearchInput = forwardRef<RNTextInput, ZTextInputProps>((props, ref) => (
  <ZTextInput
    ref={ref}
    variant="filled"
    placeholder="Search..."
    leftIcon={
      <Text style={{ fontFamily: 'NunitoSans-Regular', color: '#9B9B9B' }}>
        🔍
      </Text>
    }
    {...props}
  />
));

export const PhoneInput = forwardRef<RNTextInput, ZTextInputProps>((props, ref) => (
  <ZTextInput
    ref={ref}
    label="Phone Number"
    placeholder="Enter your phone number"
    keyboardType="phone-pad"
    leftIcon={
      <Text style={{ fontFamily: 'NunitoSans-SemiBold', color: '#4A4A4A' }}>
        +91
      </Text>
    }
    {...props}
  />
));

export const EmailInput = forwardRef<RNTextInput, ZTextInputProps>((props, ref) => (
  <ZTextInput
    ref={ref}
    label="Email Address"
    placeholder="Enter your email"
    keyboardType="email-address"
    autoCapitalize="none"
    leftIcon={
      <Text style={{ fontFamily: 'NunitoSans-Regular', color: '#9B9B9B' }}>
        ✉️
      </Text>
    }
    {...props}
  />
));

export const PasswordInput = forwardRef<RNTextInput, ZTextInputProps>((props, ref) => {
  const [secureTextEntry, setSecureTextEntry] = React.useState(true);

  return (
    <ZTextInput
      ref={ref}
      label="Password"
      placeholder="Enter your password"
      secureTextEntry={secureTextEntry}
      leftIcon={
        <Text style={{ fontFamily: 'NunitoSans-Regular', color: '#9B9B9B' }}>
          🔒
        </Text>
      }
      rightIcon={
        <TouchableOpacity onPress={() => setSecureTextEntry(!secureTextEntry)}>
          <Text style={{ fontFamily: 'NunitoSans-Regular', color: '#9B9B9B' }}>
            {secureTextEntry ? '👁️' : '👁️‍🗨️'}
          </Text>
        </TouchableOpacity>
      }
      {...props}
    />
  );
});

export default ZTextInput;