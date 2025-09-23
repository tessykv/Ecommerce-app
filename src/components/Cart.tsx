import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "./ui/sheet";
import { Button } from "./ui/button";
import { Separator } from "./ui/separator";
import { Badge } from "./ui/badge";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { Product } from "../utils/productService";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { CouponInput, CouponDetails } from "./CouponInput";
import { CouponService } from "../utils/couponService";
import { useState, useEffect } from "react";

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: (appliedCoupon?: any) => void;
  accessToken?: string | null;
}

export function Cart({ 
  isOpen, 
  onClose, 
  cartItems, 
  onUpdateQuantity, 
  onRemoveItem,
  onCheckout,
  accessToken
}: CartProps) {
  console.log("🚀 ~ Cart ~ cartItems:", cartItems)
  
  const [appliedCoupon, setAppliedCoupon] = useState<CouponDetails | null>(null);
  const [cartTotals, setCartTotals] = useState({
    subtotal: 0,
    productDiscountAmount: 0,
    couponDiscountAmount: 0,
    totalDiscountAmount: 0,
    shipping: 0,
    finalTotal: 0,
    grandTotal: 0
  });

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  // Calculate cart totals whenever cart items or coupon changes
  useEffect(() => {
    const calculateTotals = () => {
      // Calculate product-level discounts and subtotal
      let subtotal = 0;
      let productDiscountAmount = 0;

      cartItems.forEach(item => {
        const originalPrice = item.product.price * item.quantity;
        const itemDiscount = CouponService.calculateProductDiscount(item.product) * item.quantity;
        subtotal += (originalPrice - itemDiscount);
        productDiscountAmount += itemDiscount;
      });

      // Calculate coupon discount
      const couponDiscountAmount = appliedCoupon ? appliedCoupon.discount_amount : 0;
      const totalDiscountAmount = productDiscountAmount + couponDiscountAmount;
      const finalTotal = subtotal - couponDiscountAmount;
      const shipping = finalTotal > 50 ? 0 : 9.99;
      const grandTotal = finalTotal + shipping;

      setCartTotals({
        subtotal,
        productDiscountAmount,
        couponDiscountAmount,
        totalDiscountAmount,
        shipping,
        finalTotal,
        grandTotal
      });
    };

    calculateTotals();
  }, [cartItems, appliedCoupon]);

  const handleCouponApplied = (coupon: CouponDetails) => {
    setAppliedCoupon(coupon);
  };

  const handleCouponRemoved = () => {
    setAppliedCoupon(null);
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity < 1) {
      toast.error("Quantity cannot be less than 1");
      return;
    }
    
    const item = cartItems.find(item => item.product.id === productId);
    if (item && quantity > item.product.stock_quantity) {
      toast.error(`Only ${item.product.stock_quantity} items available in stock`);
      return;
    }
    
    onUpdateQuantity(productId, quantity);
    toast.success("Quantity updated");
  };

  const handleRemoveItem = (productId: string) => {
    const item = cartItems.find(item => item.product.id === productId);
    if (item) {
      onRemoveItem(productId);
      toast.success(`${item.product.name} removed from cart`);
    }
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) {
      toast.error("Your cart is empty");
      return;
    }
    
    toast.success("Redirecting to checkout...");
    onCheckout(appliedCoupon);
  };


  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Shopping Cart ({cartItems.length})</SheetTitle>
          <SheetDescription>
            Review and manage items in your shopping cart
          </SheetDescription>
        </SheetHeader>
        
        <div className="flex flex-col h-full">
          {cartItems.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <p className="text-muted-foreground mb-2">Your cart is empty</p>
                <Button onClick={onClose}>Continue Shopping</Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto py-4">
                <div className="space-y-4">
                  {cartItems.map((item) => (
                    <div key={item.product.id} className="flex gap-3 p-3 border rounded-lg">
                      <div className="w-16 h-16 rounded-md overflow-hidden flex-shrink-0">
                        <ImageWithFallback
                          src={item.product.image_url}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium truncate">{item.product.name}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="secondary" className="text-xs">
                            {item.product.category}
                          </Badge>
                          <div className="flex items-center gap-1">
                            {(() => {
                              const itemDiscount = CouponService.calculateProductDiscount(item.product);
                              const hasDiscount = itemDiscount > 0;
                              const originalPrice = item.product.price;
                              const discountedPrice = originalPrice - itemDiscount;
                              
                              return hasDiscount ? (
                                <>
                                  <span className="text-sm font-medium text-primary">
                                    {formatPrice(discountedPrice)}
                                  </span>
                                  <span className="text-xs text-muted-foreground line-through">
                                    {formatPrice(originalPrice)}
                                  </span>
                                </>
                              ) : (
                                <span className="text-sm font-medium">
                                  {formatPrice(originalPrice)}
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleUpdateQuantity(item.product.id, item.quantity - 1)}
                              disabled={item.quantity <= 1}
                              className="h-8 w-8 p-0"
                            >
                              <Minus className="w-3 h-3" />
                            </Button>
                            <span className="w-8 text-center text-sm">{item.quantity}</span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleUpdateQuantity(item.product.id, item.quantity + 1)}
                              disabled={item.quantity >= item.product.stock_quantity}
                              className="h-8 w-8 p-0"
                            >
                              <Plus className="w-3 h-3" />
                            </Button>
                          </div>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveItem(item.product.id)}
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="border-t pt-4">
                {/* Coupon Input */}
                {accessToken && (
                  <div className="mb-4">
                    <CouponInput
                      onCouponApplied={handleCouponApplied}
                      onCouponRemoved={handleCouponRemoved}
                      appliedCoupon={appliedCoupon}
                      cartSubtotal={cartTotals.subtotal}
                      accessToken={accessToken}
                    />
                  </div>
                )}
                
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal</span>
                    <span>{formatPrice(cartTotals.subtotal + cartTotals.productDiscountAmount)}</span>
                  </div>
                  
                  {cartTotals.productDiscountAmount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Product Discount</span>
                      <span>-{formatPrice(cartTotals.productDiscountAmount)}</span>
                    </div>
                  )}
                  
                  {cartTotals.couponDiscountAmount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Coupon Discount ({appliedCoupon?.code})</span>
                      <span>-{formatPrice(cartTotals.couponDiscountAmount)}</span>
                    </div>
                  )}
                  
                  <div className="flex justify-between text-sm">
                    <span>Shipping</span>
                    <span>{cartTotals.shipping === 0 ? 'Free' : formatPrice(cartTotals.shipping)}</span>
                  </div>
                  
                  {cartTotals.finalTotal > 0 && cartTotals.finalTotal < 50 && (
                    <p className="text-xs text-muted-foreground">
                      Add {formatPrice(50 - cartTotals.finalTotal)} more for free shipping
                    </p>
                  )}
                  
                  <Separator />
                  <div className="flex justify-between font-medium">
                    <span>Total</span>
                    <span>{formatPrice(cartTotals.grandTotal)}</span>
                  </div>
                </div>
                
                <Button onClick={handleCheckout} className="w-full" size="lg">
                  Proceed to Checkout
                </Button>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}