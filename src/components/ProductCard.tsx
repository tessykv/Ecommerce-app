import { Card, CardContent, CardFooter } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { ImageWithFallback } from "./figma/ImageWithFallback";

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
}

interface ProductCardProps {
  product: Product;
  onViewDetails: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({ product, onViewDetails, onAddToCart }: ProductCardProps) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  return (
    <Card className="h-full flex flex-col hover:shadow-lg transition-shadow duration-200">
      <CardContent className="p-0 flex-1">
        <div className="relative aspect-square overflow-hidden rounded-t-lg">
          <ImageWithFallback
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-200 cursor-pointer"
            onClick={() => onViewDetails(product)}
          />
          {product.stock_quantity < 10 && (
            <Badge variant="destructive" className="absolute top-2 right-2">
              {product.stock_quantity === 0 ? 'Out of Stock' : `Only ${product.stock_quantity} left`}
            </Badge>
          )}
        </div>
        
        <div className="p-4">
          <div className="flex items-start justify-between gap-2 mb-2">
            <h3 
              className="font-medium line-clamp-2 cursor-pointer hover:text-primary transition-colors"
              onClick={() => onViewDetails(product)}
            >
              {product.name}
            </h3>
            <Badge variant="secondary" className="text-xs whitespace-nowrap">
              {product.category}
            </Badge>
          </div>
          
          <p className="text-2xl font-bold text-primary mb-2">
            {formatPrice(product.price)}
          </p>
          
          <p className="text-muted-foreground text-sm line-clamp-2">
            {product.description}
          </p>
        </div>
      </CardContent>
      
      <CardFooter className="p-4 pt-0 flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onViewDetails(product)}
          className="flex-1"
        >
          View Details
        </Button>
        {product.stock_quantity > 0 ? (
          <Button
            onClick={() => onAddToCart(product)}
            className="flex-1"
          >
            Add to Cart
          </Button>
        ) : (
          <Button disabled className="flex-1">
            Out of Stock
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}