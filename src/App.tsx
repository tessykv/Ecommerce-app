import React, { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { ProductGrid } from "./components/ProductGrid";
import { ProductDetail } from "./components/ProductDetail";
import { Cart, CartItem } from "./components/Cart";
import { AuthModal } from "./components/AuthModal";
import { UserProfile } from "./components/UserProfile";
import { Button } from "./components/ui/button";
import { supabase } from "./utils/supabase/client";
import { CartService } from "./utils/cartService";
import { OrderService } from "./utils/orderService";
import { ProductService, Product } from "./utils/productService";
import { toast } from "sonner";
import { Toaster } from "./components/ui/sonner";

interface User {
  id: string;
  email: string;
  user_metadata: {
    name?: string;
  };
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoadingCart, setIsLoadingCart] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  // Load products from database
  useEffect(() => {
    const loadProducts = async () => {
      try {
        setIsLoadingProducts(true);
        const fetchedProducts = await ProductService.getProducts();
        setProducts(fetchedProducts);
      } catch (error) {
        console.error('Error loading products:', error);
        toast.error('Failed to load products');
      } finally {
        setIsLoadingProducts(false);
      }
    };

    loadProducts();
  }, []);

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
        if (newQuantity > product.stock_quantity) {
          toast.error(`Only ${product.stock_quantity} items available in stock`);
          return prevItems;
        }
        
        toast.success(`Updated ${product.name} quantity in cart`);
        return prevItems.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: newQuantity }
            : item
        );
      } else {
        if (quantity > product.stock_quantity) {
          toast.error(`Only ${product.stock_quantity} items available in stock`);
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

  const handleCheckout = async (appliedCoupon?: any) => {
    if (!user) {
      toast.error('Please login to checkout');
      setIsAuthModalOpen(true);
      return;
    }

    try {
      // Create order in database
      if (accessToken) {
        const couponDetails = appliedCoupon ? {
          code: appliedCoupon.code,
          id: appliedCoupon.id,
          discountAmount: appliedCoupon.discount_amount
        } : null;

        const order = await OrderService.createOrder(user.id, cartItems, accessToken, couponDetails);
        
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
        
        {isLoadingProducts ? (
          <div className="flex justify-center items-center py-12">
            <div className="text-lg">Loading products...</div>
          </div>
        ) : (
          <ProductGrid
            products={products}
            onViewDetails={handleViewDetails}
            onAddToCart={handleAddToCart}
          />
        )}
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
        accessToken={accessToken}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
      <Toaster />
    </div>
  );
}