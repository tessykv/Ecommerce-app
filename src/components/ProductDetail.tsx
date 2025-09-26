import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { Product } from "./components/ProductCard";
import { Minus, Plus, ShoppingCart, Star } from "lucide-react";
import { useState } from "react";

interface ProductDetailProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductDetail({ product, isOpen, onClose, onAddToCart }: ProductDetailProps) {
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  // Use pre-calculated discount data from the Edge Function
  const discount = {
    hasDiscount: product.discount_is_active && product.discount_amount && product.discount_amount > 0,
    originalPrice: product.price,
    discountedPrice: product.discounted_price || product.price,
    discountAmount: product.discount_amount || 0
  };

  const handleQuantityChange = (delta: number) => {
    const newQuantity = quantity + delta;
    if (newQuantity >= 1 && newQuantity <= product.stock_quantity) {
      setQuantity(newQuantity);
    }
  };

  const handleAddToCart = () => {
    onAddToCart(product, quantity);
    setQuantity(1);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-left">{product.name}</DialogTitle>
          <DialogDescription className="text-left">
            View detailed product information and add to cart
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid md:grid-cols-2 gap-6">
          {/* Product Image */}
          <div className="aspect-square overflow-hidden rounded-lg">
            <ImageWithFallback
              src={product.image_url}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          
          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="secondary">{product.category}</Badge>
                <p className="text-sm text-muted-foreground">
                  {product.stock_quantity} in stock
                </p>
              </div>
              
              <div className="flex items-center gap-2 mb-4">
                <div className="flex items-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">(4.8) 324 reviews</span>
              </div>
              
              <div className="mb-4">
                {discount.hasDiscount ? (
                  <div className="flex items-center gap-3">
                    <p className="text-3xl font-bold text-primary">
                      {formatPrice(discount.discountedPrice)}
                    </p>
                    <div className="flex flex-col">
                      <p className="text-lg text-muted-foreground line-through">
                        {formatPrice(discount.originalPrice)}
                      </p>
                      <Badge variant="destructive" className="text-sm w-fit">
                        {product.discount_type === 'percentage' 
                          ? `${product.discount_value}% OFF` 
                          : `${formatPrice(product.discount_value!)} OFF`}
                      </Badge>
                    </div>
                  </div>
                ) : (
                  <p className="text-3xl font-bold text-primary">
                    {formatPrice(product.price)}
                  </p>
                )}
              </div>
            </div>
            
            <Separator />
            
            <div>
              <h4 className="font-medium mb-2">Description</h4>
              <p className="text-muted-foreground leading-relaxed">
                {product.description}
              </p>
            </div>
            
            <div>
              <h4 className="font-medium mb-2">Features</h4>
              <ul className="text-muted-foreground space-y-1">
                <li>• Premium build quality</li>
                <li>• 1-year manufacturer warranty</li>
                <li>• Free shipping on orders over $50</li>
                <li>• 30-day return policy</li>
              </ul>
            </div>
            
            <Separator />
            
            {/* Quantity and Add to Cart */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Quantity</label>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuantityChange(-1)}
                    disabled={quantity <= 1}
                  >
                    <Minus className="w-4 h-4" />
                  </Button>
                  <span className="w-12 text-center font-medium">{quantity}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuantityChange(1)}
                    disabled={quantity >= product.stock_quantity}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              <div className="flex gap-3">
                <Button
                  onClick={handleAddToCart}
                  disabled={product.stock_quantity === 0}
                  className="flex-1"
                  size="lg"
                >
                  <ShoppingCart className="w-4 h-4 mr-2" />
                  Add to Cart - {formatPrice(discount.discountedPrice * quantity)}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}