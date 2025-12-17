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
  const invoiceDate = new Date().toLocaleDateString('en-IN');
  
  // Get period dates
  const startDate = monthlyBill?.period?.start 
    ? new Date(monthlyBill.period.start).toLocaleDateString('en-IN')
    : new Date(selectedYear, selectedMonth - 1, 1).toLocaleDateString('en-IN');
  
  const endDate = monthlyBill?.period?.end 
    ? new Date(monthlyBill.period.end).toLocaleDateString('en-IN')
    : new Date(selectedYear, selectedMonth, 0).toLocaleDateString('en-IN');

  // Service type note
  const serviceTypeNote = servesOnlyLunch 
    ? 'Lunch Only Service' 
    : servesOnlyDinner 
    ? 'Dinner Only Service' 
    : 'Lunch & Dinner Service';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Invoice - ${monthName} ${selectedYear}</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          margin: 0;
          padding: 30px;
          color: #333;
          background: #fff;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
          border-bottom: 3px solid #e71515ff;
          padding-bottom: 20px;
        }
        .company-name {
          font-size: 28px;
          font-weight: bold;
          color: #e71515ff;
          margin-bottom: 5px;
        }
        .service-type {
          font-size: 16px;
          color: #8B5CF6;
          font-weight: 600;
          margin-bottom: 10px;
          font-style: italic;
        }
        .invoice-title {
          font-size: 24px;
          font-weight: bold;
          margin: 15px 0;
          color: #1e293b;
        }
        .customer-info {
          margin-bottom: 25px;
        }
        .details-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 30px;
          margin-bottom: 30px;
        }
        .calculation-section {
          margin-bottom: 30px;
        }
        .calculation-section h3 {
          color: #1e293b;
          margin-bottom: 15px;
          font-size: 18px;
          border-bottom: 2px solid #e2e8f0;
          padding-bottom: 8px;
        }
        .calculation-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        .calculation-table th {
          background: #f8fafc;
          padding: 12px;
          text-align: left;
          border: 1px solid #e2e8f0;
          font-weight: 600;
          color: #475569;
        }
        .calculation-table td {
          padding: 12px;
          border: 1px solid #e2e8f0;
        }
        .calculation-table .total-row {
          background: #f0fdf4;
          font-weight: bold;
        }
        .calculation-table .subtotal-row {
          background: #f8fafc;
          font-weight: 600;
        }
        .bill-summary {
          background: #f8fafc;
          padding: 20px;
          border-radius: 10px;
          margin-bottom: 25px;
          border-left: 4px solid #e71515ff;
        }
        .bill-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 12px;
          padding-bottom: 12px;
          border-bottom: 1px solid #e2e8f0;
        }
        .bill-row.total {
          font-weight: bold;
          font-size: 18px;
          border-bottom: 2px solid #e71515ff;
          padding-top: 10px;
        }
        .payment-history {
          margin-top: 30px;
        }
        .payment-history h3 {
          color: #1e293b;
          margin-bottom: 15px;
          font-size: 18px;
        }
        .payment-item {
          display: flex;
          justify-content: space-between;
          margin-bottom: 12px;
          padding: 15px;
          background: #f8fafc;
          border-radius: 8px;
          border-left: 4px solid #0aa123;
        }
        .footer {
          margin-top: 40px;
          text-align: center;
          color: #64748b;
          font-size: 14px;
          border-top: 1px solid #e2e8f0;
          padding-top: 20px;
        }
        .meal-type-header {
          background: #e0f2fe !important;
          font-weight: 700 !important;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="company-name">Tiffin Service</div>
        <div class="service-type">${serviceTypeNote}</div>
        <div class="invoice-title">MONTHLY INVOICE</div>
        <div style="font-size: 16px; color: #64748b;">${monthName} ${selectedYear}</div>
        <div style="font-size: 14px; color: #94a3b8;">Period: ${startDate} to ${endDate}</div>
      </div>

      <div class="details-grid">
        <div class="customer-info">
          <strong style="font-size: 16px; color: #1e293b;">Bill To:</strong><br>
          <div style="margin-top: 8px; line-height: 1.6;">
            ${monthlyBill?.customer?.name || currentCustomer?.name || 'Customer'}<br>
            ${currentCustomer?.address || 'N/A'}<br>
            ${monthlyBill?.customer?.phone || currentCustomer?.phone || 'N/A'}
          </div>
        </div>
        <div class="customer-info">
          <strong style="font-size: 16px; color: #1e293b;">Invoice Details:</strong><br>
          <div style="margin-top: 8px; line-height: 1.6;">
            Invoice Date: ${invoiceDate}<br>
            Status: <strong>${monthlyBill?.isFullyPaid ? 'PAID' : 'PENDING'}</strong><br>
            Service Type: ${serviceTypeNote}
          </div>
        </div>
      </div>

      <!-- Billing Calculation Section -->
      <div class="calculation-section">
        <h3>Billing Calculation</h3>
        <table class="calculation-table">
          <thead>
            <tr>
              <th>Meal Type</th>
              <th>Days</th>
              <th>Rate (₹)</th>
              <th>Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${billingCalculations.map(item => `
              <tr>
                <td>${item.label}</td>
                <td>${item.count}</td>
                <td>₹${item.rate}</td>
                <td>₹${item.amount}</td>
              </tr>
            `).join('')}
            
            <!-- Subtotal Rows -->
            ${servesBoth ? `
            <tr class="subtotal-row">
              <td colspan="3"><strong>Lunch Subtotal</strong></td>
              <td><strong>₹${calculatedLunchAmount + specialLunchAmount}</strong></td>
            </tr>
            <tr class="subtotal-row">
              <td colspan="3"><strong>Dinner Subtotal</strong></td>
              <td><strong>₹${calculatedDinnerAmount + specialDinnerAmount}</strong></td>
            </tr>
            ` : ''}
            
            <!-- Total Row -->
            <tr class="total-row">
              <td colspan="3"><strong>GRAND TOTAL</strong></td>
              <td><strong>₹${totalAmount}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Bill Summary -->
      <div class="bill-summary">
        <div class="bill-row">
          <span>Total Tiffin Days:</span>
          <span><strong>${totalTiffins}</strong></span>
        </div>
        <div class="bill-row">
          <span>Total Amount:</span>
          <span><strong>₹${totalAmount}</strong></span>
        </div>
        <div class="bill-row">
          <span>Paid Amount:</span>
          <span style="color: #10b981;"><strong>₹${paidAmount}</strong></span>
        </div>
        <div class="bill-row">
          <span>Remaining Amount:</span>
          <span style="color: #ef4444;"><strong>₹${remainingAmount}</strong></span>
        </div>
        <div class="bill-row total">
          <span>BALANCE DUE:</span>
          <span style="color: #e71515ff; font-size: 20px;"><strong>₹${remainingAmount}</strong></span>
        </div>
      </div>

      ${monthlyBill?.payments && monthlyBill.payments.length > 0 ? `
      <div class="payment-history">
        <h3>Payment History</h3>
        ${monthlyBill.payments.map((payment: any) => `
          <div class="payment-item">
            <div>
              <strong>${payment.method?.charAt(0).toUpperCase() + payment.method?.slice(1) || 'Payment'}</strong><br>
              <small style="color: #64748b;">${new Date(payment.paidOn || payment.createdAt).toLocaleDateString('en-IN')} • ${new Date(payment.paidOn || payment.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</small>
            </div>
            <div style="font-weight: bold; color: #0aa123;">₹${payment.amount}</div>
          </div>
        `).join('')}
      </div>
      ` : ''}

      <div class="footer">
        <strong>Thank you for your business!</strong><br>
        For any queries, contact: support@tiffinservice.com | Phone: +91-9876543210
      </div>
    </body>
    </html>
  `;
};