import { CartItem } from '../components/Cart';
import { projectId } from './supabase/info';

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-cd4b9d55`;

export interface Order {
  id: string;
  userId: string;
  items: CartItem[];
  total: number;
  status: 'pending' | 'completed' | 'cancelled';
  createdAt: string;
  orderNumber: string;
  // Coupon and discount fields
  couponCode?: string | null;
  couponDiscountAmount?: number;
  productDiscountAmount?: number;
  subtotal?: number;
  totalDiscountAmount?: number;
}

export class OrderService {
  static async createOrder(
    userId: string, 
    cartItems: CartItem[], 
    accessToken: string,
    couponDetails?: { code: string; id: string; discountAmount: number } | null
  ): Promise<Order> {
    try {
      // Calculate totals with discounts
      const { CouponService } = await import('./couponService');
      
      let subtotal = 0;
      let productDiscountAmount = 0;

      cartItems.forEach(item => {
        const originalPrice = item.product.price * item.quantity;
        const itemDiscount = CouponService.calculateProductDiscount(item.product) * item.quantity;
        subtotal += (originalPrice - itemDiscount);
        productDiscountAmount += itemDiscount;
      });

      const couponDiscountAmount = couponDetails?.discountAmount || 0;
      const totalDiscountAmount = productDiscountAmount + couponDiscountAmount;
      const finalTotal = subtotal - couponDiscountAmount;
      const shipping = finalTotal > 50 ? 0 : 9.99;
      const total = finalTotal + shipping;
      
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
      
      const response = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          userId,
          items: cartItems,
          total,
          orderNumber,
          status: 'pending',
          couponCode: couponDetails?.code || null,
          couponDiscountAmount,
          productDiscountAmount,
          subtotal: subtotal + productDiscountAmount,
          totalDiscountAmount
        }),
      });

      if (!response.ok) {
        let errorMessage = 'Failed to create order';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          // If response is not JSON, use the status text
          errorMessage = `${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      let order;
      try {
        order = await response.json();
      } catch (parseError) {
        console.error('Failed to parse order response as JSON:', parseError);
        throw new Error('Invalid response format from server');
      }

      // Record coupon usage if a coupon was applied
      if (couponDetails && order.id) {
        try {
          const { CouponService } = await import('./couponService');
          await CouponService.recordCouponUsage(
            couponDetails.id,
            order.id,
            couponDetails.discountAmount,
            accessToken
          );
        } catch (couponError) {
          console.error('Failed to record coupon usage:', couponError);
          // Don't fail the order creation if coupon recording fails
        }
      }

      return order;
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  }

  static async getUserOrders(userId: string, accessToken: string): Promise<Order[]> {
    try {
      const response = await fetch(`${API_BASE}/orders/${userId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        let errorMessage = 'Failed to load orders';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          errorMessage = `${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        console.error('Failed to parse orders response as JSON:', parseError);
        throw new Error('Invalid response format from server');
      }
      return data.orders || [];
    } catch (error) {
      console.error('Error loading orders:', error);
      return [];
    }
  }

  static async getOrderById(orderId: string, accessToken: string): Promise<Order | null> {
    try {
      const response = await fetch(`${API_BASE}/orders/detail/${orderId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        let errorMessage = 'Failed to load order';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          errorMessage = `${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      let order;
      try {
        order = await response.json();
      } catch (parseError) {
        console.error('Failed to parse order response as JSON:', parseError);
        throw new Error('Invalid response format from server');
      }
      return order;
    } catch (error) {
      console.error('Error loading order:', error);
      return null;
    }
  }

  static async updateOrderStatus(
    orderId: string, 
    status: Order['status'], 
    accessToken: string
  ): Promise<void> {
    try {
      const response = await fetch(`${API_BASE}/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        let errorMessage = 'Failed to update order status';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          errorMessage = `${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('Error updating order status:', error);
      throw error;
    }
  }
}