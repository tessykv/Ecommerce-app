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
}

export class OrderService {
  static async createOrder(
    userId: string, 
    cartItems: CartItem[], 
    accessToken: string
  ): Promise<Order> {
    try {
      const total = cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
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
          status: 'pending'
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