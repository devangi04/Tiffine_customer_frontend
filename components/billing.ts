// billingCalculator.ts - Complete fixed version

export const calculateBilling = (
  responseHistory: TiffinResponse[],
  menuData: MenuItem[],
  providerPreferences: any,
  selectedMonth: number,
  selectedYear: number
) => {
  // Filter responses for selected month/year and only 'yes' status
  const monthlyResponses = responseHistory.filter(response => {
    if (response.status !== 'yes') return false;
    
    const responseDate = new Date(response.responseReceivedAt || response.createdAt);
    return (
      responseDate.getMonth() + 1 === selectedMonth &&
      responseDate.getFullYear() === selectedYear
    );
  });


  // Log all menu details for debugging
 

  // Initialize counters
  let lunchCount = 0;
  let dinnerCount = 0;
  let specialLunchCount = 0;
  let specialDinnerCount = 0;
  let lunchAmount = 0;
  let dinnerAmount = 0;
  let specialLunchAmount = 0;
  let specialDinnerAmount = 0;

  const servesLunch = providerPreferences?.mealService?.lunch?.enabled || false;
  const servesDinner = providerPreferences?.mealService?.dinner?.enabled || false;
  const lunchPrice = providerPreferences?.mealService?.lunch?.price || 0;
  const dinnerPrice = providerPreferences?.mealService?.dinner?.price || 0;

  // Process each response
  monthlyResponses.forEach(response => {
    const responseDate = new Date(response.responseReceivedAt || response.createdAt);
    const responseDateStr = responseDate.toISOString().split('T')[0];
    const responseDay = responseDate.getDate();
    const responseMonth = responseDate.getMonth();
    const responseYear = responseDate.getFullYear();
    

    // Find menu for this date and meal type
    const menuForDate = menuData.find(menu => {
      try {
        const menuDate = new Date(menu.sentAt);
        const menuDay = menuDate.getDate();
        const menuMonth = menuDate.getMonth();
        const menuYear = menuDate.getFullYear();
        
        const sameDate = 
          responseDay === menuDay &&
          responseMonth === menuMonth && 
          responseYear === menuYear;
        
        const sameMealType = menu.mealType === response.mealType;
        
        
        return sameDate && sameMealType;
      } catch (error) {
        return false;
      }
    });

    if (menuForDate) {
      // FIXED: Properly detect special pricing
      const isSpecial = 
        menuForDate.pricing?.isSpecialPrice || 
        menuForDate.pricing?.isSpecialPricing || 
        false;
      
      // FIXED: Use the actual price from menu, not the original price
      const price = menuForDate.pricing?.price || 0;
      const regularPrice = menuForDate.pricing?.originalPrice || 
        (response.mealType === 'lunch' ? lunchPrice : dinnerPrice);

    

      if (response.mealType === 'lunch' && servesLunch) {
        lunchCount++;
        if (isSpecial) {
          specialLunchCount++;
          specialLunchAmount += price;
        } else {
          lunchAmount += price;
        }
      } else if (response.mealType === 'dinner' && servesDinner) {
        dinnerCount++;
        if (isSpecial) {
          specialDinnerCount++;
          specialDinnerAmount += price;
        } else {
          dinnerAmount += price;
        }
      }
    } else {
      // If no menu found, use regular pricing from provider preferences
      
      if (response.mealType === 'lunch' && servesLunch) {
        lunchCount++;
        lunchAmount += lunchPrice;
      } else if (response.mealType === 'dinner' && servesDinner) {
        dinnerCount++;
        dinnerAmount += dinnerPrice;
      }
    }
  });

  // Calculate regular counts (excluding special)
  const regularLunchCount = lunchCount - specialLunchCount;
  const regularDinnerCount = dinnerCount - specialDinnerCount;

 
  // Prepare billing calculations
  const billingCalculations: BillingCalculation[] = [];

  // Regular Lunch
  if (servesLunch && regularLunchCount > 0) {
    const regularLunchRate = regularLunchCount > 0 ? Math.round(lunchAmount / regularLunchCount) : lunchPrice;
    billingCalculations.push({
      type: 'regular',
      mealType: 'lunch',
      count: regularLunchCount,
      rate: regularLunchRate,
      amount: lunchAmount,
      label: 'Regular Lunch'
    });
  }

  // Special Lunch
  if (servesLunch && specialLunchCount > 0) {
    const specialLunchRate = specialLunchCount > 0 ? Math.round(specialLunchAmount / specialLunchCount) : lunchPrice;
    billingCalculations.push({
      type: 'special',
      mealType: 'lunch',
      count: specialLunchCount,
      rate: specialLunchRate,
      amount: specialLunchAmount,
      label: 'Special Lunch'
    });
  }

  // Regular Dinner
  if (servesDinner && regularDinnerCount > 0) {
    const regularDinnerRate = regularDinnerCount > 0 ? Math.round(dinnerAmount / regularDinnerCount) : dinnerPrice;
    billingCalculations.push({
      type: 'regular',
      mealType: 'dinner',
      count: regularDinnerCount,
      rate: regularDinnerRate,
      amount: dinnerAmount,
      label: 'Regular Dinner'
    });
  }

  // Special Dinner
  if (servesDinner && specialDinnerCount > 0) {
    const specialDinnerRate = specialDinnerCount > 0 ? Math.round(specialDinnerAmount / specialDinnerCount) : dinnerPrice;
    billingCalculations.push({
      type: 'special',
      mealType: 'dinner',
      count: specialDinnerCount,
      rate: specialDinnerRate,
      amount: specialDinnerAmount,
      label: 'Special Dinner'
    });
  }

  // Calculate totals
  const totalTiffins = lunchCount + dinnerCount;
  const totalAmount = lunchAmount + dinnerAmount + specialLunchAmount + specialDinnerAmount;

  return {
    billingCalculations,
    lunchCount,
    dinnerCount,
    specialLunchCount,
    specialDinnerCount,
    lunchAmount,
    dinnerAmount,
    specialLunchAmount,
    specialDinnerAmount,
    regularLunchCount,
    regularDinnerCount,
    totalTiffins,
    totalAmount
  };
};