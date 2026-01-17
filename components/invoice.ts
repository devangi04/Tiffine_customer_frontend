// invoiceTemplate.ts
export const generateInvoiceHTML = (
  monthlyBill: any,
  currentCustomer: any,
  providerPreferences: any,
  selectedMonth: number,
  selectedYear: number,
  billingCalculations: any[],
  totalTiffins: number,
  totalAmount: number,
  paidAmount: number,
  remainingAmount: number,
  servesOnlyLunch: boolean,
  servesOnlyDinner: boolean,
  servesBoth: boolean,
  calculatedLunchAmount: number,
  calculatedDinnerAmount: number,
  specialLunchAmount: number,
  specialDinnerAmount: number
) => {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  
  const monthName = months[selectedMonth - 1];
  const invoiceDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).replace(/-/g, '-');
  
  const startDate = monthlyBill?.period?.start 
    ? new Date(monthlyBill.period.start).toLocaleDateString('en-IN')
    : new Date(selectedYear, selectedMonth - 1, 1).toLocaleDateString('en-IN');
  
  const endDate = monthlyBill?.period?.end 
    ? new Date(monthlyBill.period.end).toLocaleDateString('en-IN')
    : new Date(selectedYear, selectedMonth, 0).toLocaleDateString('en-IN');

  const serviceTypeNote = servesOnlyLunch 
    ? 'Lunch Only Service' 
    : servesOnlyDinner 
    ? 'Dinner Only Service' 
    : 'Lunch & Dinner Service';

  // Get provider details
  const providerName = providerPreferences?.name || monthlyBill?.provider?.name || "Tiffin Service Provider";
  const providerEmail = providerPreferences?.email || monthlyBill?.provider?.email || "support@tiffinservice.com";
  const providerPhone = providerPreferences?.phone || monthlyBill?.provider?.phone || "+91-9876543210";
  const providerAddress = providerPreferences?.address || "Address not specified";
  const providerGSTIN = providerPreferences?.gstin || "GSTINXXXXXXXXXXXXX";
  const providerPAN = providerPreferences?.pan || "PANXXXXXXXXX";
  
  // Get rates from providerPreferences
  const lunchBaseRate = providerPreferences?.mealService?.lunch?.price || 0;
  const dinnerBaseRate = providerPreferences?.mealService?.dinner?.price || 0;
  const lunchSpecialRate = providerPreferences?.mealService?.lunch?.specialPrice || lunchBaseRate * 2;
  const dinnerSpecialRate = providerPreferences?.mealService?.dinner?.specialPrice || dinnerBaseRate * 2;

  // Extract counts from billingCalculations
  const getMealData = () => {
    let regularLunchCount = 0;
    let regularDinnerCount = 0;
    let specialLunchCount = 0;
    let specialDinnerCount = 0;
    let regularLunchAmount = 0;
    let regularDinnerAmount = 0;
    let specialLunchAmount = 0;
    let specialDinnerAmount = 0;

    // Process billingCalculations array
    if (billingCalculations && billingCalculations.length > 0) {
      billingCalculations.forEach(item => {
        const label = item.label?.toLowerCase() || '';
        
        if (label.includes('regular lunch')) {
          regularLunchCount = item.count || 0;
          regularLunchAmount = item.amount || 0;
        } else if (label.includes('special lunch')) {
          specialLunchCount = item.count || 0;
          specialLunchAmount = item.amount || 0;
        } else if (label.includes('regular dinner')) {
          regularDinnerCount = item.count || 0;
          regularDinnerAmount = item.amount || 0;
        } else if (label.includes('special dinner')) {
          specialDinnerCount = item.count || 0;
          specialDinnerAmount = item.amount || 0;
        }
      });
    }

    // If counts are 0 but amounts are provided, calculate counts
    if (regularLunchCount === 0 && regularLunchAmount > 0 && lunchBaseRate > 0) {
      regularLunchCount = Math.round(regularLunchAmount / lunchBaseRate);
    }
    
    if (regularDinnerCount === 0 && regularDinnerAmount > 0 && dinnerBaseRate > 0) {
      regularDinnerCount = Math.round(regularDinnerAmount / dinnerBaseRate);
    }
    
    if (specialLunchCount === 0 && specialLunchAmount > 0 && lunchSpecialRate > 0) {
      specialLunchCount = Math.round(specialLunchAmount / lunchSpecialRate);
    }
    
    if (specialDinnerCount === 0 && specialDinnerAmount > 0 && dinnerSpecialRate > 0) {
      specialDinnerCount = Math.round(specialDinnerAmount / dinnerSpecialRate);
    }

    return {
      regularLunchCount,
      regularDinnerCount,
      specialLunchCount,
      specialDinnerCount,
      regularLunchAmount: regularLunchAmount || (regularLunchCount * lunchBaseRate),
      regularDinnerAmount: regularDinnerAmount || (regularDinnerCount * dinnerBaseRate),
      specialLunchAmount: specialLunchAmount || (specialLunchCount * lunchSpecialRate),
      specialDinnerAmount: specialDinnerAmount || (specialDinnerCount * dinnerSpecialRate)
    };
  };

  const mealData = getMealData();

  // Calculate totals
  const lunchTotal = mealData.regularLunchAmount + mealData.specialLunchAmount;
  const dinnerTotal = mealData.regularDinnerAmount + mealData.specialDinnerAmount;
  
  // Calculate tax (assuming 5% GST - 2.5% CGST + 2.5% SGST)
  const taxRate = 5;
  const cgstRate = 2.5;
  const sgstRate = 2.5;
  const taxableValue = totalAmount;
  const cgstAmount = (taxableValue * cgstRate) / 100;
  const sgstAmount = (taxableValue * sgstRate) / 100;
  const totalTax = cgstAmount + sgstAmount;
  const grandTotal = taxableValue + totalTax;
  const roundOff = Math.round(grandTotal) - grandTotal;
  const finalAmount = Math.round(grandTotal);

  // Invoice/Bill Number
  const invoiceNumber = monthlyBill?.invoiceNumber || `INV-${selectedYear}${selectedMonth.toString().padStart(2, '0')}-${Math.floor(Math.random() * 1000)}`;
  const billNumber = monthlyBill?.billNumber || `BILL-${selectedYear}${selectedMonth.toString().padStart(2, '0')}`;

  // Convert amount to words
  const amountInWords = (amount: number) => {
    const a = [
      '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
      'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
      'Seventeen', 'Eighteen', 'Nineteen'
    ];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    
    const getWords = (n: number) => {
      if (n < 20) return a[n];
      const digit = n % 10;
      return b[Math.floor(n / 10)] + (digit ? ' ' + a[digit] : '');
    };
    
    let words = '';
    const crore = Math.floor(amount / 10000000);
    if (crore > 0) {
      words += getWords(crore) + ' Crore ';
      amount %= 10000000;
    }
    
    const lakh = Math.floor(amount / 100000);
    if (lakh > 0) {
      words += getWords(lakh) + ' Lakh ';
      amount %= 100000;
    }
    
    const thousand = Math.floor(amount / 1000);
    if (thousand > 0) {
      words += getWords(thousand) + ' Thousand ';
      amount %= 1000;
    }
    
    const hundred = Math.floor(amount / 100);
    if (hundred > 0) {
      words += getWords(hundred) + ' Hundred ';
      amount %= 100;
    }
    
    if (amount > 0) {
      if (words !== '') words += 'and ';
      words += getWords(amount);
    }
    
    const paise = Math.round((grandTotal - Math.floor(grandTotal)) * 100);
    if (paise > 0) {
      words += ' and ' + getWords(paise) + ' Paise';
    }
    
    return words + ' Only';
  };

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Invoice - ${monthName} ${selectedYear}</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Roboto:wght@400;500;700&display=swap');
        
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Roboto', 'Inter', sans-serif;
          color: #000;
          background: white;
          padding: 10px;
          font-size: 12px;
          line-height: 1.2;
        }
        
        .invoice-container {
          width: 210mm;
          min-height: 297mm;
          margin: 0 auto;
          background: white;
          border: 1px solid #000;
          padding: 15px;
        }
        
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 15px;
          padding-bottom: 10px;
          border-bottom: 2px solid #000;
        }
        
        .company-info {
          flex: 1;
        }
        
        .company-name {
          font-size: 20px;
          font-weight: 700;
          margin-bottom: 5px;
          color: #000;
          text-transform: uppercase;
        }
        
        .company-address {
          font-size: 10px;
          line-height: 1.3;
          margin-bottom: 3px;
          color: #000;
        }
        
        .company-details {
          font-size: 9px;
          color: #000;
        }
        
        .invoice-title {
          text-align: right;
          font-size: 22px;
          font-weight: 700;
          margin-bottom: 10px;
          color: #000;
        }
        
        .invoice-details {
          text-align: right;
          font-size: 10px;
        }
        
        .invoice-details table {
          width: auto;
          margin-left: auto;
        }
        
        .invoice-details td {
          padding: 2px 0;
          text-align: left;
        }
        
        .invoice-details td:first-child {
          padding-right: 10px;
        }
        
        .customer-info {
          margin: 15px 0;
          padding: 10px;
          border: 1px solid #000;
          font-size: 11px;
        }
        
        .customer-info h3 {
          margin-bottom: 5px;
          font-size: 12px;
          font-weight: 700;
        }
        
        .main-table {
          width: 100%;
          border-collapse: collapse;
          margin: 15px 0;
          border: 1px solid #000;
        }
        
        .main-table th {
          background: #f0f0f0;
          border: 1px solid #000;
          padding: 8px 5px;
          text-align: center;
          font-size: 11px;
          font-weight: 700;
        }
        
        .main-table td {
          border: 1px solid #000;
          padding: 8px 5px;
          text-align: center;
          font-size: 11px;
        }
        
        .main-table .text-left {
          text-align: left;
        }
        
        .meal-header {
          background: #e8e8e8 !important;
          font-weight: 700;
          text-align: left !important;
          padding-left: 10px !important;
        }
        
        .subtotal-row td {
          font-weight: 600;
          background: #f8f8f8;
        }
        
        .total-row td {
          font-weight: 700;
          background: #f0f0f0;
          font-size: 12px;
        }
        
        .tax-table {
          width: 100%;
          border-collapse: collapse;
          margin: 15px 0;
          border: 1px solid #000;
        }
        
        .tax-table th {
          background: #f0f0f0;
          border: 1px solid #000;
          padding: 8px 5px;
          text-align: center;
          font-size: 11px;
          font-weight: 700;
        }
        
        .tax-table td {
          border: 1px solid #000;
          padding: 8px 5px;
          text-align: center;
          font-size: 11px;
        }
        
        .amount-section {
          margin-top: 15px;
          padding: 10px;
          border: 1px solid #000;
          background: #f8f8f8;
        }
        
        .amount-in-words {
          font-size: 11px;
          margin-bottom: 10px;
          font-style: italic;
        }
        
        .summary-table {
          width: 100%;
          border-collapse: collapse;
          margin: 10px 0;
        }
        
        .summary-table td {
          padding: 5px 0;
          text-align: right;
        }
        
        .summary-table td:first-child {
          text-align: left;
          font-weight: 600;
        }
        
        .summary-table .total-row td {
          border-top: 2px solid #000;
          padding-top: 8px;
          font-weight: 700;
          font-size: 13px;
        }
        
        .payment-status {
          padding: 8px;
          border: 1px solid #000;
          margin: 10px 0;
          background: #fff;
        }
        
        .payment-status h4 {
          font-size: 12px;
          margin-bottom: 5px;
          color: #000;
        }
        
        .payment-row {
          display: flex;
          justify-content: space-between;
          padding: 3px 0;
          border-bottom: 1px dashed #000;
        }
        
        .payment-row:last-child {
          border-bottom: none;
          font-weight: 700;
          font-size: 13px;
        }
        
        .paid {
          color: #10B981;
          font-weight: 600;
        }
        
        .due {
          color: #E71515;
          font-weight: 600;
        }
        
        .declaration {
          margin-top: 20px;
          padding-top: 10px;
          border-top: 2px solid #000;
          font-size: 10px;
          line-height: 1.4;
        }
        
        .declaration h4 {
          font-size: 11px;
          margin-bottom: 5px;
          font-weight: 700;
        }
        
        .footer {
          margin-top: 15px;
          text-align: center;
          font-size: 9px;
          color: #666;
          padding-top: 10px;
          border-top: 1px solid #000;
        }
        
        .stamp {
          float: right;
          margin-top: 10px;
          font-style: italic;
          font-size: 10px;
          color: #666;
        }
        
        @media print {
          body {
            padding: 0;
            margin: 0;
          }
          
          .invoice-container {
            border: none;
            padding: 10mm;
            box-shadow: none;
          }
          
          .no-print {
            display: none;
          }
        }
      </style>
    </head>
    <body>
      <div class="invoice-container">
        <!-- Header -->
        <div class="header">
          <div class="company-info">
            <div class="company-name">${providerName}</div>
            <div class="company-address">${providerAddress}</div>
            <div class="company-details">
              GSTIN: ${providerGSTIN}<br>
              PAN: ${providerPAN}<br>
              ${providerEmail} | ${providerPhone}
            </div>
          </div>
          <div class="invoice-header">
            <div class="invoice-title">TAX INVOICE</div>
            <div class="invoice-details">
              <table>
                <tr>
                  <td><strong>Invoice No:</strong></td>
                  <td>${invoiceNumber}</td>
                </tr>
                <tr>
                  <td><strong>Date:</strong></td>
                  <td>${invoiceDate}</td>
                </tr>
                <tr>
                  <td><strong>Period:</strong></td>
                  <td>${startDate} to ${endDate}</td>
                </tr>
                <tr>
                  <td><strong>Service Type:</strong></td>
                  <td>${serviceTypeNote}</td>
                </tr>
              </table>
            </div>
          </div>
        </div>

        <!-- Customer Information -->
        <div class="customer-info">
          <h3>Bill To:</h3>
          <strong>${monthlyBill?.customer?.name || currentCustomer?.name || 'Customer'}</strong><br>
          ${currentCustomer?.address || 'Address not specified'}<br>
          Phone: ${monthlyBill?.customer?.phone || currentCustomer?.phone || 'N/A'}<br>
          ${currentCustomer?.email ? `Email: ${currentCustomer.email}` : ''}
        </div>

        <!-- Billing Calculation Table -->
        <table class="main-table">
          <thead>
            <tr>
              <th width="5%">Sr. No.</th>
              <th width="35%">Description of Goods</th>
              <th width="10%">HSN/SAC</th>
              <th width="10%">Quantity</th>
              <th width="10%">Rate (₹)</th>
              <th width="10%">Per</th>
              <th width="10%">Disc. %</th>
              <th width="10%">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${servesOnlyLunch || servesBoth ? `
            <tr>
              <td colspan="8" class="meal-header">LUNCH MEALS</td>
            </tr>
            <tr>
              <td>1</td>
              <td class="text-left">Regular Lunch Meals</td>
              <td>9997</td>
              <td>${mealData.regularLunchCount} PCS</td>
              <td>${lunchBaseRate.toFixed(2)}</td>
              <td>PCS</td>
              <td>0.00%</td>
              <td>${mealData.regularLunchAmount.toFixed(2)}</td>
            </tr>
            ${mealData.specialLunchCount > 0 ? `
            <tr>
              <td>2</td>
              <td class="text-left">Special Lunch Meals</td>
              <td>9997</td>
              <td>${mealData.specialLunchCount} PCS</td>
              <td>${lunchSpecialRate.toFixed(2)}</td>
              <td>PCS</td>
              <td>0.00%</td>
              <td>${mealData.specialLunchAmount.toFixed(2)}</td>
            </tr>
            ` : ''}
            ` : ''}
            
            ${servesOnlyDinner || servesBoth ? `
            <tr>
              <td colspan="8" class="meal-header">DINNER MEALS</td>
            </tr>
            <tr>
              <td>${servesBoth ? '3' : '1'}</td>
              <td class="text-left">Regular Dinner Meals</td>
              <td>9997</td>
              <td>${mealData.regularDinnerCount} PCS</td>
              <td>${dinnerBaseRate.toFixed(2)}</td>
              <td>PCS</td>
              <td>0.00%</td>
              <td>${mealData.regularDinnerAmount.toFixed(2)}</td>
            </tr>
            ${mealData.specialDinnerCount > 0 ? `
            <tr>
              <td>${servesBoth ? '4' : '2'}</td>
              <td class="text-left">Special Dinner Meals</td>
              <td>9997</td>
              <td>${mealData.specialDinnerCount} PCS</td>
              <td>${dinnerSpecialRate.toFixed(2)}</td>
              <td>PCS</td>
              <td>0.00%</td>
              <td>${mealData.specialDinnerAmount.toFixed(2)}</td>
            </tr>
            ` : ''}
            ` : ''}
            
            <tr class="total-row">
              <td colspan="5">Total</td>
              <td>${totalTiffins} PCS</td>
              <td></td>
              <td>${taxableValue.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        <!-- Tax Details -->
        <table class="tax-table">
          <thead>
            <tr>
              <th>HSN/SAC</th>
              <th>Taxable Value (₹)</th>
              <th colspan="2">Central Tax</th>
              <th colspan="2">State Tax</th>
              <th>Total Tax Amount (₹)</th>
            </tr>
            <tr>
              <th></th>
              <th></th>
              <th>Rate</th>
              <th>Amount (₹)</th>
              <th>Rate</th>
              <th>Amount (₹)</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>9997</td>
              <td>${taxableValue.toFixed(2)}</td>
              <td>${cgstRate}%</td>
              <td>${cgstAmount.toFixed(2)}</td>
              <td>${sgstRate}%</td>
              <td>${sgstAmount.toFixed(2)}</td>
              <td>${totalTax.toFixed(2)}</td>
            </tr>
            <tr class="total-row">
              <td><strong>Total</strong></td>
              <td><strong>${taxableValue.toFixed(2)}</strong></td>
              <td></td>
              <td><strong>${cgstAmount.toFixed(2)}</strong></td>
              <td></td>
              <td><strong>${sgstAmount.toFixed(2)}</strong></td>
              <td><strong>${totalTax.toFixed(2)}</strong></td>
            </tr>
          </tbody>
        </table>

        <!-- Amount Section -->
        <div class="amount-section">
          <div class="amount-in-words">
            <strong>Amount Chargeable (in words):</strong> 
            INR ${amountInWords(finalAmount)}
          </div>
          <div class="amount-in-words">
            <strong>Tax Amount (in words):</strong> 
            INR ${amountInWords(totalTax)}
          </div>
          
          <table class="summary-table">
            <tr>
              <td>Total Amount:</td>
              <td>₹${taxableValue.toFixed(2)}</td>
            </tr>
            <tr>
              <td>CGST (${cgstRate}%):</td>
              <td>₹${cgstAmount.toFixed(2)}</td>
            </tr>
            <tr>
              <td>SGST (${sgstRate}%):</td>
              <td>₹${sgstAmount.toFixed(2)}</td>
            </tr>
            <tr>
              <td>Total Tax:</td>
              <td>₹${totalTax.toFixed(2)}</td>
            </tr>
            <tr>
              <td>Round Off:</td>
              <td>₹${roundOff.toFixed(2)}</td>
            </tr>
            <tr class="total-row">
              <td>Grand Total:</td>
              <td>₹${finalAmount.toFixed(2)}</td>
            </tr>
          </table>
        </div>

        <!-- Payment Status -->
        <div class="payment-status">
          <h4>Payment Summary</h4>
          <div class="payment-row">
            <span>Grand Total:</span>
            <span>₹${finalAmount.toFixed(2)}</span>
          </div>
          <div class="payment-row">
            <span>Paid Amount:</span>
            <span class="paid">₹${paidAmount.toFixed(2)}</span>
          </div>
          <div class="payment-row">
            <span>Balance Due:</span>
            <span class="due">₹${remainingAmount.toFixed(2)}</span>
          </div>
          <div class="payment-row">
            <span><strong>Payment Status:</strong></span>
            <span class="${remainingAmount === 0 ? 'paid' : 'due'}">
              <strong>${remainingAmount === 0 ? 'PAID' : 'BALANCE DUE'}</strong>
            </span>
          </div>
        </div>

        <!-- Declaration -->
        <div class="declaration">
          <h4>Declaration</h4>
          We declare that this invoice shows the actual price of the services described and that all particulars are true and correct.
          <br><br>
          <div style="margin-top: 15px;">
            <strong>SUBJECT TO AHMEDABAD JURISDICTION</strong>
          </div>
          <div class="stamp">
            This is a Computer Generated Invoice
          </div>
          <div style="clear: both;"></div>
        </div>

        <!-- Footer -->
        <div class="footer">
          Thank you for your business! Please make payment within 7 days of invoice date.
        </div>
      </div>
    </body>
    </html>
  `;
};