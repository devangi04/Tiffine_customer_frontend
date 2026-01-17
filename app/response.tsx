import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  Dimensions,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../app/store/store';
import { sendTiffinResponse } from '../app/store/slices/customerslice';
import { fetchTodaysMenu } from '../app/store/slices/sentmenuslice';
import { fetchMealCutoffTimes } from '../app/store/slices/responsetimingslice';
import { useRouter } from 'expo-router';
import dayjs from 'dayjs';
import { useCountdownTimer } from '../app/store/slices/usecountdowntimer';
import { CheckCircle, XCircle, Edit3 } from 'lucide-react-native';
import { Text } from '@/components/ui/ztext';
const { width } = Dimensions.get('window');
import { DashboardLoading ,DashboardInlineLoading} from '@/components/loading';

const TiffinResponseScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();

  const { currentCustomer, responseLoading, responseHistory } = useSelector(
    (state: RootState) => state.customer
  );

  const { todaysMenu, loading: menuLoading, error: menuError, menuData } = useSelector(
    (state: RootState) => state.menu
  );

  // Determine meal type from menu data
  const menuMealType = menuData?.mealType || 'lunch';

  // Use the correct meal type for countdown timer
  const {
    formattedTime,
    canRespond,
    reason,
    isActive,
    isLoading: countdownLoading,
  } = useCountdownTimer(menuMealType);

  const [selectedResponse, setSelectedResponse] = useState<{
    lunch: 'yes' | 'no' | null;
    dinner: 'yes' | 'no' | null;
  }>({
    lunch: null,
    dinner: null
  });

  // Get today's date in the same format as your backend
  const today = dayjs().format('YYYY-MM-DD');

  // Get today's responses from responseHistory
  const getTodaysResponses = () => {
    if (!responseHistory || !Array.isArray(responseHistory)) {
      return { lunch: null, dinner: null };
    }
    
    const todayResponses = responseHistory.filter(response => {
      try {
        const responseDate = dayjs(response.createdAt).format('YYYY-MM-DD');
        return responseDate === today;
      } catch (error) {
        return false;
      }
    });

    const lunchResponse = todayResponses.find(r => r.mealType === 'lunch');
    const dinnerResponse = todayResponses.find(r => r.mealType === 'dinner');

    return {
      lunch: lunchResponse ? lunchResponse.status : null,
      dinner: dinnerResponse ? dinnerResponse.status : null
    };
  };

  const todaysResponses = getTodaysResponses();

  useEffect(() => {
    if (currentCustomer?.providerId) {
      dispatch(fetchTodaysMenu(currentCustomer.providerId));
      dispatch(fetchMealCutoffTimes(currentCustomer.providerId));
    }
  }, [currentCustomer]);

  // Initialize responses based on today's responses from history
  useEffect(() => {
    setSelectedResponse({
      lunch: todaysResponses.lunch,
      dinner: todaysResponses.dinner
    });
  }, [responseHistory, today]);

  // Check if user has responded for current meal type
  const hasRespondedForCurrentMeal = selectedResponse[menuMealType] !== null;

  // Handle response
  const handleResponse = (status: 'yes' | 'no') => {
    if (!currentCustomer?._id) {
      Alert.alert('Error', 'Customer not logged in');
      return;
    }

    if (!canRespond) {
      Alert.alert(
        "Response Time Expired",
        `You can no longer respond to today's ${menuMealType} menu. ${reason || "Response time has ended."}`,
        [{ text: "OK" }]
      );
      return;
    }

    // Update local state immediately for better UX
    setSelectedResponse(prev => ({
      ...prev,
      [menuMealType]: status
    }));

    dispatch(
      sendTiffinResponse({
        customerId: currentCustomer._id,
        menuDate: today,
        status,
        mealType: menuMealType,
        source: 'manual',
      })
    )
      .unwrap()
      .then(() => {
        // Success alert
        Alert.alert(
          'Success', 
          `Your ${menuMealType} response '${status}' has been recorded successfully!`
        );
      })
      .catch((err) => {
        // Revert local state on error
        setSelectedResponse(prev => ({
          ...prev,
          [menuMealType]: todaysResponses[menuMealType]
        }));
        Alert.alert('Error', err || 'Failed to send response');
      });
  };

  // Handle edit response
  const handleEditResponse = () => {
    setSelectedResponse(prev => ({
      ...prev,
      [menuMealType]: null
    }));
  };

  if (menuLoading) {
    return (
      <DashboardLoading 
        title="Loading today's menu..."
        subtitle="Getting your response options ready"
      />
    );
  }

  // Check if menu is available
  const isMenuAvailable = todaysMenu.length > 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView 
        style={styles.scrollContent}
        contentContainerStyle={styles.scrollContentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Only show response section if menu is available */}
        {isMenuAvailable && (
          <View style={styles.responseSection}>
            <View style={styles.responseHeader}>
              <Text weight="bold" style={styles.responseTitle}>
                Will you have {menuMealType} tiffin today?
              </Text>
            </View>

            {/* Conditional Rendering: Show response buttons OR response card */}
            {!hasRespondedForCurrentMeal ? (
              /* Response Buttons - Show when no response made and menu is available */
              <View style={styles.compactResponseContainer}>
                <TouchableOpacity
                  style={[
                    styles.compactResponseButton,
                    styles.compactYesButton,
                    (!canRespond || !isMenuAvailable) && styles.responseButtonDisabled
                  ]}
                  onPress={() => handleResponse('yes')}
                  disabled={responseLoading || !canRespond || !isMenuAvailable}
                  activeOpacity={0.8}
                >
                  {responseLoading && selectedResponse[menuMealType] === 'yes' ? (
                    <DashboardInlineLoading title="Sending..." />
                  ) : (
                    <>
                      <CheckCircle 
                        size={22} 
                        color={!canRespond || !isMenuAvailable ? '#9CA3AF' : '#10B981'} 
                      />
                      <Text weight="bold" style={[
                        styles.compactButtonText,
                        (!canRespond || !isMenuAvailable) && styles.buttonTextDisabled
                      ]}>
                        Yes
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.compactResponseButton,
                    styles.compactNoButton,
                    (!canRespond || !isMenuAvailable) && styles.responseButtonDisabled
                  ]}
                  onPress={() => handleResponse('no')}
                  disabled={responseLoading || !canRespond || !isMenuAvailable}
                  activeOpacity={0.8}
                >
                  {responseLoading && selectedResponse[menuMealType] === 'no' ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <XCircle 
                        size={22} 
                        color={!canRespond || !isMenuAvailable ? '#9CA3AF' : '#EF4444'} 
                      />
                      <Text weight="bold" style={[
                        styles.compactButtonText,
                        (!canRespond || !isMenuAvailable) && styles.buttonTextDisabled
                      ]}>
                        No
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              /* Response Card - Show after response is made */
              <View style={styles.responseCardContainer}>
                <View style={[
                  styles.historyCard,
                  selectedResponse[menuMealType] === 'yes' 
                    ? styles.responseCardYes 
                    : styles.responseCardNo
                ]}>
                  <View style={styles.historyHeader}>
                    <View style={styles.historyTitleContainer}>
                      {selectedResponse[menuMealType] === 'yes' ? (
                        <CheckCircle size={16} color="#10B981" />
                      ) : (
                        <XCircle size={16} color="#EF4444" />
                      )}
                      <Text weight="bold" style={styles.historyTitle}>
                        {menuMealType.charAt(0).toUpperCase() + menuMealType.slice(1)} Response
                      </Text>
                    </View>
                    
                    {/* Edit Button - Only show when responses are allowed and menu is available */}
                    {canRespond && isMenuAvailable && (
                      <TouchableOpacity
                        onPress={handleEditResponse}
                        style={styles.editButton}
                      >
                        <Edit3 size={16} color="#f9f8f8ff" />
                        <Text weight="bold" style={styles.editButtonText}>Edit</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  
                  <View style={styles.historyStatus}>
                    <Text weight="bold" style={[
                      styles.historyStatusText,
                      selectedResponse[menuMealType] === 'yes' ? styles.historyStatusYes : styles.historyStatusNo
                    ]}>
                      {selectedResponse[menuMealType] === 'yes' ? 'Enjoy your meal! 🍽️' : 'Skipping this meal'}
                    </Text>
                    <Text weight="bold" style={styles.historyText}>
                      You've chosen {selectedResponse[menuMealType]} for {menuMealType}. 
                      {canRespond && isMenuAvailable ? ' Tap the edit icon to change your response.' : ' Response has been saved.'}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Timer Status - Only show if menu is available */}
            {isMenuAvailable && (
              canRespond ? (
                <View style={styles.infoBanner}>
                  <Text weight="bold" style={styles.infoIcon}>⏰</Text>
                  <Text weight="bold" style={styles.infoText}>
                    Time remaining: {formattedTime}
                  </Text>
                </View>
              ) : (
                <View style={styles.expiredBanner}>
                  <Text weight="bold" style={styles.expiredIcon}>⏰</Text>
                  <Text weight="bold" style={styles.expiredText}>
                    {reason || "Response time for this meal has ended."}
                  </Text>
                </View>
              )
            )}
          </View>
        )}

        {/* Menu Display Section */}
        {!isMenuAvailable ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Text weight="bold" style={styles.emptyIcon}>🍱</Text>
            </View>
            <Text weight="bold" style={styles.emptyTitle}>No Menu Yet</Text>
            <Text weight="bold" style={styles.emptyText}>
              The chef is still preparing today's {menuMealType} menu. Check back soon!
            </Text>
          </View>
        ) : (
          <View style={styles.menuCardContainer}>
            {canRespond && (
              <View style={styles.liveBadgeContainer}>
                <View style={styles.liveBadge}>
                  <View style={styles.liveDot} />
                  <Text weight="bold" style={styles.liveText}>LIVE • {formattedTime}</Text>
                </View>
              </View>
            )}

            {!canRespond && (
              <View style={styles.expiredBadgeContainer}>
                <View style={styles.expiredBadge}>
                  <Text weight="bold" style={styles.expiredBadgeText}>RESPONSES CLOSED</Text>
                </View>
              </View>
            )}
            
            <View style={styles.menuCard}>
              <View style={styles.menuHeader}>
                <View style={styles.menuTitleContainer}>
                  <Text weight="bold" style={styles.menuName}>Today's {menuMealType.charAt(0).toUpperCase() + menuMealType.slice(1)} Menu</Text>
                  <Text weight="bold" style={styles.menuDate}>
                    {dayjs().format('dddd, MMMM D')}
                  </Text>
                </View>
              </View>
              
              <View style={styles.menuItemsContainer}>
                {todaysMenu.map((category, index) => (
                  <View key={category.categoryId || index}>
                    <View style={styles.menuItemRow}>
                      <Text weight="bold" style={styles.menuItemCategory}>
                        {category.categoryName.toUpperCase()}:
                      </Text>
                      <View style={styles.dishContainer}>
                        <Text weight="bold" style={styles.dishNames} numberOfLines={3}>
                          {category.dishes
                            .map(dish => dish.description ? `${dish.dishName} (${dish.description})` : dish.dishName)
                            .join(', ')}
                        </Text>
                      </View>
                    </View>

                    {index < todaysMenu.length - 1 && (
                      <View style={styles.menuItemDivider} />
                    )}
                  </View>
                ))}
              </View>

              {todaysMenu.some(category => category.dishes.some(dish => dish.description)) && (
                <View style={styles.specialNotes}>
                  <Text style={styles.specialNotesText}>
                    📝 Includes special preparations and fresh ingredients
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {menuError && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.errorText}>{menuError}</Text>
          </View>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(248, 250, 252, 0.9)',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#ec1111ff',
    fontWeight: '600',
  },
  scrollContent: {
    flex: 1,
  },
  scrollContentContainer: {
    padding: 16,
    paddingTop: 150,
    paddingBottom: 100,
  },
  // Response Section
  responseSection: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.5)',
  },
  responseHeader: {
    marginBottom: 16,
    alignItems: 'center',
  },
  responseTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 4,
  },
  responseSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  subtitleActive: {
    color: '#0C831F',
  },
  subtitleExpired: {
    color: '#EF4444',
  },
  compactResponseContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  compactResponseButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#fff',
    position: 'relative',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    gap: 8,
    minHeight: 54,
  },
  responseButtonDisabled: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
  },
  compactYesButton: {
    borderColor: '#E5E7EB',
  },
  compactNoButton: {
    borderColor: '#E5E7EB',
  },
  compactButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  buttonTextDisabled: {
    color: '#9CA3AF',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    padding: 14,
    borderRadius: 14,
  },
  infoIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#1E40AF',
    lineHeight: 18,
    fontWeight: '500',
  },
  expiredBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 14,
    borderRadius: 14,
    borderLeftWidth: 3,
    borderLeftColor: '#EF4444',
  },
  expiredIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  expiredText: {
    flex: 1,
    fontSize: 13,
    color: '#DC2626',
    lineHeight: 18,
    fontWeight: '500',
  },
  // Response Card
  responseCardContainer: {
    marginBottom: 16,
  },
  historyCard: {
    backgroundColor: '#fff',
    padding: 18,
    borderRadius: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  responseCardYes: {
    borderLeftColor: '#10B981',
  },
  responseCardNo: {
    borderLeftColor: '#EF4444',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  historyTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
  },
  editButton: {
    flexDirection: 'row',
    borderTopLeftRadius: 20, 
    borderBottomLeftRadius:20,
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#ec1515ff',
    gap: 4,
  },
  editButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fbf9f9ff',
  },
  historyStatus: {
    gap: 2,
  },
  historyStatusText: {
    fontSize: 14,
    fontWeight: '700',
  },
  historyStatusYes: {
    color: '#10B981',
  },
  historyStatusNo: {
    color: '#EF4444',
  },
  historyText: {
    fontSize: 13,
    color: '#6B7280',
  },
  // Menu Card
  menuCardContainer: {
    marginBottom: 20,
    position: 'relative',
  },
  liveBadgeContainer: {
    position: 'absolute',
    top: -12,
    right: 20,
    zIndex: 10,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'red',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  expiredBadgeContainer: {
    position: 'absolute',
    top: -12,
    right: 20,
    zIndex: 10,
  },
  expiredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF4444',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  expiredBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
    marginRight: 6,
  },
  liveText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  menuCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.5)',
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  menuTitleContainer: {
    flex: 1,
    marginRight: 8,
  },
  menuName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  menuDate: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  menuItemsContainer: {
    marginBottom: 8,
  },
  menuItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 12,
  },
  menuItemCategory: {
    color:'#0e0d0dff',
    fontSize: 15,
    flex: 1,
    textAlign: 'left',
  },
  dishContainer: {
    flex: 2,
    textAlign: 'right',
  },
  dishNames: {
    fontSize: 14,
    color: '#0a0a0aff',
    fontWeight: '500',
    lineHeight: 20,
    marginBottom: 4,
  },
  menuItemDivider: {
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    marginHorizontal: 8,
  },
  specialNotes: {
    marginTop: 12,
    padding: 12,
    backgroundColor: 'rgba(12, 131, 31, 0.05)',
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#0C831F',
  },
  specialNotesText: {
    fontSize: 13,
    color: '#64748B',
    fontStyle: 'italic',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    padding: 16,
    borderRadius: 16,
    marginTop: 16,
  },
  errorIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: '#991B1B',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    backgroundColor: '#f8fafc',
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 3,
    borderColor: '#e2e8f0',
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '500',
  },
  bottomPadding: {
    height: 10,
  },
});

export default TiffinResponseScreen;