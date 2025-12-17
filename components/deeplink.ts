import { Linking, Platform } from 'react-native';

export interface PaymentLinkParams {
  amount: number;
  method: 'upi' | 'razorpay' | 'cash';
  invoiceId?: string;
  customerId?: string;
  customerName?: string;
  month?: number;
  year?: number;
  description?: string;
}

export class DeepLinkGenerator {
  private static readonly SCHEME = 'tiffine';
  private static readonly WEB_FALLBACK = 'https://yourwebsite.com/pay';
  
  // Generate payment deep link
  static generatePaymentLink(params: PaymentLinkParams): string {
    const baseUrl = `${this.SCHEME}://payment`;
    const queryParams = new URLSearchParams();
    
    queryParams.append('amount', params.amount.toString());
    queryParams.append('method', params.method);
    
    if (params.invoiceId) queryParams.append('invoice', params.invoiceId);
    if (params.customerId) queryParams.append('customerId', params.customerId);
    if (params.customerName) queryParams.append('name', encodeURIComponent(params.customerName));
    if (params.month) queryParams.append('month', params.month.toString());
    if (params.year) queryParams.append('year', params.year.toString());
    if (params.description) queryParams.append('desc', encodeURIComponent(params.description));
    
    // Add signature for security (optional)
    const signature = this.generateSignature(params);
    queryParams.append('sig', signature);
    
    return `${baseUrl}?${queryParams.toString()}`;
  }
  
  // Generate web fallback URL
  static generateWebPaymentLink(params: PaymentLinkParams): string {
    const queryParams = new URLSearchParams();
    queryParams.append('amount', params.amount.toString());
    queryParams.append('method', params.method);
    if (params.invoiceId) queryParams.append('invoice', params.invoiceId);
    
    return `${this.WEB_FALLBACK}?${queryParams.toString()}`;
  }
  
  // Generate QR code data
  static generateQRCodeData(params: PaymentLinkParams): string {
    return this.generatePaymentLink(params);
  }
  
  // Generate SMS/WhatsApp message
  static generatePaymentMessage(params: PaymentLinkParams): string {
    const link = this.generatePaymentLink(params);
    return `Pay ₹${params.amount} for Tiffine Service\n${link}`;
  }
  
  // For admin to send payment links
  static async sendPaymentLink(
    params: PaymentLinkParams, 
    via: 'sms' | 'whatsapp' | 'email' = 'sms'
  ) {
    const link = this.generatePaymentLink(params);
    const webLink = this.generateWebPaymentLink(params);
    
    const message = `Pay ₹${params.amount} for Tiffine Service\n\nApp Link: ${link}\n\nWeb Link: ${webLink}`;
    
    switch (via) {
      case 'sms':
        return Linking.openURL(`sms:?body=${encodeURIComponent(message)}`);
      case 'whatsapp':
        return Linking.openURL(`whatsapp://send?text=${encodeURIComponent(message)}`);
      case 'email':
        return Linking.openURL(`mailto:?subject=Payment Request&body=${encodeURIComponent(message)}`);
      default:
        return Promise.reject('Invalid send method');
    }
  }
  
  // Check if app can handle deep links
  static async canOpenDeepLink(): Promise<boolean> {
    try {
      return await Linking.canOpenURL(`${this.SCHEME}://test`);
    } catch {
      return false;
    }
  }
  
  // Generate secure signature (basic example)
  private static generateSignature(params: PaymentLinkParams): string {
    // In production, use a proper signature
    const data = `${params.amount}${params.method}${params.invoiceId || ''}`;
    // For React Native, use Buffer or a different approach
    if (typeof btoa === 'function') {
      return btoa(data).slice(0, 10);
    } else {
      // Fallback for React Native
      return Buffer.from(data).toString('base64').slice(0, 10);
    }
  }
}