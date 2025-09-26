import React from "react";
import { ArrowLeft, Package, Calendar, CreditCard, Truck, CheckCircle, XCircle, Clock } from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { Order } from "../utils/orderService";
import { ImageWithFallback } from "./figma/ImageWithFallback";

interface OrderDetailProps {
  order: Order;
  onBack: () => void;
  onClose: () => void;
}

export function OrderDetail({ order, onBack, onClose }: OrderDetailProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price);
  };

  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-600" />;
      case 'cancelled':
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return <Package className="w-5 h-5" />;
    }
  };

  const getStatusVariant = (status: Order['status']) => {
    switch (status) {
      case 'completed':
        return 'default';
      case 'pending':
        return 'secondary';
      case 'cancelled':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const getStatusDescription = (status: Order['status']) => {
    switch (status) {
      case 'completed':
        return 'Your order has been completed and delivered.';
      case 'pending':
        return 'Your order is being processed and will be shipped soon.';
      case 'cancelled':
        return 'This order has been cancelled.';
      default:
        return 'Order status unknown.';
    }
  };

  // Use saved discount values from the order, or calculate fallback values
  const originalSubtotal = order.subtotal || order.items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const productDiscountAmount = order.productDiscountAmount || 0;
  const couponDiscountAmount = order.couponDiscountAmount || 0;
  const totalDiscountAmount = order.totalDiscountAmount || (productDiscountAmount + couponDiscountAmount);
  const subtotal = originalSubtotal - productDiscountAmount;
  const shipping = order.total - subtotal + couponDiscountAmount > 50 ? 0 : 9.99;
  const tax = subtotal * 0.08;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={onBack}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Orders
          </Button>
          
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold">Order Details</h1>
              <p className="text-muted-foreground">Order #{order.orderNumber}</p>
            </div>
            <Button variant="outline" onClick={onClose}>
              Back to Store
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Order Information */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Order Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(order.status)}
                    <Badge variant={getStatusVariant(order.status)}>
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </Badge>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  {getStatusDescription(order.status)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Order Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Order Number</p>
                  <p className="font-medium">{order.orderNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Order Date</p>
                  <p className="font-medium">{formatDate(order.createdAt)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Items</p>
                  <p className="font-medium">{order.items.reduce((sum, item) => sum + item.quantity, 0)}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatPrice(originalSubtotal)}</span>
                </div>
                {productDiscountAmount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span className="text-muted-foreground">Product Discount</span>
                    <span>-{formatPrice(productDiscountAmount)}</span>
                  </div>
                )}
                {couponDiscountAmount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span className="text-muted-foreground">
                      Coupon Discount {order.couponCode && `(${order.couponCode})`}
                    </span>
                    <span>-{formatPrice(couponDiscountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span>{formatPrice(tax)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span>{formatPrice(order.total)}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Order Items */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Items Ordered ({order.items.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {order.items.map((item, index) => (
                    <div key={index} className="flex items-start gap-4 p-4 border rounded-lg">
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted">
                        <ImageWithFallback
                          src={item.product.imageUrl}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold mb-1">{item.product.name}</h3>
                        <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                          {item.product.description}
                        </p>
                        <div className="flex items-center gap-4 text-sm">
                          <span className="text-muted-foreground">
                            Quantity: {item.quantity}
                          </span>
                          <div className="flex items-center gap-2">
                            {item.product.discount_amount && item.product.discount_amount > 0 ? (
                              <div className="flex items-center gap-1">
                                <span className="text-muted-foreground line-through">
                                  {formatPrice(item.product.price)}
                                </span>
                                <span className="text-green-600 font-medium">
                                  {formatPrice(item.product.price - item.product.discount_amount)}
                                </span>
                                <Badge variant="destructive" className="text-xs">
                                  {item.product.discount_type === 'percentage' 
                                    ? `${item.product.discount_value}% OFF` 
                                    : `${formatPrice(item.product.discount_value)} OFF`}
                                </Badge>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">
                                Unit Price: {formatPrice(item.product.price)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        {item.product.discount_amount && item.product.discount_amount > 0 ? (
                          <div className="text-right">
                            <p className="text-sm text-muted-foreground line-through">
                              {formatPrice(item.product.price * item.quantity)}
                            </p>
                            <p className="font-semibold text-green-600">
                              {formatPrice((item.product.price - item.product.discount_amount) * item.quantity)}
                            </p>
                          </div>
                        ) : (
                          <p className="font-semibold">{formatPrice(item.product.price * item.quantity)}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}