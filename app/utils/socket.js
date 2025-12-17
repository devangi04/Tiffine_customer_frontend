import { io } from "socket.io-client";
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native'; // ADD THIS

const SOCKET_URL = "https://tiffine-provider-backend.onrender.com";

// Create socket instance
const socket = io(SOCKET_URL, {
  transports: ["websocket", "polling"],
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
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
  console.log("✅ Socket connected to PROVIDER app:", socket.id);
});

socket.on("disconnect", (reason) => {
  console.log("🔴 Socket disconnected:", reason);
});

socket.on("connect_error", (error) => {
  console.log("❌ Socket connection error:", error);
});

// ✅ UPDATED: Request notification permissions
export const requestNotificationPermissions = async () => {
  const { status } = await Notifications.requestPermissionsAsync();
  console.log('📱 Notification permission status:', status);
  
  if (status !== 'granted') {
    // You can show an alert here if needed
    console.log('⚠️ Notifications not granted');
  }
  return status;
};

// ✅ UPDATED: Register for push notifications with better error handling
export const registerForPushNotifications = async () => {
  try {
    if (!Device.isDevice) {
      console.log('❌ Push notifications only work on physical devices');
      return null;
    }

    // First request permissions
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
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
      }
    } catch (error) {
      console.log('⚠️ Using default projectId');
    }

    const token = (await Notifications.getExpoPushTokenAsync({
      projectId: projectId,
    })).data;

    console.log('✅ Expo push token:', token);
    
    // Store token locally
    await AsyncStorage.setItem('expoPushToken', token);
    
    return token;
  } catch (error) {
    console.error('❌ Error getting push token:', error);
    return null;
  }
};

// ✅ UPDATED: Get stored push token
export const getStoredPushToken = async () => {
  try {
    const token = await AsyncStorage.getItem('expoPushToken');
    return token;
  } catch (error) {
    console.error('❌ Error getting stored push token:', error);
    return null;
  }
};

// ✅ UPDATED: Send push token to server
export const sendPushTokenToServer = async (userId) => {
  if (!userId) {
    console.log('⚠️ No user ID provided');
    return;
  }
  
  try {
    // Get the current push token
    const pushToken = await getStoredPushToken();
    
    if (!pushToken) {
      console.log('⚠️ No push token available, requesting new one...');
      const newToken = await registerForPushNotifications();
      if (!newToken) {
        console.log('❌ Could not get push token');
        return;
      }
      
      // Send to server
      await sendTokenToSocket(userId, newToken);
    } else {
      // Send existing token to server
      await sendTokenToSocket(userId, pushToken);
    }
  } catch (error) {
    console.error('❌ Error sending push token to server:', error);
  }
};

// Helper function to send token via socket
const sendTokenToSocket = async (userId, pushToken) => {
  const data = {
    userId: userId,
    pushToken: pushToken
  };
  
  if (!socket.connected) {
    console.log('⚠️ Socket not connected, waiting...');
    
    return new Promise((resolve) => {
      socket.once('connect', () => {
        console.log('📤 Sending push token to server...');
        socket.emit('register-push-token', data, (response) => {
          console.log('📤 Push token sent successfully');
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
    console.log('📤 Sending push token to server...');
    socket.emit('register-push-token', data, (response) => {
      console.log('📤 Push token sent successfully');
    });
    return true;
  }
};

// ✅ NEW: Send push token with retry logic
export const sendPushTokenWithRetry = async (userId, maxRetries = 3) => {
  let retries = 0;
  
  while (retries < maxRetries) {
    try {
      const success = await sendPushTokenToServer(userId);
      if (success) {
        console.log('✅ Push token sent successfully');
        return true;
      }
    } catch (error) {
      console.log(`⚠️ Retry ${retries + 1} failed:`, error.message);
    }
    
    retries++;
    if (retries < maxRetries) {
      await new Promise(resolve => setTimeout(resolve, 1000 * retries)); // Exponential backoff
    }
  }
  
  console.log('❌ Failed to send push token after retries');
  return false;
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

// ✅ UPDATED: Initialize push notifications
export const initializePushNotifications = async (userId, navigation) => {
  try {
    console.log('🚀 Initializing push notifications...');
    
    // 1. Request notification permissions
    await requestNotificationPermissions();
    
    // 2. Register for push notifications
    const pushToken = await registerForPushNotifications();
    
    // 3. Send token to server with retry logic
    if (pushToken && userId) {
      await sendPushTokenWithRetry(userId);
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

// ✅ UPDATED: Join socket room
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

    if (!socket.connected) {
      console.log("⚠️ Socket not connected, waiting for connection...");
      socket.once('connect', () => {
        console.log("🔄 Socket connected, now joining room...");
        socket.emit("join", userId, (response) => {
          console.log("✅ Join response:", response);
          resolve(true);
        });
      });
      
      // Timeout
      setTimeout(() => {
        console.log("⚠️ Join timeout");
        resolve(false);
      }, 5000);
      
      return;
    }

    socket.emit("join", userId, (response) => {
      console.log("✅ Join response:", response);
      resolve(true);
    });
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

    if (!socket.connected) {
      console.log("⚠️ Socket not connected, waiting for connection...");
      socket.once('connect', () => {
        console.log("🔄 Socket connected, now joining bill room...");
        socket.emit("join-bill", customerId, (response) => {
          console.log("✅ Join bill response:", response);
          resolve(true);
        });
      });
      
      setTimeout(() => {
        console.log("⚠️ Join bill timeout");
        resolve(false);
      }, 5000);
      
      return;
    }

    socket.emit("join-bill", customerId, (response) => {
      console.log("✅ Join bill response:", response);
      resolve(true);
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
    
    // Timeout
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
    
    // Timeout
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
    socket.connect();
  }
};

// ✅ NEW: Manual disconnect
export const disconnectSocket = () => {
  if (socket.connected) {
    socket.disconnect();
  }
};

export default socket;