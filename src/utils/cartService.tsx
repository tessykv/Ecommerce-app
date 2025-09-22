import { CartItem } from '../components/Cart';
import { projectId, publicAnonKey } from './supabase/info';

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-cd4b9d55`;

export class CartService {
  static async saveCart(userId: string, cartItems: CartItem[], accessToken: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE}/cart/${userId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ cartItems }),
      });

      if (!response.ok) {
        let errorMessage = 'Failed to save cart';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          errorMessage = `${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('Error saving cart:', error);
      throw error;
    }
  }

  static async loadCart(userId: string, accessToken: string): Promise<CartItem[]> {
    try {
      const response = await fetch(`${API_BASE}/cart/${userId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        let errorMessage = 'Failed to load cart';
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
        console.error('Failed to parse cart response as JSON:', parseError);
        return []; // Return empty cart if parsing fails
      }
      return data.cart || [];
    } catch (error) {
      console.error('Error loading cart:', error);
      return [];
    }
  }

  static async clearCart(userId: string, accessToken: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE}/cart/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        let errorMessage = 'Failed to clear cart';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          errorMessage = `${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('Error clearing cart:', error);
      throw error;
    }
  }
}