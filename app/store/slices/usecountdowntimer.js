import { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';

// Helper function to parse AM/PM time to 24-hour format
const parseCutoffTime = (cutoffTime) => {
  if (!cutoffTime) return { totalMinutes: 0, hours: 0, minutes: 0 };
  
  // Remove any extra spaces and convert to uppercase for consistent parsing
  const timeStr = cutoffTime.trim().toUpperCase();
  
  // Check if it's in AM/PM format
  if (timeStr.includes('AM') || timeStr.includes('PM')) {
    // Parse AM/PM format (e.g., "06:30 PM")
    const [timePart, period] = timeStr.split(' ');
    const [hoursStr, minutesStr] = timePart.split(':');
    
    let hours = parseInt(hoursStr, 10);
    const minutes = parseInt(minutesStr, 10);
    
    // Convert to 24-hour format
    if (period === 'PM' && hours !== 12) {
      hours += 12;
    } else if (period === 'AM' && hours === 12) {
      hours = 0;
    }
    
    return {
      totalMinutes: hours * 60 + minutes,
      hours,
      minutes
    };
  } else {
    // Assume 24-hour format (e.g., "18:30")
    const [hoursStr, minutesStr] = cutoffTime.split(':');
    const hours = parseInt(hoursStr, 10);
    const minutes = parseInt(minutesStr, 10);
    
    return {
      totalMinutes: hours * 60 + minutes,
      hours,
      minutes
    };
  }
};

// Helper function to calculate time remaining for a specific cutoff
const calculateTimeRemaining = (cutoffTime) => {
  if (!cutoffTime) return 0;
  
  const now = new Date();
  const currentTimeIST = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  
  const currentHours = currentTimeIST.getHours();
  const currentMinutes = currentTimeIST.getMinutes();
  const currentTotalMinutes = currentHours * 60 + currentMinutes;
  
  // Parse the cutoff time (handles both AM/PM and 24-hour formats)
  const cutoffTimeObj = parseCutoffTime(cutoffTime);
  
  const cutoff = new Date(currentTimeIST);
  cutoff.setHours(cutoffTimeObj.hours, cutoffTimeObj.minutes, 0, 0);
  
  // If cutoff time has passed for today, set it for tomorrow
  if (currentTotalMinutes >= cutoffTimeObj.totalMinutes) {
    cutoff.setDate(cutoff.getDate() + 1);
  }
  
  return Math.max(0, Math.floor((cutoff.getTime() - currentTimeIST.getTime()) / 1000));
};

export const useCountdownTimer = (mealType = 'lunch') => {
  const dispatch = useDispatch();
  const { timing } = useSelector((state) => state.responseTiming);
  
  // Get meal-specific timing from the new structure
  const mealTiming = timing?.data?.mealService?.[mealType];
  const mealCutoffTime = mealTiming?.cutoffTime;
  
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const intervalRef = useRef(null);

  // SIMPLIFIED time calculation without timezone complications
  const calculateTimeRemaining = (cutoffTime) => {
    if (!cutoffTime) {
    
      return 0;
    }
    
    try {
      
      // Get current time in local timezone (simpler approach)
      const now = new Date();
      
      // Parse cutoff time (expecting "HH:MM" format in 24-hour)
      const [cutoffHours, cutoffMinutes] = cutoffTime.split(':').map(Number);
      
      // Validate parsed numbers
      if (isNaN(cutoffHours) || isNaN(cutoffMinutes)) {
        return 0;
      }
      
      // Create cutoff time for TODAY
      const cutoffToday = new Date(now);
      cutoffToday.setHours(cutoffHours, cutoffMinutes, 0, 0);
      
      // Create cutoff time for TOMORROW
      const cutoffTomorrow = new Date(now);
      cutoffTomorrow.setDate(cutoffTomorrow.getDate() + 1);
      cutoffTomorrow.setHours(cutoffHours, cutoffMinutes, 0, 0);
      
      // Determine which cutoff to use
      let targetCutoff;
      if (now < cutoffToday) {
        // Cutoff is later today
        targetCutoff = cutoffToday;
      } else {
        // Cutoff has passed, use tomorrow
        targetCutoff = cutoffTomorrow;
      }
      
      const remainingSeconds = Math.max(0, Math.floor((targetCutoff.getTime() - now.getTime()) / 1000));
      
      return remainingSeconds;
    } catch (error) {
      return 0;
    }
  };

  useEffect(() => {
   
    // Reset when mealType or cutoff time changes
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (mealCutoffTime) {
      const newTimeRemaining = calculateTimeRemaining(mealCutoffTime);
    
      // Ensure we have a valid number
      if (isNaN(newTimeRemaining)) {
      
        setTimeRemaining(0);
        setIsActive(false);
      } else {
        setTimeRemaining(newTimeRemaining);

        if (newTimeRemaining > 0) {
         
          setIsActive(true);

          // Start countdown
          intervalRef.current = setInterval(() => {
            setTimeRemaining(prev => {
              // Ensure prev is a valid number
              if (isNaN(prev) || prev <= 0) {
              
                setIsActive(false);
                if (intervalRef.current) {
                  clearInterval(intervalRef.current);
                  intervalRef.current = null;
                }
                return 0;
              }
              
              const newRemaining = prev - 1;
              
              if (newRemaining <= 0) {
              
                setIsActive(false);
                if (intervalRef.current) {
                  clearInterval(intervalRef.current);
                  intervalRef.current = null;
                }
                return 0;
              }
              
              return newRemaining;
            });
          }, 1000);
        } else {
          setIsActive(false);
        }
      }
    } else {
      setIsActive(false);
      setTimeRemaining(0);
    }

    // Cleanup
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [mealTiming, mealCutoffTime, mealType]);

  // Format time function - IMPROVED with better NaN handling
  const formatTime = (seconds) => {
    // Handle NaN and invalid values more strictly
    if (typeof seconds !== 'number' || isNaN(seconds) || seconds <= 0) {
      return '00:00:00';
    }

    try {
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;

      const formatted = `${hours.toString().padStart(2, '0')}:${minutes
        .toString()
        .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      
      return formatted;
    } catch (error) {
      console.error('Error formatting time:', error);
      return '00:00:00';
    }
  };

  // Get meal-specific status
  const canRespond = mealTiming?.currentStatus?.allowed ?? false;
  const reason = mealTiming?.currentStatus?.reason;
  const isEnabled = mealTiming?.enabled ?? false;

  // Calculate formatted time with validation
  const formattedTimeValue = formatTime(timeRemaining);
  


  return {
    isActive,
    timeRemaining,
    formattedTime: formattedTimeValue,
    canRespond: canRespond && isEnabled,
    reason: !isEnabled ? `${mealType} service not available` : reason,
    cutoffTime: mealCutoffTime,
    isEnabled,
    isLoading: timing === null,
  };
};