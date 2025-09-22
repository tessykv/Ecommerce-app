import { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { ProductGrid } from "./components/ProductGrid";
import { ProductDetail } from "./components/ProductDetail";
import { Cart, CartItem } from "./components/Cart";
import { Product } from "./components/ProductCard";
import { AuthModal } from "./components/AuthModal";
import { UserProfile } from "./components/UserProfile";
import { Button } from "./components/ui/button";
import { supabase } from "./utils/supabase/client";
import { CartService } from "./utils/cartService";
import { OrderService } from "./utils/orderService";
import { toast } from "sonner@2.0.3";

interface User {
  id: string;
  email: string;
  user_metadata: {
    name?: string;
  };
}

// Mock product data
const mockProducts: Product[] = [
  {
    id: "1",
    name: "iPhone 15 Pro Max",
    price: 1199.99,
    image: "https://images.unsplash.com/photo-1640948612546-3b9e29c23e98?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBzbWFydHBob25lJTIwdGVjaG5vbG9neXxlbnwxfHx8fDE3NTg0NzA4NTZ8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
    description: "The most powerful iPhone with A17 Pro chip, titanium design, and advanced camera system. Perfect for professionals and content creators.",
    stock: 25,
    category: "Smartphones"
  },
  {
    id: "2",
    name: "Sony WH-1000XM5 Headphones",
    price: 399.99,
    image: "https://images.unsplash.com/photo-1632200004922-bc18602c79fc?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx3aXJlbGVzcyUyMGhlYWRwaG9uZXMlMjBhdWRpb3xlbnwxfHx8fDE3NTg1MDIxMDJ8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
    description: "Industry-leading noise canceling wireless headphones with 30-hour battery life and premium sound quality.",
    stock: 15,
    category: "Audio"
  },
  {
    id: "3",
    name: "MacBook Pro 16-inch M3 Max",
    price: 2499.99,
    image: "https://images.unsplash.com/photo-1591824148528-0f7fee5735c6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsYXB0b3AlMjBjb21wdXRlciUyMHdvcmtzcGFjZXxlbnwxfHx8fDE3NTg1NDM1MjJ8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
    description: "The ultimate pro laptop with M3 Max chip, stunning Liquid Retina XDR display, and all-day battery life for demanding workflows.",
    stock: 8,
    category: "Computers"
  },
  {
    id: "4",
    name: "PlayStation 5 Console",
    price: 499.99,
    image: "https://images.unsplash.com/photo-1655976796204-308e6f3deaa8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnYW1pbmclMjBjb25zb2xlJTIwY29udHJvbGxlcnxlbnwxfHx8fDE3NTg0NTM2MjN8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
    description: "Next-generation gaming console with lightning-fast loading, haptic feedback, and stunning 4K graphics for immersive gaming.",
    stock: 3,
    category: "Gaming"
  },
  {
    id: "5",
    name: "Apple Watch Series 9",
    price: 399.99,
    image: "https://images.unsplash.com/photo-1690016424217-03f4d9427a6a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzbWFydCUyMHdhdGNoJTIwZml0bmVzc3xlbnwxfHx8fDE3NTg1MTEzNjV8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
    description: "Advanced health and fitness tracking with ECG, blood oxygen monitoring, and crash detection in a sleek aluminum design.",
    stock: 20,
    category: "Wearables"
  },
  {
    id: "6",
    name: "iPad Pro 12.9-inch M2",
    price: 1099.99,
    image: "https://images.unsplash.com/photo-1601467295274-f2408b6e90f2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0YWJsZXQlMjBkZXZpY2UlMjByZWFkaW5nfGVufDF8fHx8MTc1ODU0NjAwOXww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
    description: "The most advanced iPad with M2 chip, Liquid Retina XDR display, and compatibility with Apple Pencil and Magic Keyboard.",
    stock: 12,
    category: "Tablets"
  }
];

export default function App() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoadingCart, setIsLoadingCart] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  // Authentication and cart persistence logic
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          setUser(session.user as User);
          setAccessToken(session.access_token);
          await loadUserCart(session.user.id, session.access_token);
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      }
    };

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session) {
        setUser(session.user as User);
        setAccessToken(session.access_token);
        await loadUserCart(session.user.id, session.access_token);
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setAccessToken(null);
        setCartItems([]);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Save cart to database whenever cart items change (for authenticated users)
  useEffect(() => {
    const saveCart = async () => {
      if (user && accessToken && !isLoadingCart && cartItems.length >= 0) {
        try {
          await CartService.saveCart(user.id, cartItems, accessToken);
        } catch (error) {
          console.error('Failed to save cart:', error);
          // Don't show error to user for cart save failures - it's background operation
        }
      }
    };

    // Add small delay to prevent rapid successive calls
    const timeoutId = setTimeout(saveCart, 300);
    return () => clearTimeout(timeoutId);
  }, [cartItems, user, accessToken, isLoadingCart]);

  const loadUserCart = async (userId: string, token: string) => {
    setIsLoadingCart(true);
    try {
      const savedCart = await CartService.loadCart(userId, token);
      setCartItems(savedCart);
      if (savedCart.length > 0) {
        toast.success(`Welcome back! Your cart has ${savedCart.length} item${savedCart.length > 1 ? 's' : ''}`);
      }
    } catch (error) {
      console.error('Failed to load cart:', error);
      // Don't show error for cart loading - user can continue shopping
    } finally {
      setIsLoadingCart(false);
    }
  };

  const handleLogin = () => {
    setIsAuthModalOpen(true);
  };

  const handleLogout = async () => {
    try {
      setShowProfile(false); // Close profile when logging out
      await supabase.auth.signOut();
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to logout');
    }
  };

  const handleProfileClick = () => {
    setShowProfile(true);
  };

  const handleAuthSuccess = () => {
    // Auth state will be handled by the onAuthStateChange listener
  };

  const handleViewDetails = (product: Product) => {
    setSelectedProduct(product);
  };

  const handleCloseDetails = () => {
    setSelectedProduct(null);
  };

  const handleAddToCart = (product: Product, quantity: number = 1) => {
    setCartItems(prevItems => {
      const existingItem = prevItems.find(item => item.product.id === product.id);
      
      if (existingItem) {
        const newQuantity = existingItem.quantity + quantity;
        if (newQuantity > product.stock) {
          toast.error(`Only ${product.stock} items available in stock`);
          return prevItems;
        }
        
        toast.success(`Updated ${product.name} quantity in cart`);
        return prevItems.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: newQuantity }
            : item
        );
      } else {
        if (quantity > product.stock) {
          toast.error(`Only ${product.stock} items available in stock`);
          return prevItems;
        }
        
        toast.success(`Added ${product.name} to cart`);
        return [...prevItems, { product, quantity }];
      }
    });
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity === 0) {
      handleRemoveItem(productId);
      return;
    }
    
    setCartItems(prevItems =>
      prevItems.map(item =>
        item.product.id === productId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCartItems(prevItems => prevItems.filter(item => item.product.id !== productId));
    toast.success("Item removed from cart");
  };

  const handleCheckout = async () => {
    if (!user) {
      toast.error('Please login to checkout');
      setIsAuthModalOpen(true);
      return;
    }

    try {
      // Create order in database
      if (accessToken) {
        const order = await OrderService.createOrder(user.id, cartItems, accessToken);
        
        // Clear cart after successful order creation
        await CartService.clearCart(user.id, accessToken);
        
        toast.success(`Order ${order.orderNumber} placed successfully!`);
        setCartItems([]);
        setIsCartOpen(false);
      }
    } catch (error) {
      console.error('Checkout error:', error);
      toast.error('Failed to complete checkout');
    }
  };

  const totalCartItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Show profile page if user is logged in and profile is requested
  if (showProfile && user && accessToken) {
    return (
      <UserProfile
        user={user}
        accessToken={accessToken}
        onClose={() => setShowProfile(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header 
        onCartClick={() => setIsCartOpen(true)}
        cartItemCount={totalCartItems}
        user={user}
        onLoginClick={handleLogin}
        onLogout={handleLogout}
        onProfileClick={handleProfileClick}
      />
      
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Featured Products</h2>
          <p className="text-muted-foreground">
            Discover the latest tech gadgets and electronics at unbeatable prices
          </p>
        </div>
        
        <ProductGrid
          products={mockProducts}
          onViewDetails={handleViewDetails}
          onAddToCart={handleAddToCart}
        />
      </main>
      
      <ProductDetail
        product={selectedProduct}
        isOpen={!!selectedProduct}
        onClose={handleCloseDetails}
        onAddToCart={handleAddToCart}
      />
      
      <Cart
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onCheckout={handleCheckout}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}