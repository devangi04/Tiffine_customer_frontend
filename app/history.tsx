import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Dimensions,
  Animated,
  RefreshControl,
  Platform,
  StatusBar,
  Pressable,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../app/store/store';
import { fetchResponseHistory, resetResponseHistory } from '../app/store/slices/customerslice';
import { fetchMenuByDate } from '../app/store/slices/sentmenuslice';
import dayjs from 'dayjs';
import { LinearGradient } from 'expo-linear-gradient';
import { Smartphone, Laptop, MessageCircle, X, Utensils, Clock, Send } from 'lucide-react-native';
import { Text } from '@/components/ui/ztext';
const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');
import { DashboardLoading, DashboardCardLoading } from '@/components/loading';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';

export default function HistoryScreen({ }: any) {
  const dispatch = useDispatch<AppDispatch>();
  const { 
    currentCustomer, 
    responseHistory, 
    responseLoading,
    responseHistoryPagination,
    providerPreferences 
  } = useSelector((state: RootState) => state.customer);

  const { menuData, loading: menuLoading } = useSelector(
    (state: RootState) => state.menu
  );

  const [selectedResponse, setSelectedResponse] = useState<any>(null);
  const [selectedMealType, setSelectedMealType] = useState<'all' | 'lunch' | 'dinner'>('all');
  const [refreshing, setRefreshing] = useState(false);
  
  // Instagram-style modal state
  const [isOverlayVisible, setIsOverlayVisible] = useState(false);
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.8)).current;

  const insets = useSafeAreaInsets();

  // Get provider meal service preferences
  const servesLunch = providerPreferences?.mealService?.lunch?.enabled || false;
  const servesDinner = providerPreferences?.mealService?.dinner?.enabled || false;
  const servesOnlyLunch = servesLunch && !servesDinner;
  const servesOnlyDinner = !servesLunch && servesDinner;

  // Filter available meal types based on provider preferences
  const getAvailableMealTypes = () => {
    const types = ['all' as const];
    if (servesLunch) types.push('lunch' as const);
    if (servesDinner) types.push('dinner' as const);
    return types;
  };

  const availableMealTypes = getAvailableMealTypes();

  // Initial load - only once when screen mounts
  useEffect(() => {
    if (currentCustomer?._id && (!responseHistory || responseHistory.length === 0)) {
      loadInitialHistory();
    }
  }, [currentCustomer]);

  const loadInitialHistory = useCallback(() => {
    if (currentCustomer?._id) {
      dispatch(fetchResponseHistory({ 
        customerId: currentCustomer._id,
        // Load all meals initially
        loadMore: false
      }));
    }
  }, [currentCustomer]);

  // Load more function - load all meals when paginating
  const loadMoreHistory = useCallback(() => {
    if (
      currentCustomer?._id &&
      responseHistoryPagination?.hasMore &&
      !responseHistoryPagination?.loadingMore &&
      !responseLoading
    ) {
      dispatch(fetchResponseHistory({ 
        customerId: currentCustomer._id,
        // Load all meals when paginating
        loadMore: true
      }));
    }
  }, [currentCustomer, responseHistoryPagination, responseLoading]);

  // Pull to refresh - refresh all data
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    dispatch(resetResponseHistory());
    loadInitialHistory();
    setTimeout(() => setRefreshing(false), 500);
  }, [loadInitialHistory]);

  const handleResponsePress = async (response: any) => {
    setSelectedResponse(response);
    
    if (currentCustomer?.providerId) {
      try {
        await dispatch(fetchMenuByDate({
          providerId: currentCustomer.providerId,
          date: response.menuDate,
          mealType: response.mealType
        })).unwrap();
      } catch (error) {
        console.error('Error fetching menu:', error);
      }
    }
    
    openModal();
  };

  const openModal = () => {
    setIsOverlayVisible(true);
    overlayOpacity.setValue(0);
    cardScale.setValue(0.8);

    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.spring(cardScale, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeModal = () => {
    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(cardScale, {
        toValue: 0.8,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsOverlayVisible(false);
      setSelectedResponse(null);
    });
  };

  // Filter responses based on provider preferences AND selected meal type
  const filterResponses = (responses: any[]) => {
    if (!responses || !Array.isArray(responses)) return [];
    
    return responses.filter(response => {
      // Apply provider preferences filter
      if (servesOnlyLunch && response.mealType?.toLowerCase() === 'dinner') {
        return false;
      }
      if (servesOnlyDinner && response.mealType?.toLowerCase() === 'lunch') {
        return false;
      }
      
      // Apply selected meal type filter
      if (selectedMealType !== 'all') {
        return response.mealType?.toLowerCase() === selectedMealType.toLowerCase();
      }
      
      return true;
    });
  };

  const filteredResponses = filterResponses(responseHistory || []);

  // Render footer with loading indicator
  const renderFooter = () => {
    if (!responseHistoryPagination?.loadingMore) return null;
    
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#e71515ff" />
        <Text style={styles.footerText}>Loading more...</Text>
      </View>
    );
  };

  // Helper functions
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'accepted':
      case 'yes':
        return '#10b981';
      case 'declined':
      case 'no':
        return '#ef4444';
      case 'pending':
        return '#f59e0b';
      default:
        return '#64748b';
    }
  };

  const getStatusGradient = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'accepted':
      case 'yes':
        return ['#10b981', '#059669'];
      case 'declined':
      case 'no':
        return ['#ef4444', '#dc2626'];
      case 'pending':
        return ['#f59e0b', '#d97706'];
      default:
        return ['#64748b', '#475569'];
    }
  };

  const getDisplayStatus = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'accepted':
        return 'YES';
      case 'declined':
        return 'NO';
      case 'pending':
        return 'PENDING';
      default:
        return status?.toUpperCase() || 'UNKNOWN';
    }
  };

  const getMealTypeColor = (mealType: string) => {
    switch (mealType?.toLowerCase()) {
      case 'lunch':
        return '#F59E0B';
      case 'dinner':
        return '#7C3AED';
      default:
        return '#64748b';
    }
  };

  // Get appropriate empty state message based on provider preferences and filter
  const getEmptyStateMessage = () => {
    if (selectedMealType !== 'all') {
      return {
        title: `No ${selectedMealType.charAt(0).toUpperCase() + selectedMealType.slice(1)} History Yet`,
        text: `Your ${selectedMealType} response history will appear here once you start responding to ${selectedMealType} menus`
      };
    } else if (servesOnlyLunch) {
      return {
        title: 'No Lunch History Yet',
        text: 'Your lunch response history will appear here once you start responding to lunch menus'
      };
    } else if (servesOnlyDinner) {
      return {
        title: 'No Dinner History Yet',
        text: 'Your dinner response history will appear here once you start responding to dinner menus'
      };
    } else {
      return {
        title: 'No History Yet',
        text: 'Your response history will appear here once you start responding to menus'
      };
    }
  };

  const emptyState = getEmptyStateMessage();

  if (responseLoading && !refreshing && (!responseHistory || responseHistory.length === 0)) {
    return (
      <DashboardLoading 
        title="Loading your history..."
        subtitle="Fetching your response records"
      />
    );
  }

  // Instagram-style modal render function
  const renderInstagramStyleModal = () => {
    if (!isOverlayVisible || !selectedResponse) return null;

    const menuDate = dayjs(selectedResponse.menuDate).format('dddd, MMMM D, YYYY');
    const responseTime = dayjs(selectedResponse.responseReceivedAt).format('hh:mm A');
    const statusColor = getStatusColor(selectedResponse.status);
    const mealTypeColor = getMealTypeColor(selectedResponse.mealType);
    const statusGradient = getStatusGradient(selectedResponse.status);

    const renderModalContent = () => (
      <Pressable style={styles.overlayPressable} onPress={closeModal}>
        <View style={styles.overlayContainer}>
          <Animated.View style={[styles.centeredCardContainer]}>
            <Pressable onPress={(e) => e.stopPropagation()}>
              <Animated.View style={[
                styles.overlayMenuCard,
                Platform.OS === 'android' && styles.androidOverlayCard,
                { 
                  transform: [{ scale: cardScale }], 
                  opacity: overlayOpacity 
                }
              ]}>
                <ScrollView 
                  style={styles.cardScrollView} 
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                >
                  {/* Header Section */}
                  <View style={styles.modalHeaderSection}>
                    <View style={styles.modalHeaderRow}>
                      <View style={styles.modalTitleContainer}>
                        <Text weight="bold" style={styles.modalTitle}>
                          {menuDate}
                        </Text>
                        <View style={styles.modalSubtitleRow}>
                          <View style={[
                            styles.modalMealTypeBadge,
                            { backgroundColor: mealTypeColor }
                          ]}>
                            <Utensils size={14} color="#fff" />
                            <Text weight="bold" style={styles.modalMealTypeText}>
                              {selectedResponse.mealType?.toUpperCase() || 'MEAL'}
                            </Text>
                          </View>
                          <LinearGradient
                            colors={statusGradient}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.modalStatusBadge}
                          >
                            <Text weight="bold" style={styles.modalStatusText}>
                              {getDisplayStatus(selectedResponse.status)}
                            </Text>
                          </LinearGradient>
                        </View>
                      </View>
                    </View>

                    <View style={styles.modalInfoRow}>
                      <View style={styles.modalInfoItem}>
                        <Clock size={14} color="#64748b" />
                        <Text style={styles.modalInfoText}>
                          {responseTime}
                        </Text>
                      </View>
                      {selectedResponse.source && (
                        <View style={styles.modalInfoItem}>
                          {selectedResponse.source.toLowerCase() === 'manual' ? (
                            <Smartphone size={14} color="#64748b" />
                          ) : selectedResponse.source.toLowerCase() === 'web' ? (
                            <Laptop size={14} color="#64748b" />
                          ) : (
                            <MessageCircle size={14} color="#64748b" />
                          )}
                          <Text style={styles.modalInfoText}>
                            {selectedResponse.source}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <View style={styles.divider} />

                  {/* Menu Content Section */}
                  <View style={styles.menuContentSection}>
                    <Text weight="bold" style={styles.sectionTitle}>
                      Menu Details
                    </Text>
                    
                    {(servesOnlyLunch || servesOnlyDinner) && (
                      <View style={styles.providerServiceNote}>
                        <Text style={styles.providerServiceNoteText}>
                          {servesOnlyLunch ? 'Lunch Only Service' : 'Dinner Only Service'}
                        </Text>
                      </View>
                    )}

                    <View style={styles.menuItemsContainer}>
                      {menuLoading ? (
                        <DashboardCardLoading 
                          title="Loading menu..."
                          subtitle="Getting menu details"
                        />
                      ) : menuData?.items && menuData.items.length > 0 ? (
                        menuData.items.map((category: any, index: number) => (
                          <View key={category.categoryId || index} style={styles.menuCategoryItem}>
                            <View style={styles.categoryHeader}>
                              <View style={[styles.categoryDot, { backgroundColor: mealTypeColor }]} />
                              <Text weight="bold" style={styles.categoryTitle}>
                                {category.categoryName?.toUpperCase() || 'CATEGORY'}
                              </Text>
                            </View>
                            <Text style={styles.dishNames}>
                              {category.dishes
                                .map(dish => dish.description ? `${dish.dishName} (${dish.description})` : dish.dishName)
                                .join(', ')}
                            </Text>
                            
                            {index < menuData.items.length - 1 && (
                              <View style={styles.menuItemDivider} />
                            )}
                          </View>
                        ))
                      ) : (
                        <View style={styles.noMenuContainer}>
                          <Text style={styles.noMenuIcon}>🍱</Text>
                          <Text weight="bold" style={styles.noMenuTitle}>No Menu Available</Text>
                          <Text style={styles.noMenuText}>
                            No menu was recorded for this {selectedResponse.mealType}
                          </Text>
                          {(servesOnlyLunch || servesOnlyDinner) && (
                            <Text style={styles.providerServiceInfo}>
                              {servesOnlyLunch 
                                ? 'Your provider serves lunch only' 
                                : 'Your provider serves dinner only'
                              }
                            </Text>
                          )}
                        </View>
                      )}
                    </View>

                    {/* {menuData?.items?.some((category: any) => 
                      category.dishes.some((dish: any) => dish.description)
                    ) && (
                      <View style={styles.specialNotes}>
                        <Text style={styles.specialNotesText}>
                          📝 Includes special preparations and fresh ingredients
                        </Text>
                      </View>
                    )} */}
                  </View>
                </ScrollView>
              </Animated.View>
            </Pressable>
          </Animated.View>

          <Animated.View style={styles.buttonsBelowCard}>
            <View style={styles.bottomButtonsRow}>
              <TouchableOpacity 
                style={[
                  styles.bottomButton, 
                  styles.cancelButton,
                  Platform.OS === 'android' && styles.androidBottomButton
                ]}
                onPress={closeModal}
                activeOpacity={0.7}
              >
                <X size={20} color="#ef4444" />
                <Text color='#ef4444' style={styles.bottomButtonText}>Close</Text>
              </TouchableOpacity>

              {/* <TouchableOpacity 
                style={[
                  styles.bottomButton, 
                  styles.shareButton,
                  Platform.OS === 'android' && styles.androidBottomButton
                ]}
                onPress={() => {
                  // Add share functionality here
                  console.log('Share menu');
                }}
                activeOpacity={0.7}
              >
                <Send size={20} color="#3B82F6" />
                <Text color='#3B82F6' style={styles.bottomButtonText}>Share</Text>
              </TouchableOpacity> */}
            </View>
          </Animated.View>
        </View>
      </Pressable>
    );

    return (
      <Modal
        visible={isOverlayVisible}
        animationType="none"
        transparent={true}
        statusBarTranslucent={true}
        onRequestClose={closeModal}
        {...(Platform.OS === 'android' && {
          hardwareAccelerated: true,
          presentationStyle: 'overFullScreen'
        })}
      >
        {Platform.OS === 'android' ? (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0, 0, 0, 0.8)' }]}>
            <StatusBar backgroundColor="rgba(0, 0, 0, 0.8)" barStyle="light-content" />
            <Animated.View style={[
              styles.androidOverlayBackground,
              { opacity: overlayOpacity }
            ]}>
              {renderModalContent()}
            </Animated.View>
          </View>
        ) : (
          <BlurView intensity={30} tint="systemMaterialDark" style={StyleSheet.absoluteFill}>
            <StatusBar barStyle="light-content" />
            <Animated.View style={[styles.overlayBackground, { opacity: overlayOpacity }]}>
              {renderModalContent()}
            </Animated.View>
          </BlurView>
        )}
      </Modal>
    );
  };

  // Meal Type Filter Component
  const MealTypeFilter = () => (
    <View style={styles.filterSection}>
      <Text weight="bold" style={styles.filterTitle}>
        {servesOnlyLunch ? 'Lunch History' : 
         servesOnlyDinner ? 'Dinner History' : 
         'Response History'}
      </Text>
      <View style={styles.filterButtons}>
        {availableMealTypes.map((type) => (
          <TouchableOpacity
            key={type}
            style={[
              styles.filterButton,
              selectedMealType === type && styles.filterButtonSelected
            ]}
            onPress={() => {
              // Only change the filter state, don't reset or reload
              setSelectedMealType(type);
            }}
          >
            <Text weight="bold" style={[
              styles.filterButtonText,
              selectedMealType === type && styles.filterButtonTextSelected
            ]}>
              {type === 'all' ? 'All ' : type.charAt(0).toUpperCase() + type.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {servesOnlyLunch && (
        <Text weight="bold" style={styles.providerNote}>
          Your provider serves lunch only
        </Text>
      )}
      {servesOnlyDinner && (
        <Text weight="bold" style={styles.providerNote}>
          Your provider serves dinner only
        </Text>
      )}
    </View>
  );

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom + 20 }]}>
      <FlatList
        data={filteredResponses}
        keyExtractor={(item) => item._id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 40 }
        ]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={<MealTypeFilter />}
        ListFooterComponent={renderFooter}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#e71515ff']}
            tintColor="#e71515ff"
          />
        }
        onEndReached={loadMoreHistory}
        onEndReachedThreshold={0.3}
        // Add this to trigger re-render when filter changes
        extraData={selectedMealType}
        renderItem={({ item, index }) => (
          <TouchableOpacity 
            style={styles.card}
            onPress={() => handleResponsePress(item)}
            activeOpacity={0.7}
          >
            <View style={styles.timelineContainer}>
              <View
                style={[
                  styles.timelineDot,
                  { backgroundColor: getStatusColor(item.status) },
                ]}
              />
              {index !== filteredResponses.length - 1 && (
                <View style={styles.timelineLine} />
              )}
            </View>

            <View style={styles.cardInner}>
              <View style={styles.headerRow}>
                <View style={styles.dateContainer}>
                  <Text weight='bold' style={styles.dateText}>
                    {dayjs(item.menuDate).format('ddd, MMM DD, YYYY')}
                  </Text>
                  <View style={[
                    styles.mealTypeBadge,
                    { backgroundColor: getMealTypeColor(item.mealType) }
                  ]}>
                    <Utensils size={10} color="#fff" />
                    <Text weight='bold' style={styles.mealTypeText}>
                      {item.mealType?.toUpperCase() || 'MEAL'}
                    </Text>
                  </View>
                </View>

                <LinearGradient
                  colors={getStatusGradient(item.status)}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.statusBadge}
                >
                  <Text weight='bold' style={styles.statusText}>
                    {getDisplayStatus(item.status)}
                  </Text>
                </LinearGradient>
              </View>

              <View style={styles.footerRow}>
                <View style={styles.sourceRow}>
                  {item.source?.toLowerCase() === 'manual' ? (
                    <Smartphone size={12} color="#64748b" />
                  ) : item.source?.toLowerCase() === 'web' ? (
                    <Laptop size={12} color="#64748b" />
                  ) : (
                    <MessageCircle size={12} color="#64748b" />
                  )}
                  <Text style={styles.sourceText}>
                    {item.source || 'Manual'}
                  </Text>
                </View>
                <View style={styles.timeRow}>
                  <Clock size={12} color="#64748b" />
                  <Text style={styles.timeText}>
                    {dayjs(item.responseReceivedAt).format('hh:mm A')}
                  </Text>
                </View>
              </View>

              <Text style={styles.previewText}>
                Tap to view {item.mealType || 'meal'} menu
              </Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          !responseLoading && !refreshing && (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconContainer}>
                  <Text style={styles.emptyIcon}>📋</Text>
                </View>
                <Text weight="bold" style={styles.emptyTitle}>{emptyState.title}</Text>
                <Text style={styles.emptyText}>
                  {emptyState.text}
                </Text>
                {(servesOnlyLunch || servesOnlyDinner) && (
                  <View style={styles.providerInfo}>
                    <Text style={styles.providerInfoText}>
                      {servesOnlyLunch 
                        ? 'Your provider only serves lunch' 
                        : 'Your provider only serves dinner'
                      }
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )
        }
      />

      {/* Instagram-style Modal */}
      {renderInstagramStyleModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    paddingTop:150,

  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 20,
  },
  loadingCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748b',
  },
  filterSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  filterTitle: {
    fontSize: 18,
    color: '#1e293b',
    marginBottom: 12,
  },
  providerNote: {
    fontSize: 12,
    color: '#8B5CF6',
    marginTop: 8,
    fontStyle: 'italic',
  },
  filterButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  filterButtonSelected: {
    backgroundColor: '#e71515ff',
  },
  filterButtonText: {
    fontSize: 15,
    color: '#6b7280',
  },
  filterButtonTextSelected: {
    color: '#fff',
  },
  listContent: {
    padding: 16,
    paddingTop: 20,
  },
  card: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  timelineContainer: {
    width: 32,
    alignItems: 'center',
    paddingTop: 4,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#fff',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: '#e2e8f0',
    marginTop: 4,
  },
  cardInner: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    minHeight: 80,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  dateContainer: {
    flex: 1,
  },
  dateText: {
    fontSize: 14,
    color: '#0f172a',
    marginBottom: 4,
  },
  mealTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    gap: 4,
    alignSelf: 'flex-start',
  },
  mealTypeText: {
    fontSize: 10,
    color: '#fff',
    letterSpacing: 0.5,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 6,
  },
  statusText: {
    fontSize: 10,
    color: '#fff',
    letterSpacing: 0.5,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sourceText: {
    fontSize: 12,
    color: '#64748b',
    textTransform: 'capitalize',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 11,
    color: '#64748b',
  },
  previewText: {
    fontSize: 12,
    color: '#0C831F',
    fontStyle: 'italic',
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    maxWidth: 340,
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
    color: '#0f172a',
     textAlign: 'center',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
  },
  providerInfo: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#8B5CF6',
  },
  providerInfoText: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
  },
  footerLoader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    gap: 12,
  },
  footerText: {
    fontSize: 14,
    color: '#64748b',
  },

  // Instagram-style Modal Styles
  overlayBackground: {
    flex: 1,
    backgroundColor: Platform.OS === 'ios' ? 'transparent' : 'rgba(0, 0, 0, 0.8)',
  },
  androidOverlayBackground: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  overlayPressable: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  overlayContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    width: '100%',
  },
  centeredCardContainer: {
    width: "100%",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  overlayMenuCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    width: SCREEN_WIDTH - 40,
    maxWidth: 500,
    maxHeight: SCREEN_HEIGHT * 0.7,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.4,
        shadowRadius: 32,
        elevation: 12,
      },
      android: {
        elevation: 4,
      }
    }),
    overflow: 'hidden',
  },
  androidOverlayCard: {
    elevation: 0,
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  cardScrollView: {
    padding: 24,
  },
  
  // Modal Header
  modalHeaderSection: {
    marginBottom: 16,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  modalTitleContainer: {
    flex: 1,
    marginRight: 8,
  },
  modalTitle: {
    fontSize: 20,
    color: '#1e293b',
    marginBottom: 8,
  },
  modalSubtitleRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  modalMealTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    gap: 4,
  },
  modalMealTypeText: {
    fontSize: 12,
    color: '#fff',
    letterSpacing: 0.5,
  },
  modalStatusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  modalStatusText: {
    fontSize: 12,
    color: '#fff',
  },
  modalInfoRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
  },
  modalInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modalInfoText: {
    fontSize: 13,
    color: '#64748b',
  },
  
  // Divider
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 16,
  },
  
  // Menu Content
  menuContentSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    color: '#1e293b',
    marginBottom: 12,
  },
  providerServiceNote: {
    marginBottom: 16,
    padding: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#8B5CF6',
  },
  providerServiceNoteText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  menuItemsContainer: {
    marginBottom: 16,
  },
  menuCategoryItem: {
    marginBottom: 12,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  categoryTitle: {
    fontSize: 14,
    color: '#1e293b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dishNames: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
    marginLeft: 16,
    marginBottom: 12,
  },
  menuItemDivider: {
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    marginHorizontal: 4,
  },
  specialNotes: {
    marginTop: 12,
    padding: 10,
    backgroundColor: 'rgba(12, 131, 31, 0.05)',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#0C831F',
  },
  specialNotesText: {
    fontSize: 12,
    color: '#64748B',
    fontStyle: 'italic',
  },
  
  // No Menu State
  noMenuContainer: {
    alignItems: 'center',
    padding: 30,
  },
  noMenuIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  noMenuTitle: {
    fontSize: 16,
    color: '#0f172a',
    marginBottom: 6,
  },
  noMenuText: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
  },
  providerServiceInfo: {
    fontSize: 12,
    color: '#8B5CF6',
    marginTop: 8,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  
  // Bottom Buttons
  buttonsBelowCard: {
    width: SCREEN_WIDTH - 40,
    maxWidth: 500,
    marginTop: 16,
    paddingHorizontal: 4,
  },
  bottomButtonsRow: {
    flexDirection: "row",
    gap: 8,
  },
  bottomButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 8,
    borderRadius: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {},
    }),
  },
  cancelButton: {
    backgroundColor: '#ffffff',
    ...Platform.select({
      ios: {
        borderWidth: 1,
        borderColor: '#ef4444',
      },
      android: {
        borderWidth: 2,
        borderColor: '#ef4444',
      }
    }),
  },
  shareButton: {
    backgroundColor: '#ffffff',
    ...Platform.select({
      ios: {
        borderWidth: 1,
        borderColor: '#3B82F6',
      },
      android: {
        borderWidth: 2,
        borderColor: '#3B82F6',
      }
    }),
  },
  androidBottomButton: {
    elevation: 0,
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    borderWidth: 2,
  },
  bottomButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});