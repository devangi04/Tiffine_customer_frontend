import React, { useEffect, useState, useRef, useMemo, useCallback } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Appearance,
  Dimensions,
  Alert,
  Animated,
} from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { RootState, AppDispatch } from "../app/store/store";
import { fetchTodaysMenu } from "../app/store/slices/sentmenuslice";
import { fetchMealCutoffTimes } from "../app/store/slices/responsetimingslice";
import { Text } from '@/components/ui/ztext';

import { 
  DashboardLoading, 
  DashboardStatsSkeleton,
  MenuCardSkeleton,
  BillCardSkeleton 
} from '@/components/loading';
import { 
  fetchMonthlyBill, 
  fetchBillPreview, 
  fetchResponseHistory,
  sendTiffinResponse,
  fetchProviderPreferences 
} from "../app/store/slices/customerslice";
import { useRouter } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useCountdownTimer } from "../app/store/slices/usecountdowntimer";
import LottieView from 'lottie-react-native';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';

// Socket imports
import { 
  joinSocketRoom, 
  joinBillRoom,
  setupNotificationListeners,
} from './utils/socket';
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

// Slogans data
const SLOGANS = [
  "Good food, good mood! ",
  "Fuel your day with great food! ",
  "Delicious meals await! ",
  "Taste the difference! ",
  "Healthy eating made easy! ",
  "One tap away from great food! ",
  "Daily delights delivered! "
];

// Helper function to capitalize first letter
const capitalizeFirst = (str: string) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

// Define the desired category order
const CATEGORY_ORDER = ['sabji', 'roti', 'rice', 'dal', 'extra', 'special'];

// Function to sort categories in specific order
const sortCategories = (categories: any[]) => {
  if (!categories || !Array.isArray(categories)) return [];
  
  return categories.sort((a, b) => {
    const aIndex = CATEGORY_ORDER.indexOf(a.categoryName?.toLowerCase() || '');
    const bIndex = CATEGORY_ORDER.indexOf(b.categoryName?.toLowerCase() || '');
    
    if (aIndex !== -1 && bIndex !== -1) {
      return aIndex - bIndex;
    }
    
    if (aIndex !== -1) return -1;
    if (bIndex !== -1) return 1;
    
    return (a.categoryName || '').localeCompare(b.categoryName || '');
  });
};

// Category Icon Component
const CategoryIcon = ({ 
  categoryName, 
  size = 16, 
  color = "#6B7280" 
}: CategoryIconProps) => {
  if (!categoryName) {
    return <Ionicons name="restaurant-outline" size={size} color={color} />;
  }

  const lowerName = categoryName.toLowerCase();
  
  switch (lowerName) {
    case 'sabji':
      return <Ionicons name="leaf-outline" size={size} color={color} />;
    case 'roti':
      return <MaterialCommunityIcons name="food-fork-drink" size={size} color={color} />;
    case 'rice':
      return <MaterialCommunityIcons name="rice" size={size} color={color} />;
    case 'dal':
      return <Ionicons name="water-outline" size={size} color={color} />;
    case 'extra':
      return <Ionicons name="add-circle-outline" size={size} color={color} />;
    case 'special':
      return <Ionicons name="star-outline" size={size} color={color} />;
    default:
      return <Ionicons name="restaurant-outline" size={size} color={color} />;
  }
};

interface CategoryIconProps {
  categoryName: string;
  size?: number;
  color?: string;
}

// Menu Item Component
const MenuItem = React.memo(({ category, index }: { category: any, index: number }) => (
  <View 
    style={[
      styles.compactCategory,
      index >= 3 && styles.blurredCategory
    ]}
  >
    <View style={styles.categoryHeader}>
      <CategoryIcon 
        categoryName={category.categoryName} 
        size={16} 
        color={index >= 3 ? "#D1D5DB" : "#6B7280"} 
      />
      <Text weight="bold" style={[
        styles.compactCategoryName,
        index >= 3 && styles.blurredText
      ]}>
        {category.categoryName ? capitalizeFirst(category.categoryName) : 'Category'}
      </Text>
    </View>
    <Text weight="bold" style={[
      styles.compactDishes,
      index >= 3 && styles.blurredText
    ]}>
      {category.dishes?.slice(0, 2).map(dish => capitalizeFirst(dish.dishName)).join(', ')}
      {category.dishes?.length > 2 && ` +${category.dishes.length - 2} more`}
    </Text>
  </View>
));

// Quick Stat Item Component
const QuickStatItem = ({ 
  number, 
  label, 
  imageSource 
}: { 
  number: string | number, 
  label: string, 
  imageSource: any 
}) => (
  <View style={styles.quickStat}>
    <View style={styles.statContent}>
      <View style={styles.textContent}>
        <Text weight="bold" style={styles.quickStatNumber}>{number}</Text>
        <Text weight="bold" style={styles.quickStatLabel}>{label}</Text>
      </View>
      <View style={styles.imageContent}>
        <Image
          source={imageSource}
          contentFit="contain"
          style={styles.sideImage}
          transition={100}
          cachePolicy="memory-disk"
        />
      </View>
    </View>
  </View>
);

const Dashboard = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const colorScheme = Appearance.getColorScheme();
  const isDarkMode = colorScheme === "dark";

  const customer = useSelector(
    (state: RootState) => state.customer.currentCustomer
  );
  const providerId = customer?.providerId;
  const customerId = customer?._id;

  const { 
    responseHistory, 
    monthlyBill, 
    billingLoading, 
    responseLoading,
    providerPreferences,
    preferencesLoading,
    token 
  } = useSelector((state: RootState) => state.customer);

  const { todaysMenu, menuData, loading: menuLoading, error } = useSelector(
    (state: RootState) => state.menu
  );
  const { timing, loading: timingLoading } = useSelector(
    (state: RootState) => state.responseTiming
  );

  // State for performance optimization
  const [isReady, setIsReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [sortedMenu, setSortedMenu] = useState<any[]>([]);
  const [currentSloganIndex, setCurrentSloganIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const [socketConnected, setSocketConnected] = useState(false);

  // Combined loading state - simplified
  const isLoading = useMemo(() => 
    menuLoading || timingLoading || responseLoading || billingLoading || preferencesLoading
  , [menuLoading, timingLoading, responseLoading, billingLoading, preferencesLoading]);

  // Determine if critical data is loaded
  const isCriticalDataLoaded = useMemo(() => 
    !menuLoading && !timingLoading && menuData !== null
  , [menuLoading, timingLoading, menuData]);

  // Determine meal type from menu data
  const menuMealType = useMemo(() => {
    if (menuData?.mealType) {
      return menuData.mealType;
    }
    
    const servesLunch = providerPreferences?.mealService?.lunch?.enabled || false;
    const servesDinner = providerPreferences?.mealService?.dinner?.enabled || false;
    const servesOnlyLunch = servesLunch && !servesDinner;
    const servesOnlyDinner = !servesLunch && servesDinner;
    
    if (servesOnlyLunch) return 'lunch';
    if (servesOnlyDinner) return 'dinner';
    
    return 'lunch';
  }, [menuData, providerPreferences]);

  // Use the correct meal type for countdown timer
  const {
    formattedTime,
    canRespond,
    reason,
    isActive,
    isLoading: countdownLoading,
  } = useCountdownTimer(menuMealType);

  // Get provider meal service preferences
  const mealPreferences = useMemo(() => {
    const servesLunch = providerPreferences?.mealService?.lunch?.enabled || false;
    const servesDinner = providerPreferences?.mealService?.dinner?.enabled || false;
    return {
      servesLunch,
      servesDinner,
      servesOnlyLunch: servesLunch && !servesDinner,
      servesOnlyDinner: !servesLunch && servesDinner,
      servesBoth: servesLunch && servesDinner,
      lunchPrice: providerPreferences?.mealService?.lunch?.price || 0,
      dinnerPrice: providerPreferences?.mealService?.dinner?.price || 0,
    };
  }, [providerPreferences]);

  // Get today's response for the specific meal type
  const todaysResponse = useMemo(() => {
    if (!responseHistory || !Array.isArray(responseHistory)) return null;
    
    const today = new Date().toISOString().split('T')[0];
    
    return responseHistory.find(response => {
      try {
        const responseDate = new Date(response.createdAt).toISOString().split('T')[0];
        return responseDate === today && response.mealType === menuMealType;
      } catch (error) {
        return false;
      }
    })?.status || null;
  }, [responseHistory, menuMealType]);

  // Calculate monthly stats from responseHistory
  const monthlyStats = useMemo(() => {
    if (!responseHistory || !Array.isArray(responseHistory)) {
      return { yesCount: 0, noCount: 0, totalDays: 0 };
    }
    
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const monthlyResponses = responseHistory.filter(response => {
      try {
        const responseDate = new Date(response.createdAt);
        return responseDate.getMonth() === currentMonth && 
               responseDate.getFullYear() === currentYear;
      } catch (error) {
        return false;
      }
    });

    return {
      yesCount: monthlyResponses.filter(r => r.status === "yes").length,
      noCount: monthlyResponses.filter(r => r.status === "no").length,
      totalDays: monthlyResponses.length,
    };
  }, [responseHistory]);

  // Get pricing information
  const pricingInfo = useMemo(() => {
    if (!menuData) return null;
    
    if (menuData.isSpecialPricing || menuData.pricing?.isSpecialPrice) {
      return {
        price: menuData.pricing?.price || 0,
        // originalPrice: menuData.pricing?.originalPrice || menuData.pricing?.price || 0,
        isSpecial: true,
      };
    }
    
    return {
      price: menuData.pricing?.price || 0,
      isSpecial: false
    };
  }, [menuData]);

  // Initialize component - OPTIMIZED
  useEffect(() => {
    const initializeDashboard = async () => {
      try {
        // Keep splash screen visible initially
        if (showSplash) {
          await SplashScreen.preventAutoHideAsync();
        }

        // Load all data in parallel
        const loadPromises = [];
        
        if (providerId) {
          loadPromises.push(
            Promise.allSettled([
              dispatch(fetchTodaysMenu(providerId)),
              dispatch(fetchMealCutoffTimes(providerId)),
              dispatch(fetchProviderPreferences(providerId))
            ])
          );
        }

        if (customerId && token) {
          loadPromises.push(
            Promise.allSettled([
              dispatch(fetchResponseHistory({ customerId })),
              dispatch(fetchBillPreview({ customerId }))
            ])
          );
        }

        // Execute all data loading
        await Promise.all(loadPromises);
        
        // Hide splash screen after short delay for smooth transition
        setTimeout(async () => {
          await SplashScreen.hideAsync();
          setShowSplash(false);
          setIsReady(true);
        }, 300);
        
      } catch (error) {
        console.error('Dashboard initialization error:', error);
        // Hide splash screen even if there's an error
        await SplashScreen.hideAsync();
        setShowSplash(false);
        setIsReady(true);
      }
    };

    initializeDashboard();
  }, [providerId, customerId, token]);

  // Setup socket connections
  useEffect(() => {
    if (!customerId || socketConnected) return;

    const setupSocket = () => {
      try {
        joinSocketRoom(customerId);
        joinBillRoom(customerId);
        setupNotificationListeners(router);
        setSocketConnected(true);
      } catch (error) {
        console.error('Socket setup error:', error);
      }
    };
    
    if (isCriticalDataLoaded) {
      setupSocket();
    }
    
    return () => {
      // Cleanup if needed
    };
  }, [customerId, isCriticalDataLoaded, socketConnected]);

  // Sort menu when data changes
  useEffect(() => {
    if (todaysMenu && todaysMenu.length > 0) {
      setSortedMenu(sortCategories([...todaysMenu]));
    } else if (menuData?.items && menuData.items.length > 0) {
      setSortedMenu(sortCategories([...menuData.items]));
    } else {
      setSortedMenu([]);
    }
  }, [todaysMenu, menuData]);

  // Slogan carousel effect
  useEffect(() => {
    if (!isCriticalDataLoaded) return;
    
    const interval = setInterval(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => {
        setCurrentSloganIndex((prevIndex) => 
          prevIndex === SLOGANS.length - 1 ? 0 : prevIndex + 1
        );
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }).start();
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [fadeAnim, isCriticalDataLoaded]);

  const handleMenuPress = useCallback(() => {
    if (!canRespond && !todaysResponse) {
      Alert.alert(
        "Response Time Expired",
        `You can no longer respond to today's ${menuMealType} menu. ${reason || "Response time has ended."}`,
        [{ text: "OK" }]
      );
    } else {
      router.push("/response");
    }
  }, [canRespond, todaysResponse, menuMealType, reason, router]);

  const handleBillPress = useCallback(() => {
    router.push("/billing");
  }, [router]);

  const handleViewDetailsPress = useCallback(() => {
    router.push("/response");
  }, [router]);

  const handleQuickResponse = useCallback((response: 'yes' | 'no') => {
    if (!canRespond) {
      Alert.alert(
        "Response Time Expired",
        `You can no longer respond to today's ${menuMealType} menu. ${reason || "Response time has ended."}`,
        [{ text: "OK" }]
      );
      return;
    }

    if (!customerId) {
      Alert.alert("Error", "Customer not logged in");
      return;
    }

    Alert.alert(
      `Response: ${response === 'yes' ? 'Yes' : 'No'}`,
      `You have selected ${response === 'yes' ? 'Yes' : 'No'} for ${menuMealType}.`,
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Confirm",
          onPress: () => {
            dispatch(
              sendTiffinResponse({
                customerId: customerId,
                menuDate: new Date().toISOString().split('T')[0],
                status: response,
                mealType: menuMealType,
                source: 'quick',
              })
            )
            .unwrap()
            .then(() => {
              dispatch(fetchResponseHistory({ customerId }));
              dispatch(fetchBillPreview({ customerId }));
              
              Alert.alert(
                "Success", 
                `Your ${menuMealType} response has been recorded as ${response === 'yes' ? 'Yes' : 'No'}`
              );
            })
            .catch((error) => {
              Alert.alert("Error", "Failed to send response. Please try again.");
            });
          }
        }
      ]
    );
  }, [canRespond, customerId, menuMealType, reason, dispatch]);

  const renderBillSummary = useMemo(() => {
    // Show loading state for bill
    if (billingLoading || preferencesLoading) {
      return null; // Don't show bill card while loading
    }

    // Don't show anything if no bill data
    if (!monthlyBill) {
      return null;
    }

    // Extract bill data
    const isPreview = monthlyBill.preview || false;
    const billingData = monthlyBill;

    // Safely extract values with proper fallbacks
    const lunchCount = mealPreferences.servesLunch ? Number(
      billingData.lunchCount || 
      billingData.mealTypeBreakdown?.lunch || 
      billingData.billing?.breakdown?.lunch?.count || 
      0
    ) : 0;
    
    const dinnerCount = mealPreferences.servesDinner ? Number(
      billingData.dinnerCount || 
      billingData.mealTypeBreakdown?.dinner || 
      billingData.billing?.breakdown?.dinner?.count || 
      0
    ) : 0;
    
    const totalTiffins = lunchCount + dinnerCount;

    // Extract special counts and amounts
    const specialLunchCount = billingData.specialLunchCount || 0;
    const specialDinnerCount = billingData.specialDinnerCount || 0;
    const lunchAmount = billingData.lunchAmount || 0;
    const dinnerAmount = billingData.dinnerAmount || 0;
    const specialLunchAmount = billingData.specialLunchAmount || 0;
    const specialDinnerAmount = billingData.specialDinnerAmount || 0;

    // Calculate total amount
    let calculatedTotal = 0;
    
    if (mealPreferences.servesOnlyLunch) {
      calculatedTotal = lunchAmount || (lunchCount * (mealPreferences.lunchPrice || billingData.ratePerTiffin || 0));
    } else if (mealPreferences.servesOnlyDinner) {
      calculatedTotal = dinnerAmount || (dinnerCount * (mealPreferences.dinnerPrice || billingData.ratePerTiffin || 0));
    } else if (mealPreferences.servesBoth) {
      calculatedTotal = (lunchAmount || (lunchCount * (mealPreferences.lunchPrice || billingData.ratePerTiffin || 0))) + 
                       (dinnerAmount || (dinnerCount * (mealPreferences.dinnerPrice || billingData.ratePerTiffin || 0)));
    } else {
      calculatedTotal = Number(
        billingData.totalAmount || 
        billingData.billing?.totalAmount || 
        0
      );
    }

    const estimatedTotal = calculatedTotal;
    const paidAmount = Number(billingData.paidAmount || 0);
    const remainingAmount = Number(billingData.remainingAmount || Math.max(0, estimatedTotal - paidAmount));

    // Determine card state
    const hasData = totalTiffins > 0 || estimatedTotal > 0;
    const isFullyPaid = billingData.isFullyPaid || remainingAmount <= 0;

    if (!hasData) {
      return null; // Don't show empty bill card
    }

    return (
      <TouchableOpacity style={styles.billCard} onPress={handleBillPress}>
        <View style={styles.billHeader}>
          <View style={styles.billTitleContainer}>
            <Ionicons 
              name={isFullyPaid ? "checkmark-circle-outline" : "receipt-outline"} 
              size={20} 
              color={isFullyPaid ? "#10B981" : "#FF3B30"} 
            />
            <Text weight="bold" style={styles.billTitle}>
              {isPreview ? 'Bill Preview' : 'Current Bill'}
              {isFullyPaid && (
                <Text weight="bold" style={styles.paidBadge}> • Paid</Text>
              )}
            </Text>
          </View>
          {mealPreferences.servesOnlyLunch && (
            <View style={styles.mealTypeBadge}>
              <Text weight="bold" style={styles.mealTypeBadgeText}>Lunch Only</Text>
            </View>
          )}
          {mealPreferences.servesOnlyDinner && (
            <View style={styles.mealTypeBadge}>
              <Text weight="bold" style={styles.mealTypeBadgeText}>Dinner Only</Text>
            </View>
          )}
        </View>

        {/* Meal Counts */}
        <View style={styles.mealCountsRow}>
          {mealPreferences.servesLunch && (
            <View style={styles.mealCountItem}>
              <View style={styles.mealCountContent}>
                <View style={[styles.mealIcon, styles.lunchIcon]}>
                  <Ionicons name="sunny-outline" size={20} color="#F59E0B" />
                </View>
                <View style={styles.mealCountText}>
                  <Text weight="bold" style={styles.mealCountNumber}>{lunchCount}</Text>
                  <Text weight="bold" style={styles.mealCountLabel}>Lunch</Text>
                </View>
              </View>
            </View>
          )}

          {mealPreferences.servesDinner && (
            <View style={styles.mealCountItem}>
              <View style={styles.mealCountContent}>
                <View style={[styles.mealIcon, styles.dinnerIcon]}>
                  <Ionicons name="moon-outline" size={20} color="#8B5CF6" />
                </View>
                <View style={styles.mealCountText}>
                  <Text weight="bold" style={styles.mealCountNumber}>{dinnerCount}</Text>
                  <Text weight="bold" style={styles.mealCountLabel}>Dinner</Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.mealCountItem}>
            <View style={styles.mealCountContent}>
              <View style={[styles.mealIcon, styles.totalIcon]}>
                <Ionicons name="fast-food-outline" size={20} color="#FF3B30" />
              </View>
              <View style={styles.mealCountText}>
                <Text weight="bold" style={styles.mealCountNumber}>{totalTiffins}</Text>
                  <Text weight="bold" style={styles.mealCountLabel}>Total</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Amount Breakdown */}
        {(lunchAmount > 0 || dinnerAmount > 0) && (
          <View style={styles.breakdownSection}>
            {mealPreferences.servesLunch && lunchAmount > 0 && (
              <View style={styles.breakdownRow}>
                <Text weight="bold" style={styles.breakdownLabel}>Lunch Amount:</Text>
                <Text weight="bold" style={styles.breakdownAmount}>₹{lunchAmount}</Text>
              </View>
            )}
            {mealPreferences.servesDinner && dinnerAmount > 0 && (
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Dinner Amount:</Text>
                <Text style={styles.breakdownAmount}>₹{dinnerAmount}</Text>
              </View>
            )}
            {(specialLunchAmount > 0 || specialDinnerAmount > 0) && (
              <View style={styles.breakdownRow}>
                <Text weight="bold" style={styles.breakdownLabel}>Special Meals:</Text>
                <Text weight="bold" style={styles.breakdownAmount}>
                  ₹{specialLunchAmount + specialDinnerAmount}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Amount Summary */}
        <View style={[
          styles.estimatedSection,
          isFullyPaid && styles.paidSection
        ]}>
          <View style={styles.estimatedAmountContainer}>
            <View style={styles.amountTextContainer}>
              <Text weight="bold" style={styles.estimatedTitle}>
                {isPreview ? 'Estimated Amount' : 'Current Amount'}
              </Text>
              {(mealPreferences.servesOnlyLunch || mealPreferences.servesOnlyDinner) && (
                <Text weight="bold" style={styles.pricingNote}>
                  Based on {mealPreferences.servesOnlyLunch ? 'lunch' : 'dinner'} rate
                </Text>
              )}
              {(specialLunchCount > 0 || specialDinnerCount > 0) && (
                <Text weight="bold" style={styles.specialPricingNote}>
                  Includes special priced meals
                </Text>
              )}
            </View>
            <View style={styles.amountValueContainer}>
              <Text weight="bold" style={[
                styles.estimatedAmount,
                isFullyPaid && styles.paidAmount
              ]}>
                ₹{estimatedTotal}
              </Text>
              {!isFullyPaid && paidAmount > 0 && (
                <View style={styles.paymentStatus}>
                  <Text weight="bold" style={styles.paidText}>Paid: ₹{paidAmount}</Text>
                  <Text weight="bold" style={styles.remainingText}>Due: ₹{remainingAmount}</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  }, [billingLoading, preferencesLoading, monthlyBill, mealPreferences, handleBillPress]);

  // Render pricing badge
  const renderPricingBadge = useMemo(() => {
    if (!pricingInfo || pricingInfo.price === 0) return null;

    return (
      <View style={styles.priceWrapper}>
        {pricingInfo.isSpecial ? (
          <View style={styles.specialPricing}>
            <Text style={styles.priceText}>₹{pricingInfo.price}</Text>
            {/* <Text style={styles.originalPrice}>₹{pricingInfo.originalPrice}</Text> */}
            <View style={styles.discountBadge}>
              <Text weight="bold" style={styles.discountText}>Special</Text>
            </View>
          </View>
        ) : (
          <Text weight="bold" style={styles.priceText}>₹{pricingInfo.price}</Text>
        )}
      </View>
    );
  }, [pricingInfo]);

  // Render response confirmation card
  const renderResponseConfirmation = useMemo(() => {
    if (!todaysResponse) return null;

    const isAccepted = todaysResponse === 'yes';
    
    return (
      <View style={[
        styles.responseConfirmationCard,
        isAccepted ? styles.acceptedCard : styles.declinedCard
      ]}>
        <View style={styles.responseConfirmationHeader}>
          <View style={styles.responseStatus}>
            <Ionicons 
              name={isAccepted ? "checkmark-circle" : "close-circle"} 
              size={20} 
              color={isAccepted ? "#10B981" : "#EF4444"} 
            />
            <Text weight="bold" style={styles.responseConfirmationTitle}>
              You {isAccepted ? 'accepted' : 'declined'} {menuMealType}
            </Text>
          </View>
        </View>
        
        {!canRespond && (
          <Text weight="bold" style={styles.responseLockedText}>
            Response time for {menuMealType} has ended. You can no longer modify your response.
          </Text>
        )}
      </View>
    );
  }, [todaysResponse, menuMealType, canRespond]);

  // Render response buttons
  const renderResponseButtons = useMemo(() => {
    if (todaysResponse) return null;

    return (
      <View style={styles.responseButtonsContainer}>
        <TouchableOpacity
          style={[
            styles.responseButton,
            styles.yesButton,
            (!canRespond || sortedMenu.length === 0) && styles.responseButtonDisabled
          ]}
          onPress={() => handleQuickResponse('yes')}
          disabled={!canRespond || sortedMenu.length === 0}
        >
          <Text weight="bold" style={[styles.responseButtonText, styles.yesButtonText]}>Accept</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.responseButton,
            styles.noButton,
            (!canRespond || sortedMenu.length === 0) && styles.responseButtonDisabled
          ]}
          onPress={() => handleQuickResponse('no')}
          disabled={!canRespond || sortedMenu.length === 0}
        >
          <Text weight="bold" style={[styles.responseButtonText, styles.noButtonText]}>Decline</Text>
        </TouchableOpacity>
      </View>
    );
  }, [todaysResponse, canRespond, sortedMenu.length, handleQuickResponse]);

  // Show full loading screen only during initial splash
  if (showSplash || !isReady) {
    return <DashboardLoading title="Loading your dashboard..." showHeader={true} />;
  }

  // Show error state if critical data fails
  if (error && !menuLoading) {
    return (
      <View style={styles.errorContainer}>
        <Text weight="bold" style={styles.errorText}>⚠️ {error}</Text>
        <TouchableOpacity 
          style={styles.retryButton}
          onPress={() => providerId && dispatch(fetchTodaysMenu(providerId))}
        >
          <Text weight="bold" style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      /> */}

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={styles.scrollContentContainer}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={true}
        initialNumToRender={3}
        maxToRenderPerBatch={5}
        windowSize={5}
      >
        {/* Welcome Header - Always visible */}
      <View style={styles.welcomeCard}>
        <View style={styles.welcomeHeader}>
          <View style={styles.welcomeTextContainer}>
            <Text weight="bold" style={styles.welcomeSubtitle}>
              {new Date().toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </Text>
            {/* Add greeting text if needed */}
            <Text weight="bold" style={styles.welcomeGreeting}>
              Welcome back!
            </Text>
          </View>
          <View style={styles.lottieContainer}>
            <LottieView
              source={require('../assets/gif/Cooking.json')}
              autoPlay
              loop
              style={styles.lottieAnimation}
              hardwareAccelerationEnabled
            />
          </View>
        </View>
      </View>
        {/* Quick Stats Row - Show skeleton while loading */}
        {responseLoading ? (
          <DashboardStatsSkeleton />
        ) : (
          <View style={styles.quickStatsRow}>
            <QuickStatItem 
              number={monthlyStats.totalDays || 0} 
              label="Days" 
              imageSource={require('../assets/images/calendar.webp')} 
            />
            <QuickStatItem 
              number={monthlyStats.yesCount || 0} 
              label="Accept" 
              imageSource={require('../assets/images/accept2.webp')} 
            />
            <QuickStatItem 
              number={monthlyStats.noCount || 0} 
              label="Declined" 
              imageSource={require('../assets/images/cancel.webp')} 
            />
            <QuickStatItem 
              number={monthlyStats.totalDays - (monthlyStats.yesCount + monthlyStats.noCount) || 0} 
              label="Pending" 
              imageSource={require('../assets/images/pending4.webp')} 
            />
          </View>
        )}

        {/* Menu Card - Show skeleton while loading */}
        <View style={styles.menuCardWrapper}>
          {menuLoading ? (
            <MenuCardSkeleton />
          ) : (
            <TouchableOpacity 
              style={styles.mainCard}
              onPress={handleMenuPress}
              activeOpacity={0.9}
            >
              {/* Card Header */}
              <View style={styles.cardHeader}>
                <View style={styles.headerLeft}>
                  <Ionicons name="restaurant" size={24} color="#FF3B30" />
                  <View style={styles.headerCenter}>
                    <Text weight="extraBold" style={styles.headerTitle}>
                      {menuData?.menuName || "Today's Menu"}
                    </Text>
                    {menuMealType && (
                      <View style={[
                        styles.mealTypeBadgeSmall,
                        menuMealType === 'lunch' ? styles.lunchBadge : styles.dinnerBadge
                      ]}>
                        <Ionicons 
                          name={menuMealType === 'lunch' ? "sunny-outline" : "moon-outline"} 
                          size={12} 
                          color="#fff" 
                        />
                        <Text weight="bold" style={styles.mealTypeBadgeTextSmall}>
                          {menuMealType.charAt(0).toUpperCase() + menuMealType.slice(1)}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
                
                {/* Price badge */}
                {renderPricingBadge}
              </View>
              
              {/* Timer Badge */}
              {sortedMenu.length > 0 && isActive && canRespond && (
                <View style={styles.timerOverlayBadge}>
                  <Ionicons name="time-outline" size={14} color="#fff" />
                  <Text weight="bold" style={styles.timerText}>{formattedTime}</Text>
                </View>
              )}
              
              {/* Menu Content */}
              {sortedMenu.length === 0 ? (
                <View style={styles.emptyMenu}>
                  <Ionicons name="fast-food-outline" size={48} color="#D1D5DB" />
                  <Text weight="bold" style={styles.emptyMenuTitle}>No Menu Available</Text>
                  <Text weight="bold" style={styles.emptyMenuText}>
                    Today's {menuMealType} menu hasn't been sent yet. Please check back later.
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.compactMenu}>
                    {sortedMenu.slice(0, 4).map((category, index) => (
                      <MenuItem 
                        key={`${category.categoryId || category.categoryName}-${index}`} 
                        category={category} 
                        index={index} 
                      />
                    ))}
                    
                    {sortedMenu.length > 3 && (
                      <TouchableOpacity 
                        style={styles.viewDetailsButton}
                        onPress={handleViewDetailsPress}
                      >
                        <Text weight="bold" style={styles.viewDetailsText}>View Details</Text>
                        <Ionicons name="chevron-forward" size={16} color="#FF3B30" />
                      </TouchableOpacity>
                    )}
                  </View>

                  {renderResponseConfirmation}
                  {renderResponseButtons}
                </>
              )}

              {menuData?.note && (
                <View style={styles.noteSection}>
                  <Ionicons name="information-circle" size={16} color="#6B7280" />
                  <Text weight="bold" style={styles.noteText}>{menuData.note}</Text>
                </View>
              )}
            </TouchableOpacity>
          )}
        </View>
       
        {/* Bill Summary - Show skeleton while loading */}
        {billingLoading || preferencesLoading ? (
          <BillCardSkeleton />
        ) : (
          renderBillSummary
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>
     
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  // Add skeleton styles
  skeletonLine: {
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  skeletonBox: {
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
  },
  welcomeTitle: {
    fontSize: 24,
    color: '#111827',
    marginTop: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#F3F4F6",
  },
  errorText: {
    color: "#EF4444",
    textAlign: "center",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  scrollContent: {
    flex: 1,
  },
  scrollContentContainer: {
    padding: 16,
    paddingTop:180,
    paddingBottom: 100,
  },
  welcomeCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingRight: 10,
    paddingLeft: 10,
    marginBottom: 12,
    marginTop: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  welcomeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical:10,
  },
  lottieContainer: {
    width: 180,
    height: 180,
    marginLeft: 'auto',
    marginTop: -75,
  },
  lottieAnimation: {
    width: '100%',
    height: '100%',
  },
  welcomeTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  quickStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 13,
    gap: 12,
  },
  quickStat: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    width: (width - 44) / 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  statContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 80,
  },
  textContent: {
    flex: 1,
    alignItems: 'flex-start',
    marginBottom: 40,
  },
  imageContent: {
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickStatNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginVertical: 5,
  },
  quickStatLabel: {
    fontSize: 15,
    color: '#666',
    fontWeight: '500',
  },
  sideImage: {
    width: 110,
    top: 23,
    left: 20,
    height: 110,
    opacity: 0.8,
  },
  billCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  billHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  billTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  billTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  mealTypeBadge: {
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  mealTypeBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  mealTypeBadgeSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 4,
    alignSelf: 'flex-start',
    gap: 3,
  },
  lunchBadge: {
    backgroundColor: '#F59E0B',
  },
  dinnerBadge: {
    backgroundColor: '#8B5CF6',
  },
  mealTypeBadgeTextSmall: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
    gap: 4,
  },
  timerText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  breakdownSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  breakdownLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  breakdownAmount: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '600',
  },
  specialPricingNote: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
    fontStyle: 'italic',
  },
  noDataContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noDataText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
    textAlign: 'center',
  },
  noDataSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  paidBadge: {
    color: '#10B981',
    fontSize: 14,
    fontWeight: '600',
  },
  paidSection: {
    backgroundColor: '#F0FDF4',
  },
  amountTextContainer: {
    flex: 1,
  },
  amountValueContainer: {
    alignItems: 'flex-end',
  },
  paidAmount: {
    color: '#10B981',
  },
  pricingNote: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  paymentStatus: {
    marginTop: 8,
    alignItems: 'flex-end',
  },
  paidText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '500',
  },
  remainingText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '500',
    marginTop: 2,
  },
  mealCountsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 12,
  },
  mealCountItem: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  mealCountContent: {
    alignItems: 'center',
  },
  mealIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  lunchIcon: {
    backgroundColor: '#FEF3C7',
  },
  dinnerIcon: {
    backgroundColor: '#EDE9FE',
  },
  totalIcon: {
    backgroundColor: '#FFE4E6',
  },
  mealCountText: {
    alignItems: 'center',
  },
  mealCountNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  mealCountLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  estimatedSection: {
    backgroundColor: '#FFF7ED',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  estimatedAmountContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  estimatedTitle: {
    fontSize: 18,
    color: '#EA580C',
    fontWeight: '500',
  },
  estimatedAmount: {
    fontSize: 16,
    fontWeight: '500',
    color: '#EA580C',
  },
  billLoadingText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingVertical: 20,
  },
  responseConfirmationCard: {
    margin: 16,
    marginTop: 5,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  acceptedCard: {
    backgroundColor: '#F0FDF4',
    borderColor: '#10B981',
  },
  declinedCard: {
    backgroundColor: '#FEF2F2',
    borderColor: '#EF4444',
  },
  responseConfirmationHeader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  responseStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginLeft: 23,
  },
  responseConfirmationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
    alignContent: 'center',
    justifyContent: 'center',
  },
  responseLockedText: {
    fontSize: 12,
    color: '#EF4444',
    fontStyle: 'italic',
  },
  menuCardWrapper: {
    position: 'relative',
    marginBottom: 20, 
    marginTop:10,
  },
  mainCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 0,
    marginBottom: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'visible',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  timerOverlayBadge: {
    position: 'absolute',
    top: -12,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    gap: 4,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerCenter: {
    marginLeft: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  specialPricing: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  originalPrice: {
    fontSize: 14,
    color: '#999',
    marginLeft: 6,
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    backgroundColor: '#FF3B30',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 6,
  },
  discountText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  emptyMenu: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyMenuTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
    marginBottom: 8,
  },
  emptyMenuText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 20,
  },
  compactMenu: {
    padding: 20,
    paddingBottom: 0,
  },
  compactCategory: {
    marginBottom: 12,
  },
  blurredCategory: {
    opacity: 0.5,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  compactCategoryName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  compactDishes: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
    marginLeft: 24,
  },
  blurredText: {
    color: '#D1D5DB',
  },
  viewDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    marginTop: -6,
    marginBottom: 4,
    gap: 2,
  },
  viewDetailsText: {
    fontSize: 14,
    color: '#FF3B30',
    fontWeight: '600',
  },
  responseButtonsContainer: {
    flexDirection: 'row',
    padding: 20,
    paddingTop: 0,
    gap: 12,
  },
  responseButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  yesButton: {
    backgroundColor: '#c5f0d585',
    borderWidth: 2,
    borderColor: '#237a1fff',
  },
  noButton: {
    backgroundColor: '#ffe4e685',
    borderWidth: 2,
    borderColor: '#ed1d1daf',
  },
  responseButtonDisabled: {
    backgroundColor: '#E5E7EB',
    borderColor: '#D1D5DB',
    borderWidth: 2,
  },
  responseButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  yesButtonText: {
    color: '#0ea92bff',
  },
  noButtonText: {
    color: '#ee0c0cff',
  },
  noteSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    backgroundColor: '#F9FAFB',
    margin: 16,
    marginTop: 0,
    borderRadius: 8,
    gap: 8,
  },
  noteText: {
    flex: 1,
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 18,
  },
  bottomPadding: {
    height: 20,
  },
});

export default Dashboard;