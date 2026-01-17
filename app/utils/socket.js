import { io } from "socket.io-client";
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Alert, Linking } from 'react-native';

// 🔧 SMART SOCKET URL CONFIGURATION
let SOCKET_URL = "http://192.168.1.3:5000";

// Auto-detect environment for better connection
if (__DEV__) {
  if (Platform.OS === 'android') {
    // For Android emulator
    SOCKET_URL = "http://192.168.1.3:5000";
  } else {
    // For iOS simulator
    SOCKET_URL = "http://192.168.1.3:5000";
  }
}

console.log('📡 Socket connecting to:', SOCKET_URL);

// Create socket instance with optimized configuration
const socket = io(SOCKET_URL, {
  transports: ["polling", "websocket"], // Try polling first (more reliable)
  reconnection: true,
  reconnectionAttempts: 15,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 20000,
  forceNew: false,
  withCredentials: false,
  autoConnect: true, // Auto-connect on initialization
  path: '/socket.io/',
  query: {
    platform: Platform.OS,
    app: 'customer'
  }
});

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Enhanced debugging
socket.on("connect", () => {
  console.log("✅ Socket connected to CUSTOMER app:", socket.id);
  console.log("📡 Connected to:", SOCKET_URL);
});

socket.on("disconnect", (reason) => {
  console.log("🔴 Socket disconnected:", reason);
  
  if (reason === 'io server disconnect') {
    // Server disconnected us, try to reconnect
    console.log('🔄 Server disconnected, reconnecting...');
    socket.connect();
  }
});

socket.on("connect_error", (error) => {
  console.log("❌ Socket connection error:", error.message);
  console.log("📡 Attempting connection to:", SOCKET_URL);
  
  // Try alternative transport if websocket fails
  if (error.message.includes("websocket error")) {
    console.log("🔄 Websocket failed, trying polling only...");
    socket.io.opts.transports = ["polling"];
  }
});

// Connection state monitoring
socket.on("reconnect", (attemptNumber) => {
  console.log(`🔄 Reconnected after ${attemptNumber} attempts`);
});

socket.on("reconnect_attempt", (attemptNumber) => {
  console.log(`🔄 Reconnection attempt ${attemptNumber}`);
});

socket.on("reconnect_error", (error) => {
  console.log("❌ Reconnection error:", error.message);
});

socket.on("reconnect_failed", () => {
  console.log("❌ All reconnection attempts failed");
});

// ✅ TESTED & WORKING: Request notification permissions
export const requestNotificationPermissions = async () => {
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    console.log('📱 Notification permission status:', status);
    
    if (status !== 'granted') {
      console.log('⚠️ Notifications not granted');
    }
    return status;
  } catch (error) {
    console.error('❌ Error requesting notification permissions:', error);
    return 'denied';
  }
};

// ✅ TESTED & WORKING: Register for push notifications
export const registerForPushNotifications = async () => {
  try {
    if (!Device.isDevice) {
      console.log('❌ Push notifications only work on physical devices');
      return null;
    }

    // Check current permission
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    console.log('📱 Current notification permission:', existingStatus);

    let finalStatus = existingStatus;

    // Request permission if not already granted
    if (existingStatus !== 'granted') {
      console.log('🔄 Requesting notification permission...');
      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
        android: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('❌ Failed to get push token! Permission not granted.');
      return null;
    }

    // Get the token
    let projectId = '3ba7a43c-5bac-49f8-8c41-649d5332cf61';
    
    // Try to get from Constants
    try {
      if (Constants.expoConfig?.extra?.eas?.projectId) {
        projectId = Constants.expoConfig.extra.eas.projectId;
        console.log('📱 Using projectId from config:', projectId);
      }
    } catch (error) {
      console.log('⚠️ Using default projectId');
    }

    console.log('📱 Getting Expo push token...');
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: projectId,
    });

    const token = tokenData.data;
    console.log('✅ Expo push token received:', token.substring(0, 30) + '...');
    
    // Store token locally
    await AsyncStorage.setItem('expoPushToken', token);
    console.log('💾 Token stored locally');
    
    return token;
  } catch (error) {
    console.error('❌ Error getting push token:', error);
    return null;
  }
};

// ✅ TESTED & WORKING: Get stored push token
export const getStoredPushToken = async () => {
  try {
    const token = await AsyncStorage.getItem('expoPushToken');
    if (token) {
      console.log('📱 Found stored push token');
    } else {
      console.log('📱 No stored push token found');
    }
    return token;
  } catch (error) {
    console.error('❌ Error getting stored push token:', error);
    return null;
  }
};

// ✅ NEW: Send push token via HTTP API (MORE RELIABLE THAN SOCKET)
export const sendPushTokenViaHTTP = async (userId, pushToken) => {
  try {
    if (!userId || !pushToken) {
      console.log('⚠️ Missing userId or pushToken for HTTP send');
      return false;
    }
    
    const API_BASE_URL = 'http://192.168.1.3:5001/api';
    console.log('📤 Sending push token via HTTP to:', `${API_BASE_URL}/customers/saveToken`);
    
    const response = await fetch(`${API_BASE_URL}/customers/saveToken`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId: userId,
        pushToken: pushToken
      }),
    });
    
    const data = await response.json();
    
    if (response.ok && data.success) {
      console.log('✅ Push token saved via HTTP API:', data.message);
      return true;
    } else {
      console.log('❌ Failed to save token via HTTP API:', data.message);
      return false;
    }
    
  } catch (error) {
    console.error('❌ Error sending push token via HTTP:', error);
    return false;
  }
};

// ✅ UPDATED: Send push token to server (uses HTTP as primary, socket as fallback)
export const sendPushTokenToServer = async (userId) => {
  if (!userId) {
    console.log('⚠️ No user ID provided');
    return false;
  }
  
  try {
    console.log('📤 Sending push token for user:', userId);
    
    // Get the current push token
    let pushToken = await getStoredPushToken();
    
    if (!pushToken) {
      console.log('⚠️ No push token available, requesting new one...');
      pushToken = await registerForPushNotifications();
      if (!pushToken) {
        console.log('❌ Could not get push token');
        return false;
      }
    }
    
    // PRIMARY: Try HTTP API first (more reliable)
    const httpSuccess = await sendPushTokenViaHTTP(userId, pushToken);
    
    if (httpSuccess) {
      return true;
    }
    
    // FALLBACK: Try socket if HTTP fails
    console.log('🔄 HTTP failed, trying socket...');
    return await sendTokenToSocket(userId, pushToken);
    
  } catch (error) {
    console.error('❌ Error sending push token to server:', error);
    return false;
  }
};

// Helper function to send token via socket (fallback method)
const sendTokenToSocket = async (userId, pushToken) => {
  const data = {
    userId: userId,
    pushToken: pushToken
  };
  
  if (!socket.connected) {
    console.log('⚠️ Socket not connected, attempting to connect...');
    
    return new Promise((resolve) => {
      // Try to connect first
      socket.connect();
      
      socket.once('connect', () => {
        console.log('📤 Socket connected, sending push token...');
        socket.emit('register-push-token', data, (response) => {
          console.log('📤 Push token sent via socket successfully');
          resolve(true);
        });
      });
      
      // Timeout after 5 seconds
      setTimeout(() => {
        console.log('⚠️ Socket connection timeout');
        resolve(false);
      }, 5000);
    });
  } else {
    console.log('📤 Sending push token via socket...');
    return new Promise((resolve) => {
      socket.emit('register-push-token', data, (response) => {
        console.log('📤 Push token sent via socket successfully');
        resolve(true);
      });
      
      // Timeout
      setTimeout(() => {
        console.log('⚠️ Socket emit timeout');
        resolve(false);
      }, 3000);
    });
  }
};

// ✅ NEW: Test socket connection
export const testSocketConnection = async () => {
  return new Promise((resolve) => {
    if (socket.connected) {
      console.log('✅ Socket already connected');
      resolve(true);
      return;
    }
    
    console.log('🔄 Testing socket connection...');
    
    // Set connection timeout
    const connectionTimeout = setTimeout(() => {
      console.log('⏰ Socket connection timeout');
      resolve(false);
    }, 5000);
    
    // Listen for successful connection
    const connectListener = () => {
      clearTimeout(connectionTimeout);
      console.log('✅ Socket connected successfully');
      socket.off('connect', connectListener);
      socket.off('connect_error', errorListener);
      resolve(true);
    };
    
    // Listen for connection error
    const errorListener = (error) => {
      clearTimeout(connectionTimeout);
      console.log('❌ Socket connection failed:', error.message);
      socket.off('connect', connectListener);
      socket.off('connect_error', errorListener);
      resolve(false);
    };
    
    socket.once('connect', connectListener);
    socket.once('connect_error', errorListener);
    
    // Try to connect
    socket.connect();
  });
};

// Setup notification listeners
export const setupNotificationListeners = (navigation) => {
  console.log('👂 Setting up notification tap listeners...');
  
  // Listen for notification taps
  const responseSubscription = Notifications.addNotificationResponseReceivedListener(response => {
    console.log('👆 Notification tapped:', response);
    const data = response.notification.request.content.data;
    
    // Navigate based on notification type
    if (data.type === 'menu' && navigation) {
      navigation.navigate('Response');
    } else if (data.type === 'bill' && navigation) {
      navigation.navigate('History');
    } else if (data.type === 'payment' && navigation) {
      navigation.navigate('Payment');
    }
  });

  // Listen for notifications received while app is in foreground
  const foregroundSubscription = Notifications.addNotificationReceivedListener(notification => {
    console.log('📱 Notification received in foreground:', notification.request.content);
  });

  return () => {
    console.log('🗑️ Removing notification listeners...');
    responseSubscription.remove();
    foregroundSubscription.remove();
  };
};

// ✅ ADD this function for automatic permission check
export const checkAndRequestNotificationPermissions = async () => {
  try {
    console.log('🔍 Checking notification permissions...');
    
    if (!Device.isDevice) {
      console.log('📱 Not a physical device, skipping notification setup');
      return false;
    }

    // Check current permission status
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    console.log('📱 Current notification permission status:', existingStatus);

    // If permission already granted
    if (existingStatus === 'granted') {
      console.log('✅ Notification permission already granted');
      return true;
    }

    // If permission is not determined or denied, request it
    console.log('🔄 Requesting notification permissions...');
    const { status } = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
      android: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });

    console.log('📱 New notification permission status:', status);
    
    if (status === 'granted') {
      console.log('✅ Notification permission granted!');
      return true;
    } else {
      console.log('❌ Notification permission denied');
      return false;
    }
    
  } catch (error) {
    console.error('❌ Error checking notification permissions:', error);
    return false;
  }
};

// ✅ UPDATED: Initialize push notifications
export const initializePushNotifications = async (userId, navigation) => {
  try {
    console.log('🚀 Initializing push notifications...');
    
    // 1. Check and request notification permissions FIRST
    const hasPermission = await checkAndRequestNotificationPermissions();
    
    if (!hasPermission) {
      console.log('⚠️ No notification permission, cannot proceed');
      return null;
    }
    
    // 2. Register for push notifications
    const pushToken = await registerForPushNotifications();
    
    // 3. Send token to server (HTTP first, socket as fallback)
    if (pushToken && userId) {
      await sendPushTokenToServer(userId);
    } else if (userId) {
      // Try with stored token
      await sendPushTokenToServer(userId);
    }
    
    // 4. Setup notification tap handlers
    const cleanup = setupNotificationListeners(navigation);
    
    console.log('✅ Push notifications initialized');
    return { pushToken, cleanup };
    
  } catch (error) {
    console.error('❌ Error initializing push notifications:', error);
    return null;
  }
};

// ✅ UPDATED: Setup notifications on login
export const setupNotificationsOnLogin = async (userId, navigation) => {
  console.log('🔐 Setting up notifications after login...');
  
  try {
    // 1. Test socket connection (optional - for real-time features)
    const socketConnected = await testSocketConnection();
    
    if (socketConnected) {
      // Join user's room via socket
      await joinSocketRoom(userId);
      await joinBillRoom(userId);
      console.log('✅ Socket rooms joined successfully');
    } else {
      console.log('⚠️ Socket connection failed, real-time features may be limited');
      // App will still work with HTTP API for push notifications
    }
    
    // 2. Initialize push notifications
    const result = await initializePushNotifications(userId, navigation);
    
    console.log('✅ Notification setup complete');
    return result;
    
  } catch (error) {
    console.error('❌ Error in setupNotificationsOnLogin:', error);
    return null;
  }
};

// ✅ UPDATED: Join socket room with better handling
export const joinSocketRoom = (userId) => {
  return new Promise((resolve) => {
    if (!socket) {
      console.log("❌ Socket not initialized");
      resolve(false);
      return;
    }
    
    if (!userId) {
      console.log("❌ No user ID provided");
      resolve(false);
      return;
    }

    console.log("🚀 ATTEMPTING TO JOIN ROOM:", userId);

    // If already connected, join immediately
    if (socket.connected) {
      socket.emit("join", userId, (response) => {
        console.log("✅ Join response:", response);
        resolve(true);
      });
      
      // Timeout for emit
      setTimeout(() => {
        console.log("⚠️ Join emit timeout");
        resolve(false);
      }, 3000);
      return;
    }

    // If not connected, wait for connection
    console.log("⚠️ Socket not connected, waiting for connection...");
    
    const connectionTimeout = setTimeout(() => {
      console.log("⚠️ Join timeout - socket never connected");
      socket.off('connect', connectListener);
      resolve(false);
    }, 8000);
    
    const connectListener = () => {
      clearTimeout(connectionTimeout);
      console.log("🔄 Socket connected, now joining room...");
      socket.emit("join", userId, (response) => {
        console.log("✅ Join response:", response);
        resolve(true);
      });
      
      // Timeout for emit after connection
      setTimeout(() => {
        console.log("⚠️ Join emit timeout after connection");
        resolve(false);
      }, 3000);
    };
    
    socket.once('connect', connectListener);
    
    // Try to connect if not already trying
    if (!socket.connected && socket.io._reconnecting === false) {
      socket.connect();
    }
  });
};

// Join bill room
export const joinBillRoom = (customerId) => {
  return new Promise((resolve) => {
    if (!socket) {
      console.log("❌ Socket not initialized");
      resolve(false);
      return;
    }
    
    if (!customerId) {
      console.log("❌ No customer ID provided");
      resolve(false);
      return;
    }

    console.log("💰 ATTEMPTING TO JOIN BILL ROOM:", customerId);

    if (socket.connected) {
      socket.emit("join-bill", customerId, (response) => {
        console.log("✅ Join bill response:", response);
        resolve(true);
      });
      
      setTimeout(() => {
        console.log("⚠️ Join bill emit timeout");
        resolve(false);
      }, 3000);
      return;
    }

    console.log("⚠️ Socket not connected, waiting for connection...");
    
    const connectionTimeout = setTimeout(() => {
      console.log("⚠️ Join bill timeout");
      resolve(false);
    }, 8000);
    
    socket.once('connect', () => {
      clearTimeout(connectionTimeout);
      console.log("🔄 Socket connected, now joining bill room...");
      socket.emit("join-bill", customerId, (response) => {
        console.log("✅ Join bill response:", response);
        resolve(true);
      });
      
      setTimeout(() => {
        console.log("⚠️ Join bill emit timeout after connection");
        resolve(false);
      }, 3000);
    });
  });
};

// Listen for notifications
export const listenForNotifications = (callback) => {
  console.log("👂 Setting up menu notification listener...");
  
  socket.on("new-notification", async (data) => {
    console.log("🔔 🎉 NEW MENU NOTIFICATION RECEIVED:", data);
    
    // Show native push notification
    await Notifications.scheduleNotificationAsync({
      content: {
        title: data.title || "New Menu",
        body: data.message || "You have a new menu available",
        data: data,
        sound: 'default',
      },
      trigger: null,
    });
    
    if (callback) {
      callback(data);
    }
  });
  
  // Return cleanup function
  return () => {
    socket.off("new-notification");
  };
};

// Listen for bill notifications
export const listenForBillNotifications = (callback) => {
  console.log("💰 Setting up bill notification listener...");
  
  socket.on("new-bill", async (data) => {
    console.log("💰 NEW BILL NOTIFICATION RECEIVED:", data);
    
    // Show native push notification
    await Notifications.scheduleNotificationAsync({
      content: {
        title: data.title || "Bill Generated",
        body: data.message || "Your monthly bill is ready",
        data: data,
        sound: 'default',
      },
      trigger: null,
    });
    
    if (callback) {
      callback(data);
    }
  });
  
  return () => {
    socket.off("new-bill");
  };
};

// Listen for payment notifications
export const listenForPaymentNotifications = (callback) => {
  console.log("💳 Setting up payment notification listener...");
  
  socket.on("payment-update", async (data) => {
    console.log("💳 PAYMENT NOTIFICATION RECEIVED:", data);
    
    await Notifications.scheduleNotificationAsync({
      content: {
        title: data.title || "Payment Update",
        body: data.message || "Your payment status has been updated",
        data: data,
        sound: 'default',
      },
      trigger: null,
    });
    
    if (callback) {
      callback(data);
    }
  });
  
  return () => {
    socket.off("payment-update");
  };
};

// Test bill notification function
export const testBillNotification = async (customerId) => {
  if (!socket.connected) {
    console.log("⚠️ Socket not connected, waiting...");
    return false;
  }
  
  return new Promise((resolve) => {
    const testData = {
      customerId,
      title: "Test Bill Notification",
      message: "Your monthly bill is ready for review",
      timestamp: new Date().toISOString()
    };
    
    console.log("💰 Sending test bill notification:", testData);
    
    socket.emit("test-bill-notification", testData, (response) => {
      console.log("💰 Test bill notification sent:", response);
      resolve(true);
    });
    
    setTimeout(() => {
      console.log("⚠️ Test bill notification timeout");
      resolve(false);
    }, 5000);
  });
};

// ✅ NEW: Test push notification
export const testPushNotification = async (userId) => {
  if (!socket.connected) {
    console.log("⚠️ Socket not connected, waiting...");
    return false;
  }
  
  return new Promise((resolve) => {
    const testData = {
      userId,
      title: "Test Push Notification",
      body: "This is a test push notification from Expo",
      notificationData: {
        type: 'test',
        timestamp: new Date().toISOString(),
        test: true
      }
    };
    
    console.log("📱 Sending test push notification:", testData);
    
    socket.emit("send-push-notification", testData, (response) => {
      console.log("📱 Test push notification sent:", response);
      resolve(true);
    });
    
    setTimeout(() => {
      console.log("⚠️ Test push notification timeout");
      resolve(false);
    }, 5000);
  });
};

// ✅ NEW: Check socket connection status
export const isSocketConnected = () => {
  return socket && socket.connected;
};

// ✅ NEW: Manual connect
export const connectSocket = () => {
  if (!socket.connected) {
    console.log('🔄 Manually connecting socket...');
    socket.connect();
  }
};

// ✅ NEW: Manual disconnect
export const disconnectSocket = () => {
  if (socket.connected) {
    console.log('🔴 Manually disconnecting socket...');
    socket.disconnect();
  }
};

// ✅ NEW: Get socket connection URL for debugging
export const getSocketUrl = () => {
  return SOCKET_URL;
};

// ✅ NEW: Force reconnect socket
export const reconnectSocket = () => {
  console.log('🔄 Forcing socket reconnection...');
  socket.disconnect();
  socket.connect();
};

// ✅ NEW: Check if socket is trying to connect
export const isSocketConnecting = () => {
  return socket && socket.io._reconnecting;
};

export default socket;