import React, { useState, useEffect, useCallback } from 'react';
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
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../app/store/store';
import { fetchResponseHistory, resetResponseHistory } from '../app/store/slices/customerslice';
import { fetchMenuByDate } from '../app/store/slices/sentmenuslice';
import dayjs from 'dayjs';
import { LinearGradient } from 'expo-linear-gradient';
import { Smartphone, Laptop, MessageCircle, X, Utensils, Clock } from 'lucide-react-native';
import { Text } from '@/components/ui/ztext';
const { height: SCREEN_HEIGHT } = Dimensions.get('window');
import { DashboardLoading, DashboardCardLoading } from '@/components/loading';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedMealType, setSelectedMealType] = useState<'all' | 'lunch' | 'dinner'>('all');
  const [modalContentHeight, setModalContentHeight] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const slideAnim = useState(new Animated.Value(SCREEN_HEIGHT))[0];
  const fadeAnim = useState(new Animated.Value(0))[0];

  // Get provider meal service preferences
  const servesLunch = providerPreferences?.mealService?.lunch?.enabled || false;
  const servesDinner = providerPreferences?.mealService?.dinner?.enabled || false;
  const servesOnlyLunch = servesLunch && !servesDinner;
  const servesOnlyDinner = !servesLunch && servesDinner;
  const servesBoth = servesLunch && servesDinner;
const insets = useSafeAreaInsets();
  // Filter available meal types based on provider preferences
  const getAvailableMealTypes = () => {
    const types = ['all' as const];
    if (servesLunch) types.push('lunch' as const);
    if (servesDinner) types.push('dinner' as const);
    return types;
  };

  const availableMealTypes = getAvailableMealTypes();

  // Initial load
  useEffect(() => {
    if (currentCustomer?._id) {
      loadInitialHistory();
    }
  }, [currentCustomer, selectedMealType]);

  const loadInitialHistory = useCallback(() => {
    if (currentCustomer?._id) {
      dispatch(fetchResponseHistory({ 
        customerId: currentCustomer._id,
        mealType: selectedMealType === 'all' ? undefined : selectedMealType,
        loadMore: false
      }));
    }
  }, [currentCustomer, selectedMealType]);

  // Load more function
  const loadMoreHistory = useCallback(() => {
    if (
      currentCustomer?._id &&
      responseHistoryPagination.hasMore &&
      !responseHistoryPagination.loadingMore &&
      !responseLoading
    ) {
      dispatch(fetchResponseHistory({ 
        customerId: currentCustomer._id,
        mealType: selectedMealType === 'all' ? undefined : selectedMealType,
        loadMore: true
      }));
    }
  }, [currentCustomer, selectedMealType, responseHistoryPagination, responseLoading]);

  // Pull to refresh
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
      }
    }
    
    openModal();
  };

  const openModal = () => {
    setIsModalVisible(true);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeModal = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsModalVisible(false);
      setSelectedResponse(null);
      setModalContentHeight(0);
      slideAnim.setValue(SCREEN_HEIGHT);
      fadeAnim.setValue(0);
    });
  };

  // Filter responses based on provider preferences
  const filterResponsesByPreferences = (responses: any[]) => {
    if (!responses || !Array.isArray(responses)) return [];
    
    return responses.filter(response => {
      // If provider only serves lunch, filter out dinner responses
      if (servesOnlyLunch && response.mealType?.toLowerCase() === 'dinner') {
        return false;
      }
      // If provider only serves dinner, filter out lunch responses
      if (servesOnlyDinner && response.mealType?.toLowerCase() === 'lunch') {
        return false;
      }
      return true;
    });
  };

  const filteredResponses = filterResponsesByPreferences(responseHistory || []);

  // Render footer with loading indicator
  const renderFooter = () => {
    if (!responseHistoryPagination.loadingMore) return null;
    
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#e71515ff" />
        <Text style={styles.footerText}>Loading more...</Text>
      </View>
    );
  };

  // Calculate modal height based on content
  const getModalHeight = () => {
    const MIN_HEIGHT = 200;
    const MAX_HEIGHT = SCREEN_HEIGHT * 0.7;
    
    if (modalContentHeight === 0) {
      return 'auto';
    }
    
    const calculatedHeight = modalContentHeight + 100;
    return Math.min(Math.max(calculatedHeight, MIN_HEIGHT), MAX_HEIGHT);
  };

  // Measure content height
  const handleContentSizeChange = (contentWidth: number, contentHeight: number) => {
    setModalContentHeight(contentHeight);
  };

  // Meal Type Filter Component
  const MealTypeFilter = () => (
    <View style={styles.filterSection}>
      <Text style={styles.filterTitle}>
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
              setSelectedMealType(type);
              dispatch(resetResponseHistory());
            }}
          >
            <Text style={[
              styles.filterButtonText,
              selectedMealType === type && styles.filterButtonTextSelected
            ]}>
              {type === 'all' ? 'All Meals' : type.charAt(0).toUpperCase() + type.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {servesOnlyLunch && (
        <Text style={styles.providerNote}>
          Your provider serves lunch only
        </Text>
      )}
      {servesOnlyDinner && (
        <Text style={styles.providerNote}>
          Your provider serves dinner only
        </Text>
      )}
    </View>
  );

  // Helper functions (keep existing)
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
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

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'accepted':
      case 'yes':
        return '✓';
      case 'declined':
      case 'no':
        return '✕';
      case 'pending':
        return '⏱';
      default:
        return '•';
    }
  };

  const getDisplayStatus = (status: string) => {
    switch (status.toLowerCase()) {
      case 'accepted':
        return 'YES';
      case 'declined':
        return 'NO';
      case 'pending':
        return 'PENDING';
      default:
        return status.toUpperCase();
    }
  };

  const getSourceIcon = (source: string) => {
    switch (source.toLowerCase()) {
      case 'manual':
        return <Smartphone size={14} color="#64748b" />;
      case 'web':
        return <Laptop size={14} color="#64748b" />;
      case 'whatsapp':
        return <MessageCircle size={14} color="#64748b" />;
      default:
        return <Smartphone size={14} color="#64748b" />;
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

  // Get appropriate empty state message based on provider preferences
  const getEmptyStateMessage = () => {
    if (servesOnlyLunch) {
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

  if (responseLoading && !refreshing) {
    return (
      <DashboardLoading 
        title="Loading your history..."
        subtitle="Fetching your response records"
      />
    );
  }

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
        onEndReachedThreshold={0.3} // Load more when 30% from bottom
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
                  { backgroundColor: getStatusColor(item.status)[0] },
                ]}
              />
              {index !== filteredResponses.length - 1 && (
                <View style={styles.timelineLine} />
              )}
            </View>

            <View style={styles.cardInner}>
              <View style={styles.headerRow}>
                <View style={styles.dateContainer}>
                  <Text style={styles.dateText}>
                    {dayjs(item.menuDate).format('ddd, MMM DD, YYYY')}
                  </Text>
                  <View style={[
                    styles.mealTypeBadge,
                    { backgroundColor: getMealTypeColor(item.mealType) }
                  ]}>
                    <Utensils size={10} color="#fff" />
                    <Text style={styles.mealTypeText}>
                      {item.mealType?.toUpperCase() || 'MEAL'}
                    </Text>
                  </View>
                </View>

                <LinearGradient
                  colors={getStatusColor(item.status)}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.statusBadge}
                >
                  <Text style={styles.statusIcon}>{getStatusIcon(item.status)}</Text>
                  <Text style={styles.statusText}>{getDisplayStatus(item.status)}</Text>
                </LinearGradient>
              </View>

              <View style={styles.footerRow}>
                <View style={styles.sourceRow}>
                  {getSourceIcon(item.source)}
                  <Text style={styles.sourceText}>{item.source}</Text>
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
          !responseLoading && (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconContainer}>
                  <Text style={styles.emptyIcon}>📋</Text>
                </View>
                <Text style={styles.emptyTitle}>{emptyState.title}</Text>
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

      {/* Compact Animated Modal - Keep existing modal code */}
          <Modal
        visible={isModalVisible}
        animationType="none"
        transparent={true}
        onRequestClose={closeModal}
      >
        <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
          <TouchableOpacity 
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={closeModal}
          />
          <Animated.View 
            style={[
              styles.modalContainer,
              { 
                transform: [{ translateY: slideAnim }] 
              }
            ]}
          >
            {selectedResponse && (
              <>
                {/* Modal Header */}
                <View style={styles.modalHeader}>
                  <View style={styles.modalTitleContainer}>
                    <Text style={styles.modalTitle}>
                      {dayjs(selectedResponse.menuDate).format('dddd, MMMM D, YYYY')}
                    </Text>
                    <View style={styles.modalSubtitle}>
                      <View style={[
                        styles.modalMealTypeBadge,
                        { backgroundColor: getMealTypeColor(selectedResponse.mealType) }
                      ]}>
                        <Utensils size={14} color="#fff" />
                        <Text style={styles.modalMealTypeText}>
                          {selectedResponse.mealType?.toUpperCase() || 'MEAL'}
                        </Text>
                      </View>
                      <View style={[
                        styles.modalStatusBadge,
                        { backgroundColor: getStatusColor(selectedResponse.status)[0] }
                      ]}>
                        <Text style={styles.modalStatusText}>
                          {getDisplayStatus(selectedResponse.status)}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <TouchableOpacity style={styles.closeButton} onPress={closeModal}>
                    <X size={24} color="#64748b" />
                  </TouchableOpacity>
                </View>

                {/* Menu Content */}
                <ScrollView 
                  style={[styles.menuScroll, { maxHeight: SCREEN_HEIGHT * 0.7 }]}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.menuScrollContent}
                  onContentSizeChange={handleContentSizeChange}
                  bounces={false}
                >
                  <View style={styles.menuCardContainer}>
                    <View style={styles.menuCard}>
                      <View style={styles.menuHeader}>
                        <View style={styles.menuTitleContainer}>
                          <Text style={styles.menuName}>Menu Details</Text>
                          {(servesOnlyLunch || servesOnlyDinner) && (
                            <Text style={styles.providerServiceNote}>
                              {servesOnlyLunch ? 'Lunch Only Service' : 'Dinner Only Service'}
                            </Text>
                          )}
                        </View>
                      </View>
                      
                      <View style={styles.menuItemsContainer}>
                       {menuLoading ? (
                         <DashboardCardLoading 
                          title="Loading menu..."
                           subtitle="Getting menu details"
                             />
                        ) : menuData?.items && menuData.items.length > 0 ? (
                          menuData.items.map((category: any, index: number) => (
                            <View key={category.categoryId || index}>
                              <View style={styles.menuItemRow}>
                                <Text style={styles.menuItemCategory}>
                                  {category.categoryName.toUpperCase()}:
                                </Text>
                                <View style={styles.dishContainer}>
                                  <Text style={styles.dishNames} numberOfLines={3}>
                                    {category.dishes
                                      .map(dish => dish.description ? `${dish.dishName} (${dish.description})` : dish.dishName)
                                      .join(', ')}
                                  </Text>
                                </View>
                              </View>

                              {index < menuData.items.length - 1 && (
                                <View style={styles.menuItemDivider} />
                              )}
                            </View>
                          ))
                        ) : (
                          <View style={styles.noMenuContainer}>
                            <Text style={styles.noMenuIcon}>🍱</Text>
                            <Text style={styles.noMenuTitle}>No Menu Available</Text>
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

                      {menuData?.items?.some((category: any) => 
                        category.dishes.some((dish: any) => dish.description)
                      ) && (
                        <View style={styles.specialNotes}>
                          <Text style={styles.specialNotesText}>
                            📝 Includes special preparations and fresh ingredients
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </ScrollView>
              </>
            )}
          </Animated.View>
        </Animated.View>
      </Modal>
    </View>
  );
}

// Add these styles to your existing StyleSheet
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    paddingBottom: 40,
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
    fontWeight: '600',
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
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 12,
  },
  providerNote: {
    fontSize: 12,
    color: '#8B5CF6',
    fontWeight: '600',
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
    fontWeight: '600',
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
    fontWeight: '600',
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
    fontWeight: '700',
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
  statusIcon: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '700',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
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
    fontWeight: '500',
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
    fontWeight: '500',
  },
  previewText: {
    fontSize: 12,
    color: '#0C831F',
    fontWeight: '500',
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
    fontWeight: '600',
    textAlign: 'center',
  },
  
  // MODAL STYLES
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    flex: 1,
  },
  modalContainer: {
    backgroundColor: '#f8fafc',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
    maxHeight: SCREEN_HEIGHT * 0.7,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalTitleContainer: {
    flex: 1,
    marginRight: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  modalSubtitle: {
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
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  modalStatusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  modalStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  closeButton: {
    padding: 4,
  },
  menuScroll: {
    // Height will be determined by content
  },
  menuScrollContent: {
    padding: 16,
    paddingBottom: 20,
  },
  menuCardContainer: {
    marginBottom: 0,
  },
  menuCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.5)',
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  menuTitleContainer: {
    flex: 1,
    marginRight: 8,
  },
  menuName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  providerServiceNote: {
    fontSize: 12,
    color: '#8B5CF6',
    fontWeight: '600',
    fontStyle: 'italic',
  },
  menuItemsContainer: {
    marginBottom: 8,
  },
  menuItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 8,
  },
  menuItemCategory: {
    fontWeight: '600',
    color: '#e71515ff',
    fontSize: 12,
    flex: 1,
    textAlign: 'left',
  },
  dishContainer: {
    flex: 2,
    textAlign: 'right',
  },
  dishNames: {
    fontSize: 13,
    color: '#0a0a0aff',
    fontWeight: '500',
    lineHeight: 18,
    marginBottom: 2,
  },
  menuItemDivider: {
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    marginHorizontal: 4,
  },
  specialNotes: {
    marginTop: 8,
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
  menuLoadingContainer: {
    alignItems: 'center',
    padding: 30,
  },
  menuLoadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#0C831F',
    fontWeight: '600',
  },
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
    fontWeight: '700',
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
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
    fontStyle: 'italic',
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
    fontWeight: '500',
  },
});