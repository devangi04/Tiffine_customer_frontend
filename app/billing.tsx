import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  Modal,
  Animated,
  RefreshControl,
  TextInput,
  Platform
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../app/store/store';
import { 
  DashboardLoading, 
  DashboardBillingSkeleton,
  DashboardInlinePaymentLoading 
} from '@/components/loading';
import { 
  fetchMonthlyBill, 
  payMonthlyBill, 
  fetchBillOrPreview,
  generatePaymentDeepLink
} from '../app/store/slices/customerslice';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons, FontAwesome5, Feather } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { Text } from '@/components/ui/ztext';
import * as Linking from 'expo-linking';
import * as Clipboard from 'expo-clipboard';
import * as IntentLauncher from 'expo-intent-launcher';
import { generateInvoiceHTML } from '../components/invoice';

const { width, height } = Dimensions.get('window');

const BillingScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();

  const { 
    currentCustomer, 
    monthlyBill, 
    billingLoading,
    providerPreferences,
    responseHistory 
  } = useSelector((state: RootState) => state.customer);

  const [paymentAmount, setPaymentAmount] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [showPaymentOptions, setShowPaymentOptions] = useState(false);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Deep link states
  const [paymentLinkData, setPaymentLinkData] = useState<any>(null);
  const [generatingLink, setGeneratingLink] = useState(false);

  // Animation values
  const [monthModalAnim] = useState(new Animated.Value(0));
  const [yearModalAnim] = useState(new Animated.Value(0));
  const [backdropAnim] = useState(new Animated.Value(0));

  // Get provider meal service preferences
  const servesLunch = providerPreferences?.mealService?.lunch?.enabled || false;
  const servesDinner = providerPreferences?.mealService?.dinner?.enabled || false;
  const servesOnlyLunch = servesLunch && !servesDinner;
  const servesOnlyDinner = !servesLunch && servesDinner;
  const servesBoth = servesLunch && servesDinner;

  // Get provider pricing
  const lunchPrice = providerPreferences?.mealService?.lunch?.price || 0;
  const dinnerPrice = providerPreferences?.mealService?.dinner?.price || 0;
  const specialLunchPrice = providerPreferences?.mealService?.lunch?.specialPrice || lunchPrice * 2;
  const specialDinnerPrice = providerPreferences?.mealService?.dinner?.specialPrice || dinnerPrice * 2;

  // State for bill status
  const [billStatus, setBillStatus] = useState<{
    isActualBill: boolean;
    hasBillData: boolean;
    isLoading: boolean;
    lastUpdated: number;
  }>({
    isActualBill: false,
    hasBillData: false,
    isLoading: true,
    lastUpdated: Date.now()
  });

  // Helper function to determine bill status
  const determineBillStatus = (billData: any) => {
    if (!billData || Object.keys(billData).length === 0) {
      return {
        isActualBill: false,
        hasBillData: false,
        isLoading: false
      };
    }

    const isActual = 
      billData.preview === false ||
      billData.status === 'generated' ||
      billData.status === 'final' ||
      billData.isFinal === true ||
      billData.billing?.status === 'generated' ||
      billData.payments?.length > 0 ||
      (billData.billing && Object.keys(billData.billing).length > 0 && 
       billData.billing.totalAmount > 0);

    return {
      isActualBill: isActual,
      hasBillData: true,
      isLoading: false
    };
  };

  // Main data fetching function
  const fetchBillData = async (isRefresh = false) => {
    if (!currentCustomer?._id) return;
    
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setBillStatus(prev => ({ ...prev, isLoading: true }));
    }

    setLoadError(null);

    try {
      // Fetch bill data
      const result = await dispatch(
        fetchBillOrPreview({ 
          customerId: currentCustomer._id, 
          year: selectedYear, 
          month: selectedMonth 
        })
      ).unwrap();
      
      // Update bill status based on the result
      const status = determineBillStatus(result);
      setBillStatus({
        ...status,
        lastUpdated: Date.now()
      });
      
    } catch (error: any) {
      setLoadError(error.message || 'Failed to fetch bill data');
      setBillStatus({
        isActualBill: false,
        hasBillData: false,
        isLoading: false,
        lastUpdated: Date.now()
      });
    } finally {
      if (isRefresh) {
        setIsRefreshing(false);
      }
    }
  };

  // Also monitor Redux state changes
  useEffect(() => {
    if (monthlyBill && Object.keys(monthlyBill).length > 0) {
      const status = determineBillStatus(monthlyBill);
      // Only update if this is newer data (based on selected month/year)
      const billMonth = monthlyBill.month || monthlyBill.billing?.month;
      const billYear = monthlyBill.year || monthlyBill.billing?.year;
      
      if (billMonth === selectedMonth && billYear === selectedYear) {
        setBillStatus(prev => ({
          ...status,
          lastUpdated: Date.now()
        }));
      }
    }
  }, [monthlyBill, selectedMonth, selectedYear]);

  // Load data on mount and when month/year changes
  useEffect(() => {
    fetchBillData();
  }, [currentCustomer, selectedMonth, selectedYear]);

  // Helper function to get meal rate
  const getMealRate = (mealType: string, isSpecial: boolean = false): number => {
    if (mealType === 'lunch') {
      return isSpecial ? specialLunchPrice : lunchPrice;
    } else if (mealType === 'dinner') {
      return isSpecial ? specialDinnerPrice : dinnerPrice;
    }
    return 0;
  };

  // Generate payment link
  const handleGeneratePaymentLink = async () => {
    if (!currentCustomer?._id) return;
    
    if (remainingAmount <= 0) {
      Alert.alert('No Payment Due', 'There is no remaining amount to pay.');
      return;
    }

    try {
      setGeneratingLink(true);
      
      const result = await dispatch(
        generatePaymentDeepLink({
          customerId: currentCustomer._id,
          year: selectedYear,
          month: selectedMonth,
        })
      ).unwrap();

      setPaymentLinkData(result);
      showAppSelector(result);
      
    } catch (error: any) {
      if (error.includes('UPI ID not configured') || error.includes('not configured UPI payment')) {
        Alert.alert(
          'UPI Payment Not Available',
          'Your provider needs to set up UPI payment in their app. Please contact them or use cash payment.',
          [
            { text: 'Use Cash Payment', onPress: () => setShowPaymentOptions(true) },
            { text: 'OK', style: 'cancel' },
          ]
        );
      } else {
        Alert.alert('Error', error || 'Failed to generate payment link');
      }
    } finally {
      setGeneratingLink(false);
    }
  };

  const handleGenerateQRPayment = async () => {
    if (!currentCustomer?._id) return;
    
    if (remainingAmount > 2000) {
      Alert.alert(
        'Amount Exceeds Limit',
        `QR code payments are limited to ₹2,000.\n\nYour amount: ₹${remainingAmount}\n\nPlease use "Pay with UPI" option for direct app payment.`,
        [
          { 
            text: 'Use Direct UPI Payment', 
            onPress: handleGeneratePaymentLink 
          },
          { 
            text: 'Copy UPI ID Instead', 
            onPress: () => {
              if (paymentLinkData?.upiId) {
                const text = `UPI ID: ${paymentLinkData.upiId}\nAmount: ₹${remainingAmount}`;
                copyToClipboard(text);
                Alert.alert('Copied!', 'UPI ID copied. Use direct app payment.');
              } else {
                handleGeneratePaymentLink();
              }
            }
          },
          { text: 'Cancel' },
        ]
      );
      return;
    }

    try {
      setGeneratingLink(true);
      
      const result = await dispatch(
        generatePaymentDeepLink({
          customerId: currentCustomer._id,
          year: selectedYear,
          month: selectedMonth,
        })
      ).unwrap();

      setPaymentLinkData(result);
      
      if (result.canUseQRCode === false || result.amountExceedsQRCodeLimit) {
        Alert.alert(
          'QR Payment Not Available',
          'QR code payment is not available for this amount. Please use direct UPI payment.',
          [
            { 
              text: 'Use Direct UPI Payment', 
              onPress: () => showAppSelector(result) 
            },
            { text: 'OK' },
          ]
        );
        return;
      }
      
      showQRCodeModal(result);
      
    } catch (error: any) {
      Alert.alert(
        'Error', 
        error.message || 'Failed to generate QR code.',
        [{ text: 'Try UPI Payment', onPress: handleGeneratePaymentLink }]
      );
    } finally {
      setGeneratingLink(false);
    }
  };

  const showQRCodeModal = (paymentData: any) => {
    const upiId = paymentData.upiId;
    
    if (!upiId) {
      Alert.alert('Error', 'UPI ID not found. Please try again.');
      return;
    }

    const upiString = `upi://pay?pa=${upiId}&am=${remainingAmount}&cu=INR&tn=Tiffin Bill ${selectedMonth}/${selectedYear}`;
    
    Alert.alert(
      'Payment Options',
      `Pay ₹${remainingAmount} to ${paymentData.providerName || 'Provider'}`,
      [
        {
          text: 'Open UPI App Directly',
          onPress: () => openDirectUPILink(paymentData),
        },
        {
          text: 'Copy Payment Details',
          onPress: () => {
            const text = `UPI ID: ${upiId}\nAmount: ₹${remainingAmount}\nNote: Tiffin Bill ${selectedMonth}/${selectedYear}`;
            copyToClipboard(text);
            Alert.alert('Copied!', 'Payment details copied to clipboard');
          },
        },
        {
          text: 'Generate QR Code',
          onPress: () => {
            showQRCodeInstructions(upiString, paymentData);
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const showQRCodeInstructions = (qrData: string, paymentData: any) => {
    Alert.alert(
      'How to Use QR Code',
      `1. Open your UPI app\n2. Tap on "Scan QR Code"\n3. Ask your provider for their QR code\n\nOr use UPI ID directly:\n${paymentData.upiId}\n\nAmount: ₹${remainingAmount}`,
      [
        { 
          text: 'Copy UPI ID', 
          onPress: () => {
            copyToClipboard(paymentData.upiId);
            Alert.alert('Copied!', 'UPI ID copied to clipboard');
          } 
        },
        { 
          text: 'Open UPI App', 
          onPress: () => openDirectUPILink(paymentData) 
        },
        { text: 'OK' },
      ]
    );
  };

  const showAppSelector = (paymentData: any) => {
    const isLargeAmount = remainingAmount > 2000;
    
    if (!paymentData.upiId) {
      Alert.alert(
        'UPI ID Not Available',
        'Payment UPI ID is not configured. Please contact your provider.',
        [
          { text: 'Use Cash Payment', onPress: () => setShowPaymentOptions(true) },
          { text: 'OK', style: 'cancel' },
        ]
      );
      return;
    }

    const alertTitle = isLargeAmount 
      ? 'Direct UPI Payment Required' 
      : 'Choose Payment Method';
    
    const paymentNote = paymentData.paymentNote || `Tiffin Bill ${selectedMonth}/${selectedYear}`;
    
    const alertMessage = isLargeAmount
      ? `Pay ₹${remainingAmount}\n${paymentNote}`
      : `Pay ₹${remainingAmount}\n${paymentNote}`;

    const buttons = [
      {
        text: 'UPI Payment',
        onPress: () => {
          openDirectPaymentLink(paymentData.upiDeepLink, paymentData);
        },
      },
      {
        text: 'Google Pay',
        onPress: () => {
          openDirectPaymentLink(paymentData.gpayDeepLink, paymentData, 'com.google.android.apps.nbu.paisa.user');
        },
      },
      {
        text: 'PhonePe',
        onPress: () => {
          openDirectPaymentLink(paymentData.phonepeLink, paymentData, 'com.phonepe.app');
        },
      },
      {
        text: 'Copy UPI Details',
        onPress: () => {
          const text = `UPI ID: ${paymentData.upiId}\nAmount: ₹${remainingAmount}\nNote: ${paymentNote}`;
          copyToClipboard(text);
          Alert.alert('Copied!', 'Payment details copied to clipboard');
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ];

    const fullMessage = isLargeAmount 
      ? `${alertMessage}\n\n⚠️ Amount exceeds ₹2,000 QR code limit\nUse DIRECT UPI app payment`
      : alertMessage;

    Alert.alert(alertTitle, fullMessage, buttons);
  };

  const openUPIIntent = async (link: string) => {
    try {
      if (Platform.OS === "android") {
        await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
          data: link,
        });
        return true;
      } else {
        await Linking.openURL(link);
        return true;
      }
    } catch (error) {
      console.log("Intent error", error);
      return false;
    }
  };

  const openDirectPaymentLink = async (link: string, paymentData: any, packageName?: string) => {
    try {
      if (remainingAmount > 2000) {
        Alert.alert(
          "Important Instructions",
          `1. Tap "Open App" below
2. Complete payment in UPI app
3. Do NOT save QR code to gallery

Amount: ₹${remainingAmount}
UPI ID: ${paymentData.upiId}`,
          [
            {
              text: "Open UPI App",
              onPress: async () => {
                try {
                  const opened = await openUPIIntent(link);

                  if (opened) {
                    setTimeout(() => {
                      Alert.alert("Payment Reminder", "Return here after completing payment.", [
                        { text: "OK" },
                      ]);
                    }, 1000);
                  } else {
                    showManualUPIInstructions(paymentData);
                  }
                } catch (err) {
                  console.log("Error opening:", err);
                  showManualUPIInstructions(paymentData);
                }
              },
            },
            {
              text: "Copy Details",
              onPress: () => {
                const text = `UPI ID: ${paymentData.upiId}
Amount: ₹${remainingAmount}
Note: Tiffin Bill ${selectedMonth}/${selectedYear} (DIRECT-UPI-ONLY)`;
                copyToClipboard(text);
                Alert.alert("Copied!", "Paste in any UPI app.");
              },
            },
            { text: "Cancel" },
          ]
        );
      } else {
        const opened = await openUPIIntent(link);

        if (!opened) {
          if (packageName) {
            Linking.openURL(`market://details?id=${packageName}`);
          } else {
            showManualUPIInstructions(paymentData);
          }
        }
      }
    } catch (error) {
      console.error("Error:", error);
      Alert.alert("Error", "Could not open payment app");
    }
  };

  const showManualUPIInstructions = () => {
    if (!paymentLinkData?.upiId) {
      Alert.alert('Error', 'Payment information not available. Please generate payment link first.');
      return;
    }

    Alert.alert(
      'Manual Payment Instructions',
      `1. Open ANY UPI app (Google Pay, PhonePe, Paytm, BHIM, etc.)\n\n2. Send payment to:\nUPI ID: ${paymentLinkData.upiId}\nAmount: ₹${remainingAmount}\n\n3. Add note: "Tiffin Bill ${selectedMonth}/${selectedYear}"`,
      [
        {
          text: 'Copy All Details',
          onPress: () => {
            const text = `UPI ID: ${paymentLinkData.upiId}\nAmount: ₹${remainingAmount}\nNote: Tiffin Bill ${selectedMonth}/${selectedYear}`;
            copyToClipboard(text);
            Alert.alert('Copied!', 'All payment details copied to clipboard');
          },
        },
        { text: 'OK' },
      ]
    );
  };

  const copyToClipboard = async (text: string) => {
    try {
      await Clipboard.setStringAsync(text);
      Alert.alert('Copied!', 'Link copied to clipboard');
    } catch (error) {
      Alert.alert('Error', 'Failed to copy to clipboard');
    }
  };

  // Safely extract values from billing data
  const billingData = monthlyBill || {};
  
  // Extract data from either preview or actual bill
  const lunchCount = billingData?.lunchCount || billingData?.billing?.breakdown?.lunch?.count || 0;
  const dinnerCount = billingData?.dinnerCount || billingData?.billing?.breakdown?.dinner?.count || 0;
  const specialLunchCount = billingData?.specialLunchCount || 0;
  const specialDinnerCount = billingData?.specialDinnerCount || 0;
  const lunchAmount = billingData?.lunchAmount || billingData?.billing?.breakdown?.lunch?.amount || 0;
  const dinnerAmount = billingData?.dinnerAmount || billingData?.billing?.breakdown?.dinner?.amount || 0;
  const specialLunchAmount = billingData?.specialLunchAmount || 0;
  const specialDinnerAmount = billingData?.specialDinnerAmount || 0;
  
  // Calculate regular amounts
  const regularLunchCount = Math.max(0, lunchCount - specialLunchCount);
  const regularDinnerCount = Math.max(0, dinnerCount - specialDinnerCount);

  // FIXED: Calculate amounts using correct rates
  const regularLunchAmount = regularLunchCount * lunchPrice;
  const regularDinnerAmount = regularDinnerCount * dinnerPrice;

  const totalTiffins = billingData?.tiffinCount || lunchCount + dinnerCount || 0;
  const totalAmount = billingData?.totalAmount || billingData?.billing?.totalAmount || 0;
  const paidAmount = billingData?.paidAmount || 0;
  const remainingAmount = Math.max(0, totalAmount - paidAmount);
  const isFullyPaid = billingData?.isFullyPaid || remainingAmount <= 0 || false;

  // Check if this is an archived bill (previous months)
  const now = new Date();
  const isCurrentMonth = selectedYear === now.getFullYear() && selectedMonth === now.getMonth() + 1;
  const isPastMonth = selectedYear < now.getFullYear() || 
                      (selectedYear === now.getFullYear() && selectedMonth < now.getMonth() + 1);

  // Calculate payment percentage
  const paymentPercentage = totalAmount > 0
    ? Math.min(100, (paidAmount / totalAmount) * 100).toFixed(0)
    : 0;

  // Determine if we have valid bill data
  const hasValidBillData = billStatus.hasBillData && (totalTiffins > 0 || totalAmount > 0);

  // FIXED: Billing calculations with correct rates
  const billingCalculations = [];

  // Regular Lunch
  if (servesLunch && regularLunchCount > 0) {
    billingCalculations.push({
      type: 'regular',
      mealType: 'lunch',
      count: regularLunchCount,
      rate: lunchPrice,
      amount: regularLunchAmount,
      label: 'Regular Lunch'
    });
  }

  // Special Lunch
  if (servesLunch && specialLunchCount > 0) {
    const amount = specialLunchCount * specialLunchPrice;
    billingCalculations.push({
      type: 'special',
      mealType: 'lunch',
      count: specialLunchCount,
      rate: specialLunchPrice,
      amount: amount,
      label: 'Special Lunch'
    });
  }

  // Regular Dinner
  if (servesDinner && regularDinnerCount > 0) {
    billingCalculations.push({
      type: 'regular',
      mealType: 'dinner',
      count: regularDinnerCount,
      rate: dinnerPrice,
      amount: regularDinnerAmount,
      label: 'Regular Dinner'
    });
  }

  // Special Dinner
  if (servesDinner && specialDinnerCount > 0) {
    const amount = specialDinnerCount * specialDinnerPrice;
    billingCalculations.push({
      type: 'special',
      mealType: 'dinner',
      count: specialDinnerCount,
      rate: specialDinnerPrice,
      amount: amount,
      label: 'Special Dinner'
    });
  }

  // For actual bills, get breakdown from billing data
  if (billingData?.billing?.breakdown && billingCalculations.length === 0) {
    const { breakdown } = billingData.billing;
    
    if (breakdown.lunch?.count > 0) {
      billingCalculations.push({
        type: 'regular',
        mealType: 'lunch',
        count: breakdown.lunch.count,
        rate: breakdown.lunch.rate || lunchPrice,
        amount: breakdown.lunch.amount,
        label: breakdown.lunch.isSpecial ? 'Special Lunch' : 'Lunch'
      });
    }
    
    if (breakdown.dinner?.count > 0) {
      billingCalculations.push({
        type: 'regular',
        mealType: 'dinner',
        count: breakdown.dinner.count,
        rate: breakdown.dinner.rate || dinnerPrice,
        amount: breakdown.dinner.amount,
        label: breakdown.dinner.isSpecial ? 'Special Dinner' : 'Dinner'
      });
    }
  }

  // Get meal stats
  const getMealStats = () => {
    const stats = [];
    
    if (servesLunch && lunchCount > 0) {
      stats.push({
        label: 'Lunch',
        value: lunchCount,
        icon: 'sunny',
        color: '#F59E0B'
      });
    }
    
    if (servesDinner && dinnerCount > 0) {
      stats.push({
        label: 'Dinner',
        value: dinnerCount,
        icon: 'moon',
        color: '#7C3AED'
      });
    }
    
    if (totalTiffins > 0) {
      stats.push({
        label: 'Total',
        value: totalTiffins,
        icon: 'fast-food',
        color: '#e71515ff'
      });
    }
    
    return stats;
  };

  const mealStats = getMealStats();

  const downloadInvoice = async () => {
    if (!hasValidBillData) {
      Alert.alert('Error', 'No bill data available to download');
      return;
    }

    try {
      setDownloadingInvoice(true);
      
      const html = generateInvoiceHTML(
        monthlyBill,
        currentCustomer,
        providerPreferences,
        selectedMonth,
        selectedYear,
        billingCalculations,
        totalTiffins,
        totalAmount,
        paidAmount,
        remainingAmount,
        servesOnlyLunch,
        servesOnlyDinner,
        servesBoth,
        lunchAmount,
        dinnerAmount,
        specialLunchAmount,
        specialDinnerAmount,
        regularLunchAmount,
        regularDinnerAmount
      );
      
      const { uri } = await Print.printToFileAsync({ 
        html,
        base64: false 
      });
      
      const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      const monthName = months[selectedMonth - 1];
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Invoice - ${monthName} ${selectedYear}`,
          UTI: 'com.adobe.pdf'
        });
      } else {
        Alert.alert(
          'Invoice Generated', 
          'Invoice has been generated successfully!',
          [{ text: 'OK' }]
        );
      }
      
    } catch (error: any) {
      Alert.alert(
        'Error', 
        error.message || 'Failed to generate invoice',
        [{ text: 'OK' }]
      );
    } finally {
      setDownloadingInvoice(false);
    }
  };

  const handlePay = async (method: string) => {
    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid payment amount');
      return;
    }

    if (parseFloat(paymentAmount) > remainingAmount) {
      Alert.alert('Invalid Amount', 'Payment amount cannot exceed remaining balance');
      return;
    }

    if (isCurrentMonth && !billStatus.isActualBill) {
      Alert.alert('Info', 'Payments can only be made after the bill is generated at the end of the month.');
      return;
    }

    try {
      setIsProcessingPayment(true);
      
      await dispatch(
        payMonthlyBill({
          customerId: currentCustomer!._id!,
          year: selectedYear,
          month: selectedMonth,
          amount: parseFloat(paymentAmount),
          method,
        })
      ).unwrap();

      Alert.alert('Success', 'Payment processed successfully!');
      setPaymentAmount('');
      setShowPaymentOptions(false);
      
      await fetchBillData();
      
    } catch (error: any) {
      Alert.alert('Payment Failed', error || 'Failed to process payment');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const showBillDetails = () => {
    if (!hasValidBillData) {
      Alert.alert('No Data', 'No bill details available for the selected period');
      return;
    }

    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const monthName = months[selectedMonth - 1];

    const serviceType = servesOnlyLunch 
      ? 'Lunch Only Service' 
      : servesOnlyDinner 
      ? 'Dinner Only Service' 
      : 'Lunch & Dinner Service';

    const billType = billStatus.isActualBill ? 'Final Bill' : isCurrentMonth ? 'Current Month Preview' : 'Historical Bill';

    Alert.alert(
      'Bill Details',
      `Billing Period: ${monthName} ${selectedYear}\n` +
      `Bill Type: ${billType}\n` +
      `Service Type: ${serviceType}\n\n` +
      `${servesLunch ? `Lunches: ${lunchCount}\n` : ''}` +
      `${servesDinner ? `Dinners: ${dinnerCount}\n` : ''}` +
      `Regular Lunch Amount: ₹${regularLunchAmount}\n` +
      `Special Lunch Amount: ₹${specialLunchAmount}\n` +
      `Regular Dinner Amount: ₹${regularDinnerAmount}\n` +
      `Special Dinner Amount: ₹${specialDinnerAmount}\n` +
      `Total Amount: ₹${totalAmount}\n` +
      `Paid Amount: ₹${paidAmount}\n` +
      `Remaining Amount: ₹${remainingAmount}\n` +
      `Status: ${isFullyPaid ? 'Fully Paid' : 'Pending Payment'}`,
      [{ text: 'OK' }]
    );
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  const handleMonthSelect = (month: number) => {
    setSelectedMonth(month);
    closeMonthPicker();
    setPaymentAmount('');
    setShowPaymentOptions(false);
    // Reset bill status when month changes
    setBillStatus({
      isActualBill: false,
      hasBillData: false,
      isLoading: true,
      lastUpdated: Date.now()
    });
  };

  const handleYearSelect = (year: number) => {
    setSelectedYear(year);
    closeYearPicker();
    setPaymentAmount('');
    setShowPaymentOptions(false);
    // Reset bill status when year changes
    setBillStatus({
      isActualBill: false,
      hasBillData: false,
      isLoading: true,
      lastUpdated: Date.now()
    });
  };

  const openMonthPicker = () => {
    setShowMonthPicker(true);
    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(monthModalAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const openYearPicker = () => {
    setShowYearPicker(true);
    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(yearModalAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeMonthPicker = () => {
    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(monthModalAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => setShowMonthPicker(false));
  };

  const closeYearPicker = () => {
    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(yearModalAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => setShowYearPicker(false));
  };

  const getEmptyStateMessage = () => {
    if (billStatus.isLoading) {
      return {
        title: 'Loading...',
        text: 'Fetching billing information'
      };
    }

    const serviceType = servesOnlyLunch 
      ? 'lunch' 
      : servesOnlyDinner 
      ? 'dinner' 
      : 'tiffin';

    return {
      title: `No ${serviceType.charAt(0).toUpperCase() + serviceType.slice(1)} Data`,
      text: `No ${serviceType} billing information available for ${months[selectedMonth - 1]} ${selectedYear}`
    };
  };

  // Function to determine if preview should be shown - FIXED LOGIC
  const shouldShowPreview = (): boolean => {
    // If loading, don't show anything yet
    if (billStatus.isLoading) return false;
    
    // If no bill data, don't show preview
    if (!billStatus.hasBillData) return false;
    
    // If it's an actual bill, don't show preview
    if (billStatus.isActualBill) return false;
    
    // Only show preview for current month
    if (!isCurrentMonth) return false;
    
    // Only show if we have valid data
    if (!hasValidBillData) return false;
    
    return true;
  };

  // Function to determine if final bill should be shown
  const shouldShowFinalBill = (): boolean => {
    // If loading, don't show anything yet
    if (billStatus.isLoading) return false;
    
    // Must have bill data
    if (!billStatus.hasBillData) return false;
    
    // Must be an actual bill
    if (!billStatus.isActualBill) return false;
    
    // Must have valid data
    if (!hasValidBillData) return false;
    
    return true;
  };

  // Modal animations
  const monthModalTranslateY = monthModalAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [300, 0],
  });

  const yearModalTranslateY = yearModalAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [300, 0],
  });

  const backdropOpacity = backdropAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.5],
  });

  const emptyState = getEmptyStateMessage();

  if (billStatus.isLoading && !isRefreshing) {
    return (
      <DashboardLoading 
        title="Loading billing details..."
        subtitle="Fetching your bill information"
        showHeader={false}
      />
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={styles.scrollContentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => fetchBillData(true)}
            colors={['#e71515ff']}
            tintColor="#e71515ff"
          />
        }
      >
        {/* Error State */}
        {loadError && !billStatus.isLoading && (
          <View style={styles.errorState}>
            <Ionicons name="warning-outline" size={48} color="#EF4444" />
            <Text style={styles.errorText}>{loadError}</Text>
            <TouchableOpacity 
              style={styles.retryButton}
              onPress={() => fetchBillData()}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Period Selector Card */}
        <View style={styles.periodCard}>
          <View style={styles.periodHeader}>
            <View style={styles.periodTitleContainer}>
              <Ionicons name="calendar" size={20} color="#e71515ff" />
              <Text style={styles.periodTitle}>Billing Period</Text>
              
              {/* Show badges based on actual bill status - FIXED LOGIC */}
              {shouldShowFinalBill() && (
                <View style={styles.billTypeBadge}>
                  <Text style={styles.billTypeText}>Final Bill</Text>
                </View>
              )}
              
              {shouldShowPreview() && (
                <View style={styles.previewBadge}>
                  <Text style={styles.previewText}>Preview</Text>
                </View>
              )}
            </View>
          </View>

          {servesOnlyLunch || servesOnlyDinner ? (
            <View style={styles.serviceTypeIndicator}>
              <Ionicons 
                name={servesOnlyLunch ? "sunny" : "moon"} 
                size={14} 
                color="#8B5CF6" 
              />
              <Text style={styles.serviceTypeText}>
                {servesOnlyLunch ? 'Lunch Only Service' : 'Dinner Only Service'}
              </Text>
            </View>
          ) : null}

          <View style={styles.pickerContainer}>
            <View style={styles.pickerWrapper}>
              <Text style={styles.pickerLabel}>Month</Text>
              <TouchableOpacity 
                style={styles.pickerBox}
                onPress={openMonthPicker}
              >
                <Text style={styles.pickerText}>{months[selectedMonth - 1]}</Text>
                <Ionicons name="chevron-down" size={16} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.pickerWrapper}>
              <Text style={styles.pickerLabel}>Year</Text>
              <TouchableOpacity 
                style={styles.pickerBox}
                onPress={openYearPicker}
              >
                <Text style={styles.pickerText}>{selectedYear}</Text>
                <Ionicons name="chevron-down" size={16} color="#64748b" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Show skeleton while refreshing */}
        {isRefreshing && !billStatus.isLoading ? (
          <DashboardBillingSkeleton />
        ) : !hasValidBillData && !billStatus.isLoading ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="receipt-outline" size={48} color="#94a3b8" />
            </View>
            <Text style={styles.emptyTitle}>{emptyState.title}</Text>
            <Text style={styles.emptyText}>{emptyState.text}</Text>
            {isPastMonth && !billStatus.isActualBill && (
              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={20} color="#3B82F6" />
                <Text style={styles.infoText}>
                  Bill was not generated for this month
                </Text>
              </View>
            )}
            {servesOnlyLunch || servesOnlyDinner ? (
              <View style={styles.providerInfo}>
                <Text style={styles.providerInfoText}>
                  {servesOnlyLunch 
                    ? 'Your provider only serves lunch' 
                    : 'Your provider only serves dinner'
                  }
                </Text>
              </View>
            ) : null}
          </View>
        ) : (
          <>
            {/* Balance Overview Card */}
            <View style={styles.balanceCard}>
              <View style={styles.balanceHeader}>
                <View>
                  <Text style={styles.balanceLabel}>Total Amount Due</Text>
                  <Text style={styles.balanceAmount}>₹{remainingAmount}</Text>
                </View>
                <View style={[
                  styles.statusBadge,
                  isFullyPaid ? styles.statusPaid : styles.statusPending,
                ]}>
                  <Ionicons 
                    name={isFullyPaid ? "checkmark-circle" : "time"} 
                    size={16} 
                    color="#fff" 
                  />
                  <Text style={styles.statusText}>
                    {isFullyPaid ? 'Paid' : 'Pending'}
                  </Text>
                </View>
              </View>

              {totalAmount > 0 && (
                <View style={styles.progressContainer}>
                  <View style={styles.progressLabels}>
                    <Text style={styles.progressLabel}>Payment Progress</Text>
                    <Text style={styles.progressPercentage}>{paymentPercentage}%</Text>
                  </View>
                  <View style={styles.progressBar}>
                    <View 
                      style={[
                        styles.progressFill,
                        { width: `${paymentPercentage}%` }
                      ]} 
                    />
                  </View>
                  <View style={styles.progressAmounts}>
                    <Text style={styles.paidAmount}>₹{paidAmount} paid</Text>
                    <Text style={styles.remainingAmount}>₹{remainingAmount} due</Text>
                  </View>
                </View>
              )}

              {mealStats.length > 0 && (
                <View style={styles.statsContainer}>
                  {mealStats.map((stat, index) => (
                    <React.Fragment key={stat.label}>
                      <View style={styles.statItem}>
                        <Ionicons name={stat.icon as any} size={20} color={stat.color} />
                        <Text style={styles.statValue}>{stat.value}</Text>
                        <Text style={styles.statLabel}>{stat.label}</Text>
                      </View>
                      {index < mealStats.length - 1 && (
                        <View style={styles.statDivider} />
                      )}
                    </React.Fragment>
                  ))}
                </View>
              )}
            </View>

            {/* Billing Calculation Section */}
            {billingCalculations.length > 0 && (
              <View style={styles.calculationSection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Billing Calculation</Text>
                  <View style={styles.totalDaysBadge}>
                    <Text style={styles.totalDaysText}>{totalTiffins} Days</Text>
                  </View>
                </View>

                <View style={styles.calculationTable}>
                  {/* Table Header */}
                  <View style={styles.tableHeader}>
                    <Text style={[styles.tableHeaderText, styles.mealTypeColumn]}>Meal Type</Text>
                    <Text style={[styles.tableHeaderText, styles.daysColumn]}>Days</Text>
                    <Text style={[styles.tableHeaderText, styles.rateColumn]}>Rate</Text>
                    <Text style={[styles.tableHeaderText, styles.amountColumn]}>Amount</Text>
                  </View>

                  {/* Calculation Rows */}
                  {billingCalculations.map((item, index) => (
                    <View key={index} style={[
                      styles.calculationRow,
                      item.type === 'special' && styles.specialRow
                    ]}>
                      <Text style={[styles.calculationText, styles.mealTypeColumn, item.type === 'special' && styles.specialText]}>
                        {item.label}
                      </Text>
                      <Text style={[styles.calculationText, styles.daysColumn]}>{item.count}</Text>
                      <Text style={[styles.calculationText, styles.rateColumn]}>₹{item.rate}</Text>
                      <Text style={[styles.calculationText, styles.amountColumn, styles.amountText]}>
                        ₹{item.amount}
                      </Text>
                    </View>
                  ))}

                  {/* Subtotal Rows if both lunch and dinner */}
                  {servesBoth && lunchAmount > 0 && dinnerAmount > 0 && (
                    <>
                      <View style={styles.subtotalRow}>
                        <Text style={[styles.calculationText, styles.mealTypeColumn, styles.subtotalText]}>
                          Lunch Subtotal
                        </Text>
                        <Text style={[styles.calculationText, styles.daysColumn]}></Text>
                        <Text style={[styles.calculationText, styles.rateColumn]}></Text>
                        <Text style={[styles.calculationText, styles.amountColumn, styles.subtotalAmount]}>
                          ₹{lunchAmount}
                        </Text>
                      </View>
                      <View style={styles.subtotalRow}>
                        <Text style={[styles.calculationText, styles.mealTypeColumn, styles.subtotalText]}>
                          Dinner Subtotal
                        </Text>
                        <Text style={[styles.calculationText, styles.daysColumn]}></Text>
                        <Text style={[styles.calculationText, styles.rateColumn]}></Text>
                        <Text style={[styles.calculationText, styles.amountColumn, styles.subtotalAmount]}>
                          ₹{dinnerAmount}
                        </Text>
                      </View>
                    </>
                  )}

                  {/* Total Row */}
                  {totalAmount > 0 && (
                    <View style={styles.totalRow}>
                      <Text style={[styles.calculationText, styles.mealTypeColumn, styles.totalText]}>
                        GRAND TOTAL
                      </Text>
                      <Text style={[styles.calculationText, styles.daysColumn]}></Text>
                      <Text style={[styles.calculationText, styles.rateColumn]}></Text>
                      <Text style={[styles.calculationText, styles.amountColumn, styles.totalAmount]}>
                        ₹{totalAmount}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* Quick Actions */}
            <View style={styles.actionsContainer}>
              {hasValidBillData && totalAmount > 0 && (
                <TouchableOpacity 
                  style={styles.actionButton} 
                  onPress={downloadInvoice}
                  disabled={downloadingInvoice}
                >
                  <View style={[styles.actionIcon, styles.invoiceIcon]}>
                    {downloadingInvoice ? (
                      <DashboardInlinePaymentLoading title="Generating..." />
                    ) : (
                      <Ionicons name="document-text" size={24} color="#e71515ff" />
                    )}
                  </View>
                  <Text style={styles.actionText}>
                    {downloadingInvoice ? 'Generating...' : 'Download Invoice'}
                  </Text>
                </TouchableOpacity>
              )}

              {hasValidBillData && (
                <TouchableOpacity style={styles.actionButton} onPress={showBillDetails}>
                  <View style={[styles.actionIcon, styles.detailsIcon]}>
                    <Ionicons name="information-circle" size={24} color="#e71515ff" />
                  </View>
                  <Text style={styles.actionText}>Bill Details</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Payment Section - Only show if bill is actual (not preview) and not fully paid */}
            {billStatus.isActualBill && !isFullyPaid && remainingAmount > 0 && (
              <View style={styles.paymentSection}>
                <Text style={styles.sectionTitle}>Make Payment</Text>
                
                {/* Payment Status */}
                <View style={styles.paymentStatusBox}>
                  <Ionicons name="wallet-outline" size={24} color="#e71515ff" />
                  <View style={styles.paymentStatusText}>
                    <Text style={styles.paymentAmountDue}>₹{remainingAmount} Due</Text>
                    <Text style={styles.paymentNote}>
                      {remainingAmount > 2000 
                        ? "For payments above ₹2,000, use direct UPI payment" 
                        : "Choose a payment method below"}
                    </Text>
                  </View>
                </View>

                {/* Payment Methods */}
                <View style={styles.paymentMethodsContainer}>
                  <TouchableOpacity
                    style={styles.paymentMethodCard}
                    onPress={handleGeneratePaymentLink}
                    disabled={generatingLink}
                  >
                    <View style={styles.paymentMethodIconContainer}>
                      <Ionicons name="phone-portrait" size={28} color="#0aa123" />
                    </View>
                    <View style={styles.paymentMethodDetails}>
                      <Text style={styles.paymentMethodTitle}>Pay with UPI</Text>
                      <Text style={styles.paymentMethodSubtitle}>
                        Google Pay, PhonePe, Paytm, or any UPI app
                      </Text>
                      <Text style={styles.paymentMethodInfo}>
                        Direct app-to-app payment (No ₹2,000 limit)
                      </Text>
                    </View>
                    {generatingLink ? (
                      <ActivityIndicator size="small" color="#e71515ff" />
                    ) : (
                      <Ionicons name="chevron-forward" size={20} color="#64748b" />
                    )}
                  </TouchableOpacity>

                  {remainingAmount <= 2000 && (
                    <TouchableOpacity
                      style={[styles.paymentMethodCard, styles.qrMethodCard]}
                      onPress={handleGenerateQRPayment}
                    >
                      <View style={styles.paymentMethodIconContainer}>
                        <Ionicons name="qr-code" size={28} color="#e71515ff" />
                      </View>
                      <View style={styles.paymentMethodDetails}>
                        <Text style={styles.paymentMethodTitle}>Scan QR Code</Text>
                        <Text style={styles.paymentMethodSubtitle}>
                          Scan QR code with any UPI app
                        </Text>
                        <Text style={styles.paymentMethodInfo}>
                          Only for payments up to ₹2,000
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={20} color="#64748b" />
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={[styles.paymentMethodCard, styles.cashMethodCard]}
                    onPress={() => handlePay('cash')}
                  >
                    <View style={styles.paymentMethodIconContainer}>
                      <Ionicons name="cash" size={28} color="#10B981" />
                    </View>
                    <View style={styles.paymentMethodDetails}>
                      <Text style={styles.paymentMethodTitle}>Pay with Cash</Text>
                      <Text style={styles.paymentMethodSubtitle}>
                        Mark as paid after cash payment
                      </Text>
                      <Text style={styles.paymentMethodInfo}>
                        Contact provider for cash payment
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#64748b" />
                  </TouchableOpacity>
                </View>

                {/* Important Notice */}
                {remainingAmount > 2000 && (
                  <View style={styles.importantNotice}>
                    <Ionicons name="information-circle" size={20} color="#F59E0B" />
                    <Text style={styles.noticeText}>
                      For payments above ₹2,000, use "Pay with UPI" option to avoid gallery QR code restrictions
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Payment History - Only show for actual bills */}
            {billStatus.isActualBill && monthlyBill?.payments && monthlyBill.payments.length > 0 && (
              <View style={styles.historySection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Payment History</Text>
                  <View style={styles.paymentCount}>
                    <Text style={styles.paymentCountText}>{monthlyBill.payments.length}</Text>
                  </View>
                </View>

                {monthlyBill.payments.map((payment: any, index: number) => (
                  <View key={index} style={styles.paymentItem}>
                    <View style={styles.paymentLeft}>
                      <View style={[
                        styles.paymentIcon,
                        payment.method === 'cash' 
                          ? styles.cashPayment 
                          : payment.method === 'upi' 
                          ? styles.upiPayment 
                          : styles.cardPayment
                      ]}>
                        {payment.method === 'cash' ? (
                          <FontAwesome5 name="money-bill-wave" size={16} color="#0aa123" />
                        ) : payment.method === 'upi' ? (
                          <FontAwesome5 name="mobile-alt" size={16} color="#0aa123" />
                        ) : (
                          <FontAwesome5 name="credit-card" size={14} color="#0aa123" />
                        )}
                      </View>
                      <View style={styles.paymentDetails}>
                        <Text style={styles.paymentAmount}>₹{payment.amount}</Text>
                        <Text style={styles.paymentMethod}>
                          {payment.method?.charAt(0).toUpperCase() + payment.method?.slice(1) || 'Payment'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.paymentRight}>
                      <Text style={styles.paymentDate}>
                        {new Date(payment.paidOn || payment.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </Text>
                      <Text style={styles.paymentTime}>
                        {new Date(payment.paidOn || payment.createdAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true,
                        })}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Month Picker Modal */}
      <Modal
        visible={showMonthPicker}
        transparent
        animationType="none"
        onRequestClose={closeMonthPicker}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity 
            style={styles.modalBackdrop}
            onPress={closeMonthPicker}
          >
            <Animated.View style={[styles.modalBackdrop, { opacity: backdropOpacity }]} />
          </TouchableOpacity>
          
          <Animated.View 
            style={[
              styles.modalContent,
              { transform: [{ translateY: monthModalTranslateY }] }
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Month</Text>
              <TouchableOpacity onPress={closeMonthPicker} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.pickerList}>
              {months.map((month, index) => (
                <TouchableOpacity
                  key={month}
                  style={[
                    styles.pickerItem,
                    selectedMonth === index + 1 && styles.pickerItemSelected
                  ]}
                  onPress={() => handleMonthSelect(index + 1)}
                >
                  <Text style={[
                    styles.pickerItemText,
                    selectedMonth === index + 1 && styles.pickerItemTextSelected
                  ]}>
                    {month}
                  </Text>
                  {selectedMonth === index + 1 && (
                    <Ionicons name="checkmark" size={20} color="#e71515ff" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>

      {/* Year Picker Modal */}
      <Modal
        visible={showYearPicker}
        transparent
        animationType="none"
        onRequestClose={closeYearPicker}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity 
            style={styles.modalBackdrop}
            onPress={closeYearPicker}
          >
            <Animated.View style={[styles.modalBackdrop, { opacity: backdropOpacity }]} />
          </TouchableOpacity>
          
          <Animated.View 
            style={[
              styles.modalContent,
              { transform: [{ translateY: yearModalTranslateY }] }
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Year</Text>
              <TouchableOpacity onPress={closeYearPicker} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.pickerList}>
              {years.map((year) => (
                <TouchableOpacity
                  key={year}
                  style={[
                    styles.pickerItem,
                    selectedYear === year && styles.pickerItemSelected
                  ]}
                  onPress={() => handleYearSelect(year)}
                >
                  <Text style={[
                    styles.pickerItemText,
                    selectedYear === year && styles.pickerItemTextSelected
                  ]}>
                    {year}
                  </Text>
                  {selectedYear === year && (
                    <Ionicons name="checkmark" size={20} color="#e71515ff" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
};

// Styles remain exactly the same as in your original code
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  errorState: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    margin: 16,
  },
  errorText: {
    color: '#EF4444',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    marginVertical: 12,
    marginHorizontal: 20,
  },
  retryButton: {
    backgroundColor: '#e71515ff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  scrollContent: {
    flex: 1,
  },
  scrollContentContainer: {
    padding: 16,
    paddingTop: 20,
    paddingBottom: 100,
  },
  periodCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  periodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  periodTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  periodTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
  },
  selectedPeriod: {
    fontSize: 15,
    fontWeight: '600',
    color: '#e71515ff',
  },
  serviceTypeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  serviceTypeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8B5CF6',
  },
  pickerContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  pickerWrapper: {
    flex: 1,
  },
  pickerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 6,
  },
  pickerBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  pickerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#00000054',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '60%',
    minHeight: '40%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  closeButton: {
    padding: 4,
  },
  pickerList: {
    maxHeight: 300,
  },
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  pickerItemSelected: {
    backgroundColor: '#fdf1f0bf',
  },
  pickerItemText: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '500',
  },
  pickerItemTextSelected: {
    color: '#e71515ff',
    fontWeight: '700',
  },
  emptyState: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  providerInfo: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#8B5CF6',
    marginBottom: 16,
  },
  providerInfoText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
    textAlign: 'center',
  },
  balanceCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  balanceLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1e293b',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  statusPaid: {
    backgroundColor: '#10b981',
  },
  statusPending: {
    backgroundColor: '#f59e0b',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  progressContainer: {
    marginBottom: 20,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  progressPercentage: {
    fontSize: 13,
    fontWeight: '700',
    color: '#e71515ff',
  },
  progressBar: {
    height: 6,
    backgroundColor: '#e2e8f0',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#e71515ff',
    borderRadius: 3,
  },
  progressAmounts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  paidAmount: {
    fontSize: 12,
    color: '#e71515ff',
    fontWeight: '600',
  },
  remainingAmount: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 2,
  },
  statLabel: {
    fontSize: 15,
    color: '#64748b',
    fontWeight: '600',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#e2e8f0',
  },
  calculationSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  totalDaysBadge: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  totalDaysText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0369a1',
  },
  calculationTable: {
    marginTop: 16,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tableHeaderText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  mealTypeColumn: {
    flex: 3,
    textAlign: 'left',
  },
  daysColumn: {
    flex: 1,
    textAlign: 'center',
  },
  rateColumn: {
    flex: 1,
    textAlign: 'center',
  },
  amountColumn: {
    flex: 2,
    textAlign: 'right',
  },
  calculationRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    alignItems: 'center',
  },
  specialRow: {
    backgroundColor: '#fef7cd',
  },
  calculationText: {
    fontSize: 14,
    color: '#475569',
    fontWeight: '500',
  },
  specialText: {
    color: '#d97706',
    fontWeight: '600',
  },
  amountText: {
    fontWeight: '600',
    color: '#1e293b',
  },
  subtotalRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    alignItems: 'center',
  },
  subtotalText: {
    fontWeight: '700',
    color: '#475569',
  },
  subtotalAmount: {
    fontWeight: '700',
    color: '#1e293b',
    fontSize: 15,
  },
  totalRow: {
    flexDirection: 'row',
    paddingVertical: 16,
    paddingHorizontal: 8,
    backgroundColor: '#fdf4f0ff',
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    borderTopWidth: 2,
    borderTopColor: '#e71515ff',
    alignItems: 'center',
  },
  totalText: {
    fontWeight: '800',
    color: '#1e293b',
    fontFamily: 'Times New Roman',
    fontSize: 15,
  },
  totalAmount: {
    fontWeight: '800',
    color: '#e71515ff',
    fontSize: 18,
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  invoiceIcon: {
    backgroundColor: '#f0fdf4',
  },
  detailsIcon: {
    backgroundColor: '#f0f9ff',
  },
  actionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  paymentSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  paymentStatusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fdf4f0ff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#e71515ff',
  },
  paymentStatusText: {
    marginLeft: 12,
    flex: 1,
  },
  paymentAmountDue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 4,
  },
  paymentNote: {
    fontSize: 13,
    color: '#64748b',
  },
  paymentMethodsContainer: {
    gap: 12,
    marginBottom: 20,
  },
  paymentMethodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
  },
  qrMethodCard: {
    borderColor: '#f0f7ff',
    backgroundColor: '#f0f7ff',
  },
  cashMethodCard: {
    borderColor: '#d1fae5',
    backgroundColor: '#f0fdf4',
  },
  paymentMethodIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  paymentMethodDetails: {
    flex: 1,
  },
  paymentMethodTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
  },
  paymentMethodSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 4,
  },
  paymentMethodInfo: {
    fontSize: 11,
    color: '#94a3b8',
    fontStyle: 'italic',
  },
  importantNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#fffbeb',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  noticeText: {
    fontSize: 12,
    color: '#92400E',
    marginLeft: 8,
    flex: 1,
    lineHeight: 16,
  },
  amountInputContainer: {
    marginBottom: 20,
  },
  amountLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  amountInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e71515ff',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  currencySymbol: {
    fontSize: 24,
    fontWeight: '700',
    color: '#e71515ff',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: '700',
    color: '#1e293b',
    paddingVertical: 14,
  },
  quickAmounts: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  quickAmountButton: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
  },
  quickAmountText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  maxAmount: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'right',
  },
  continueButton: {
    backgroundColor: '#e71515ff',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  continueButtonDisabled: {
    backgroundColor: '#cbd5e1',
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  paymentMethods: {
    gap: 12,
  },
  methodsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 8,
  },
  methodButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
  },
  methodInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  methodIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  upiIcon: {
    backgroundColor: '#e0f2fe',
  },
  cardIcon: {
    backgroundColor: '#fef3c7',
  },
  cashIcon: {
    backgroundColor: '#dcfce7',
  },
  methodDetails: {
    flex: 1,
  },
  methodName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
  },
  methodDescription: {
    fontSize: 12,
    color: '#64748b',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    gap: 6,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  historySection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  paymentCount: {
    backgroundColor: '#e0f2fe',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0369a1',
  },
  paymentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  paymentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  paymentIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cashPayment: {
    backgroundColor: '#dcfce7',
  },
  upiPayment: {
    backgroundColor: '#e0f2fe',
  },
  cardPayment: {
    backgroundColor: '#fef3c7',
  },
  paymentDetails: {
    flex: 1,
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  paymentMethod: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  paymentRight: {
    alignItems: 'flex-end',
    minWidth: 80,
  },
  paymentDate: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 2,
    textAlign: 'right',
  },
  paymentTime: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'right',
  },
  bottomSpacing: {
    height: 10,
  },
  billTypeBadge: {
    backgroundColor: '#10b981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginLeft: 8,
  },
  billTypeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  previewBadge: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginLeft: 120,
  },
  previewText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#eff6ff',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#3B82F6',
    marginBottom: 16,
  },
  infoText: {
    fontSize: 13,
    color: '#1e40af',
    fontWeight: '600',
    flex: 1,
  },
  orDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  urgentWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
    marginBottom: 16,
  },
  urgentWarningText: {
    fontSize: 12,
    color: '#DC2626',
    marginLeft: 8,
    flex: 1,
    lineHeight: 16,
  },
  directPaymentBadge: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 8,
  },
  directPaymentBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e2e8f0',
  },
  orText: {
    marginHorizontal: 12,
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  paymentOptionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  cashIcon: {
    backgroundColor: '#d1fae5',
  },
  cashPaymentButton: {
    backgroundColor: '#f0fdf4',
    borderColor: '#d1fae5',
  },
  paymentOptionsIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f0f7ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  paymentOptionsTextContainer: {
    flex: 1,
  },
  paymentOptionsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
  },
  paymentOptionsSubtitle: {
    fontSize: 12,
    color: '#64748b',
  },
  deepLinkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  deepLinkIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f0f7ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  deepLinkTextContainer: {
    flex: 1,
  },
  deepLinkTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
  },
  deepLinkSubtitle: {
    fontSize: 12,
    color: '#64748b',
  },
  deepLinkNote: {
    fontSize: 11,
    color: '#94a3b8',
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 8,
  },
});

export default BillingScreen;