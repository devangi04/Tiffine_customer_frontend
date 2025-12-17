// components/CountdownTimer.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useCountdownTimer } from './store/slices/usecountdowntimer';
import { formatTimeRemaining } from '../app/store/slices/responsetimingslice';
import { Text } from '@/components/ui/ztext'; 
interface CountdownTimerProps {
  showDescription?: boolean;
}

const CountdownTimer: React.FC<CountdownTimerProps> = ({ showDescription = true }) => {
  const { isActive, timeRemaining, cutoffTime, canRespond, reason } = useCountdownTimer();

  if (!cutoffTime) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading response time...</Text>
      </View>
    );
  }

  const formatCutoffTime = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  return (
    <View style={[styles.container, !canRespond && styles.expiredContainer]}>
      <View style={styles.timerContent}>
        <View style={styles.timeRow}>
          <Text style={[styles.timerText, !canRespond && styles.expiredText]}>
            {canRespond 
              ? (timeRemaining ? formatTimeRemaining(timeRemaining) : "Calculating...")
              : "Time's Uppp!"
            }
          </Text>
        </View>
        
        {showDescription && (
          <View style={styles.descriptionRow}>
            <Text style={styles.descriptionText}>
              {canRespond 
                ? `to respond for today (until ${formatCutoffTime(cutoffTime)})`
                : `Response time ended at ${formatCutoffTime(cutoffTime)}`
              }
            </Text>
          </View>
        )}
        
        {reason && !canRespond && (
          <View style={styles.reasonRow}>
            <Text style={styles.reasonText}>{reason}</Text>
          </View>
        )}
      </View>
      
      {isActive && canRespond && (
        <View style={styles.activeIndicator}>
          <View style={styles.pulseDot} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#2c95f8',
  },
  expiredContainer: {
    backgroundColor: '#FEF2F2',
    borderLeftColor: '#EF4444',
  },
  timerContent: {
    flex: 1,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  timerText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E40AF',
  },
  expiredText: {
    color: '#DC2626',
  },
  descriptionRow: {
    marginBottom: 4,
  },
  descriptionText: {
    fontSize: 14,
    color: '#64748B',
  },
  reasonRow: {
    marginTop: 4,
  },
  reasonText: {
    fontSize: 12,
    color: '#DC2626',
    fontStyle: 'italic',
  },
  activeIndicator: {
    position: 'absolute',
    right: 16,
    top: 16,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  loadingText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
});

export default CountdownTimer;