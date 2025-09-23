import { projectId } from './supabase/info';

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-cd4b9d55`;

export interface CouponDetails {
  id: string;
  code: string;
  description: string;
  discount_type: 'fixed' | 'percentage';
  discount_value: number;
  discount_amount: number;
}

export interface CartTotals {
  subtotal: number;
  productDiscountAmount: number;
  couponDiscountAmount: number;
  totalDiscountAmount: number;
  shipping: number;
  finalTotal: number;
  grandTotal: number;
  couponDetails: CouponDetails | null;
  processedItems: Array<{
    product: any;
    quantity: number;
    originalPrice: number;
    discountedPrice: number;
    itemDiscount: number;
  }>;
}

export class CouponService {
  static async validateCoupon(
    couponCode: string, 
    cartSubtotal: number, 
    accessToken: string
  ): Promise<{ valid: boolean; coupon?: CouponDetails; error?: string; minimum_amount?: number }> {
    try {
      const response = await fetch(`${API_BASE}/coupons/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          code: couponCode.trim().toUpperCase(),
          cartTotal: cartSubtotal
        }),
      });

      if (!response.ok) {
        let errorMessage = 'Failed to validate coupon';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          errorMessage = `${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const result = await response.json();
      
      // Transform the response to match expected format
      if (result.isValid) {
        // Calculate discount amount based on the coupon type and value
        let discountAmount = 0;
        if (result.coupon.type === 'percentage') {
          discountAmount = cartSubtotal * (result.coupon.value / 100);
        } else if (result.coupon.type === 'fixed') {
          discountAmount = Math.min(result.coupon.value, cartSubtotal);
        }

        return {
          valid: true,
          coupon: {
            id: result.coupon.id,
            code: result.coupon.code,
            description: result.coupon.description,
            discount_type: result.coupon.type, // Map 'type' to 'discount_type'
            discount_value: result.coupon.value, // Map 'value' to 'discount_value'
            discount_amount: discountAmount // Calculate the actual discount amount
          }
        };
      } else {
        return {
          valid: false,
          error: result.error,
          minimum_amount: result.minimum_amount
        };
      }
    } catch (error) {
      console.error('Error validating coupon:', error);
      throw error;
    }
  }

  static async calculateCartTotals(
    cartItems: any[], 
    couponCode: string | null, 
    accessToken: string
  ): Promise<CartTotals> {
    try {
      const response = await fetch(`${API_BASE}/cart/calculate-totals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          cartItems,
          couponCode
        }),
      });

      if (!response.ok) {
        let errorMessage = 'Failed to calculate cart totals';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          errorMessage = `${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error calculating cart totals:', error);
      throw error;
    }
  }

  static async recordCouponUsage(
    couponId: string, 
    orderId: string, 
    discountAmount: number, 
    accessToken: string
  ): Promise<void> {
    try {
      const response = await fetch(`${API_BASE}/coupons/record-usage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          couponId,
          orderId,
          discountAmount
        }),
      });

      if (!response.ok) {
        let errorMessage = 'Failed to record coupon usage';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          errorMessage = `${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('Error recording coupon usage:', error);
      throw error;
    }
  }

  // Client-side calculation for immediate feedback (before server validation)
  static calculateProductDiscount(product: any): number {
    if (!product.discount_type || !product.discount_value || !product.discount_is_active) {
      return 0;
    }

    const now = new Date();
    const startDate = product.discount_start_date ? new Date(product.discount_start_date) : null;
    const endDate = product.discount_end_date ? new Date(product.discount_end_date) : null;
    
    // Check if discount is currently active
    const isActive = (!startDate || now >= startDate) && (!endDate || now <= endDate);
    
    if (!isActive) {
      return 0;
    }

    if (product.discount_type === 'fixed') {
      return Math.min(product.discount_value, product.price);
    } else if (product.discount_type === 'percentage') {
      return product.price * (product.discount_value / 100);
    }

    return 0;
  }

  static calculateCartSubtotal(cartItems: any[]): number {
    return cartItems.reduce((subtotal, item) => {
      const originalPrice = item.product.price * item.quantity;
      const discount = this.calculateProductDiscount(item.product) * item.quantity;
      return subtotal + (originalPrice - discount);
    }, 0);
  }
}
