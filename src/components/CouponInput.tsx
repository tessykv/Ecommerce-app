import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { X, Tag, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { CouponService } from '../utils/couponService';

export interface CouponDetails {
  id: string;
  code: string;
  description: string;
  discount_type: 'fixed' | 'percentage';
  discount_value: number;
  discount_amount: number;
}

interface CouponInputProps {
  onCouponApplied: (coupon: CouponDetails) => void;
  onCouponRemoved: () => void;
  appliedCoupon: CouponDetails | null;
  cartSubtotal: number;
  disabled?: boolean;
  accessToken?: string | null;
}

export function CouponInput({ 
  onCouponApplied, 
  onCouponRemoved, 
  appliedCoupon, 
  cartSubtotal,
  disabled = false,
  accessToken
}: CouponInputProps) {
  const [couponCode, setCouponCode] = useState('');
  const [isValidating, setIsValidating] = useState(false);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  const validateCoupon = async (code: string) => {
    if (!code.trim()) {
      toast.error('Please enter a coupon code');
      return;
    }

    if (!accessToken) {
      toast.error('Please login to use coupons');
      return;
    }

    setIsValidating(true);
    
    try {
      const result = await CouponService.validateCoupon(
        code.trim().toUpperCase(),
        cartSubtotal,
        accessToken
      );

      if (result.valid && result.coupon) {
        onCouponApplied(result.coupon);
        setCouponCode('');
        toast.success('Coupon applied successfully!');
      } else {
        if (result.error === 'Minimum order amount not met') {
          toast.error(`Your order must be at least ${formatPrice(result.minimum_amount || 0)} to use this coupon`);
        } else {
          toast.error(result.error || 'Invalid coupon code');
        }
      }
    } catch (error) {
      console.error('Error validating coupon:', error);
      toast.error('Failed to validate coupon. Please try again.');
    } finally {
      setIsValidating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidating && !disabled) {
      validateCoupon(couponCode);
    }
  };

  const handleRemoveCoupon = () => {
    onCouponRemoved();
    toast.success('Coupon removed');
  };

  return (
    <div className="space-y-3">
      {appliedCoupon ? (
        <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <div>
              <p className="text-sm font-medium text-green-800">
                Coupon Applied: {appliedCoupon.code}
              </p>
              <p className="text-xs text-green-600">
                {appliedCoupon.description}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-green-700 bg-green-100">
              -{formatPrice(appliedCoupon.discount_amount)}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRemoveCoupon}
              disabled={disabled}
              className="h-6 w-6 p-0 text-green-600 hover:text-green-800"
            >
              <X className="w-3 h-3" />
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="flex-1 relative">
            <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Enter coupon code"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              disabled={disabled || isValidating}
              className="pl-10"
            />
          </div>
          <Button
            type="submit"
            disabled={disabled || isValidating || !couponCode.trim()}
            size="sm"
          >
            {isValidating ? 'Validating...' : 'Apply'}
          </Button>
        </form>
      )}
      
      {/* Help text */}
      <div className="flex items-start gap-2 text-xs text-muted-foreground">
        <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
        <div>
          <p>Enter a valid coupon code to get discounts on your order.</p>
          <p>Some coupons may have minimum order requirements.</p>
        </div>
      </div>
    </div>
  );
}
