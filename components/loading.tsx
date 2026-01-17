import React from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
  StatusBar,
} from 'react-native';
import { Text } from '@/components/ui/ztext';

const { width } = Dimensions.get('window');

interface DashboardLoadingProps {
  title?: string;
  subtitle?: string;
  fullScreen?: boolean;
  showHeader?: boolean;
}

export const DashboardLoading: React.FC<DashboardLoadingProps> = ({
  title = 'Loading...',
  subtitle,
  fullScreen = true,
  showHeader = false,
}) => {
  const LoadingContent = () => (
    <View style={fullScreen ? styles.loadingContainer : styles.inlineContainer}>
      <ActivityIndicator size="large" color="#FF3B30" />
      <Text style={styles.loadingText}>{title}</Text>
      {subtitle && (
        <Text style={styles.subtitleText}>{subtitle}</Text>
      )}
    </View>
  );

  if (fullScreen) {
    return (
      <View style={styles.fullScreenContainer}>
        <StatusBar
          translucent
          backgroundColor="transparent"
          barStyle="dark-content"
        />
        {showHeader && (
          <View style={styles.simulatedHeader}>
            <View style={styles.welcomeCard}>
              <View style={styles.welcomeTextContainer}>
                <Text style={styles.welcomeSubtitle}>
                  {new Date().toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </Text>
              </View>
            </View>
          </View>
        )}
        <LoadingContent />
      </View>
    );
  }

  return <LoadingContent />;
};

export const DashboardCardLoading: React.FC<DashboardLoadingProps> = (props) => {
  return (
    <View style={styles.cardContainer}>
      <View style={styles.card}>
        <DashboardLoading fullScreen={false} {...props} />
      </View>
    </View>
  );
};

export const DashboardInlineLoading: React.FC<DashboardLoadingProps> = (props) => {
  return (
    <View style={styles.inlineWrapper}>
      <DashboardLoading 
        fullScreen={false} 
        {...props} 
        title={props.title || "Loading..."}
      />
    </View>
  );
};

// Skeleton Loading for Stats (like in Dashboard)
export const DashboardStatsSkeleton: React.FC = () => {
  return (
    <View style={styles.quickStatsRow}>
      {[1, 2, 3, 4].map((item) => (
        <View key={item} style={styles.quickStatSkeleton}>
          <View style={styles.statContent}>
            <View style={styles.textContent}>
              <View style={styles.skeletonNumber} />
              <View style={styles.skeletonLabel} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
};
export const MenuCardSkeleton: React.FC = () => {
  return (
    <View style={menuCardSkeletonStyles.container}>
      <View style={menuCardSkeletonStyles.header}>
        <View style={menuCardSkeletonStyles.headerLeft}>
          <View style={menuCardSkeletonStyles.icon} />
          <View>
            <View style={[menuCardSkeletonStyles.text, { width: 120, height: 16 }]} />
            <View style={[menuCardSkeletonStyles.text, { width: 60, height: 12, marginTop: 4 }]} />
          </View>
        </View>
        <View style={menuCardSkeletonStyles.price}>
          <View style={[menuCardSkeletonStyles.text, { width: 40, height: 16 }]} />
        </View>
      </View>
      <View style={menuCardSkeletonStyles.content}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={menuCardSkeletonStyles.category}>
            <View style={menuCardSkeletonStyles.categoryHeader}>
              <View style={[menuCardSkeletonStyles.text, { width: 12, height: 12 }]} />
              <View style={[menuCardSkeletonStyles.text, { width: 80, height: 12, marginLeft: 8 }]} />
            </View>
            <View style={[menuCardSkeletonStyles.text, { width: 200, height: 10, marginLeft: 20, marginTop: 4 }]} />
          </View>
        ))}
      </View>
    </View>
  );
};

// Bill Card Skeleton
export const BillCardSkeleton: React.FC = () => {
  return (
    <View style={billCardSkeletonStyles.container}>
      <View style={billCardSkeletonStyles.header}>
        <View style={billCardSkeletonStyles.headerLeft}>
          <View style={[billCardSkeletonStyles.text, { width: 100, height: 16 }]} />
        </View>
      </View>
      <View style={billCardSkeletonStyles.stats}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={billCardSkeletonStyles.stat}>
            <View style={billCardSkeletonStyles.statIcon} />
            <View style={billCardSkeletonStyles.statText}>
              <View style={[billCardSkeletonStyles.text, { width: 30, height: 16 }]} />
              <View style={[billCardSkeletonStyles.text, { width: 40, height: 12, marginTop: 4 }]} />
            </View>
          </View>
        ))}
      </View>
      <View style={billCardSkeletonStyles.footer}>
        <View style={billCardSkeletonStyles.footerLeft}>
          <View style={[billCardSkeletonStyles.text, { width: 80, height: 14 }]} />
          <View style={[billCardSkeletonStyles.text, { width: 60, height: 12, marginTop: 4 }]} />
        </View>
        <View style={billCardSkeletonStyles.footerRight}>
          <View style={[billCardSkeletonStyles.text, { width: 70, height: 18 }]} />
        </View>
      </View>
    </View>
  );
};
// Skeleton Loading for Menu Card
export const DashboardMenuSkeleton: React.FC = () => {
  return (
    <View style={styles.mainCardSkeleton}>
      <View style={styles.cardHeader}>
        <View style={styles.headerLeft}>
          <View style={styles.iconSkeleton} />
          <View style={styles.headerCenter}>
            <View style={styles.titleSkeleton} />
          </View>
        </View>
      </View>
      
      <View style={styles.compactMenu}>
        {[1, 2, 3].map((item) => (
          <View key={item} style={styles.compactCategorySkeleton}>
            <View style={styles.categoryHeader}>
              <View style={styles.categoryIconSkeleton} />
              <View style={styles.categoryNameSkeleton} />
            </View>
            <View style={styles.dishesSkeleton} />
          </View>
        ))}
      </View>
    </View>
  );
};

// In your DashboardLoading.tsx, add these new components:
export const DashboardBillingSkeleton: React.FC = () => {
  return (
    <View style={styles.billingSkeletonContainer}>
      {/* Period Selector Skeleton */}
      <View style={styles.periodSkeleton}>
        <View style={styles.skeletonRow}>
          <View style={styles.skeletonTextLarge} />
          <View style={styles.skeletonBadge} />
        </View>
        <View style={styles.skeletonRow}>
          <View style={styles.skeletonTextMedium} />
        </View>
        <View style={styles.pickerSkeletonRow}>
          <View style={styles.pickerSkeleton} />
          <View style={styles.pickerSkeleton} />
        </View>
      </View>

      {/* Balance Card Skeleton */}
      <View style={styles.balanceSkeleton}>
        <View style={styles.skeletonRow}>
          <View>
            <View style={styles.skeletonTextSmall} />
            <View style={styles.skeletonAmount} />
          </View>
          <View style={styles.skeletonStatus} />
        </View>
        <View style={styles.progressSkeleton}>
          <View style={styles.skeletonRow}>
            <View style={styles.skeletonTextSmall} />
            <View style={styles.skeletonTextSmall} />
          </View>
          <View style={styles.progressBarSkeleton} />
        </View>
        <View style={styles.statsSkeleton}>
          {[1, 2, 3].map((item) => (
            <View key={item} style={styles.statItemSkeleton}>
              <View style={styles.statIconSkeleton} />
              <View style={styles.statValueSkeleton} />
              <View style={styles.statLabelSkeleton} />
            </View>
          ))}
        </View>
      </View>

      {/* Billing Calculation Skeleton */}
      <View style={styles.calculationSkeleton}>
        <View style={styles.skeletonRow}>
          <View style={styles.skeletonTextMedium} />
          <View style={styles.skeletonBadge} />
        </View>
        <View style={styles.tableSkeleton}>
          <View style={styles.tableHeaderSkeleton} />
          {[1, 2, 3].map((item) => (
            <View key={item} style={styles.tableRowSkeleton} />
          ))}
        </View>
      </View>

      {/* Actions Skeleton */}
      <View style={styles.actionsSkeleton}>
        {[1, 2].map((item) => (
          <View key={item} style={styles.actionSkeleton}>
            <View style={styles.actionIconSkeleton} />
            <View style={styles.actionTextSkeleton} />
          </View>
        ))}
      </View>
    </View>
  );
};

export const DashboardInlinePaymentLoading: React.FC<DashboardLoadingProps> = (props) => {
  return (
    <View style={styles.inlinePaymentContainer}>
      <ActivityIndicator size="small" color="#e71515ff" />
      <Text style={styles.inlinePaymentText}>{props.title || "Processing..."}</Text>
    </View>
  );
};


const styles = StyleSheet.create({
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
  },
  inlineContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  inlineWrapper: {
    width: '100%',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  subtitleText: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 4,
    textAlign: 'center',
  },
  simulatedHeader: {
    backgroundColor: '#F3F4F6',
    paddingTop: 40,
    paddingHorizontal: 16,
  },
  welcomeCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  welcomeTextContainer: {
    flex: 1,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 1,
  },
  cardContainer: {
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  // Skeleton Styles
  quickStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 13,
    gap: 12,
  },
  quickStatSkeleton: {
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
  skeletonNumber: {
    width: 40,
    height: 20,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginBottom: 8,
  },
  skeletonLabel: {
    width: 60,
    height: 16,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  mainCardSkeleton: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 0,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconSkeleton: {
    width: 24,
    height: 24,
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
  },
  headerCenter: {
    marginLeft: 10,
  },
  titleSkeleton: {
    width: 120,
    height: 20,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  compactMenu: {
    padding: 20,
    paddingBottom: 0,
  },
  compactCategorySkeleton: {
    marginBottom: 16,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  categoryIconSkeleton: {
    width: 16,
    height: 16,
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
  },
  categoryNameSkeleton: {
    width: 80,
    height: 14,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  dishesSkeleton: {
    width: '70%',
    height: 12,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginLeft: 24,
  },
   billingSkeletonContainer: {
    padding: 16,
  },
  periodSkeleton: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  balanceSkeleton: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  calculationSkeleton: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  actionsSkeleton: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  actionSkeleton: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  skeletonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  pickerSkeletonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  pickerSkeleton: {
    flex: 1,
    height: 50,
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
  },
  skeletonTextLarge: {
    width: 120,
    height: 20,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  skeletonTextMedium: {
    width: 100,
    height: 18,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  skeletonTextSmall: {
    width: 80,
    height: 14,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  skeletonAmount: {
    width: 120,
    height: 32,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginTop: 4,
  },
  skeletonBadge: {
    width: 60,
    height: 24,
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
  },
  skeletonStatus: {
    width: 70,
    height: 32,
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
  },
  progressSkeleton: {
    marginBottom: 20,
  },
  progressBarSkeleton: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    marginTop: 8,
  },
  statsSkeleton: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
  },
  statItemSkeleton: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  statIconSkeleton: {
    width: 32,
    height: 32,
    backgroundColor: '#E5E7EB',
    borderRadius: 16,
  },
  statValueSkeleton: {
    width: 40,
    height: 20,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  statLabelSkeleton: {
    width: 60,
    height: 14,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  tableSkeleton: {
    marginTop: 16,
  },
  tableHeaderSkeleton: {
    height: 40,
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
    marginBottom: 8,
  },
  tableRowSkeleton: {
    height: 48,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    marginBottom: 8,
  },
  actionIconSkeleton: {
    width: 48,
    height: 48,
    backgroundColor: '#E5E7EB',
    borderRadius: 24,
    marginBottom: 8,
  },
  actionTextSkeleton: {
    width: 80,
    height: 14,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  inlinePaymentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    gap: 8,
  },
  inlinePaymentText: {
    fontSize: 14,
    color: '#e71515ff',
    fontWeight: '600',
  },
});
const menuCardSkeletonStyles = StyleSheet.create({
  container: {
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    width: 24,
    height: 24,
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
    marginRight: 10,
  },
  price: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  content: {},
  category: {
    marginBottom: 12,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
});

const billCardSkeletonStyles = StyleSheet.create({
  container: {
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
  header: {
    marginBottom: 20,
  },
  headerLeft: {},
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#E5E7EB',
    borderRadius: 20,
    marginBottom: 8,
  },
  statText: {
    alignItems: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  footerLeft: {
    flex: 1,
  },
  footerRight: {
    alignItems: 'flex-end',
  },
  text: {
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
});