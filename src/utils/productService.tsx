import { supabase } from './supabase/client';
import { projectId } from './supabase/info';

const API_BASE = `https://${projectId}.supabase.co/functions/v1`;

export interface Product {
  id: string;
  name: string;
  price: number;
  image_url: string;
  description: string;
  stock_quantity: number;
  category: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // Discount fields (from product_discounts table)
  discount_type?: 'fixed' | 'percentage' | null;
  discount_value?: number | null;
  discount_start_date?: string | null;
  discount_end_date?: string | null;
  discount_is_active?: boolean | null;
  discount_amount?: number | null;
  discounted_price?: number | null;
}

export class ProductService {
  static async getProducts(): Promise<Product[]> {
    try {
      // Use your existing server endpoint to get products with calculated discounts
      const response = await fetch(`${API_BASE}/products/with-discounts`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch products');
      }

      const result = await response.json();
      return result.products || [];
    } catch (error) {
      console.error('Error fetching products:', error);
      // Fallback to direct Supabase query if server endpoint fails
      try {
        // First get all products
        const { data: products, error: productsError } = await supabase
          .from('products')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false });

        if (productsError) {
          throw productsError;
        }

        // Then get all active discounts
        const { data: discounts, error: discountsError } = await supabase
          .from('product_discounts')
          .select('*')
          .eq('is_active', true);

        if (discountsError) {
          console.warn('Could not fetch discounts:', discountsError);
        }

        // Transform the data to include discount information
        const productsWithDiscounts = (products || []).map(product => {
          // Find the first active discount for this product
          const discount = (discounts || []).find(d => d.product_id === product.id);
          
          let isDiscountActive = false;
          let discountAmount = 0;
          
          if (discount) {
            const now = new Date();
            const startDate = discount.valid_from ? new Date(discount.valid_from) : null;
            const endDate = discount.valid_until ? new Date(discount.valid_until) : null;
            
            isDiscountActive = (!startDate || now >= startDate) && (!endDate || now <= endDate);
            
            if (isDiscountActive) {
              if (discount.discount_type === 'fixed') {
                discountAmount = Math.min(discount.discount_value, product.price);
              } else if (discount.discount_type === 'percentage') {
                discountAmount = product.price * (discount.discount_value / 100);
              }
            }
          }
          
          return {
            ...product,
            discount_type: discount?.discount_type || null,
            discount_value: discount?.discount_value || null,
            discount_start_date: discount?.valid_from || null,
            discount_end_date: discount?.valid_until || null,
            discount_is_active: isDiscountActive,
            discount_amount: discountAmount,
            discounted_price: product.price - discountAmount
          };
        });

        return productsWithDiscounts;
      } catch (fallbackError) {
        console.error('Fallback query also failed:', fallbackError);
        throw error; // Throw the original error
      }
    }
  }

  static async getProductById(id: string): Promise<Product | null> {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          product_discounts (
            discount_type,
            discount_value,
            is_active,
            valid_from,
            valid_until
          )
        `)
        .eq('id', id)
        .eq('is_active', true)
        .single();

      if (error) {
        throw error;
      }

      // Transform the data to include discount information
      const discount = data.product_discounts?.[0]; // Get the first active discount
      return {
        ...data,
        discount_type: discount?.discount_type || null,
        discount_value: discount?.discount_value || null,
        discount_start_date: discount?.valid_from || null,
        discount_end_date: discount?.valid_until || null,
        discount_is_active: discount?.is_active || false,
        product_discounts: undefined // Remove the nested object
      };
    } catch (error) {
      console.error('Error fetching product:', error);
      return null;
    }
  }
} 