import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Initialize Supabase client
const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

// Enable logger
app.use("*", logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-cd4b9d55/health", (c) => {
  return c.json({ status: "ok" });
});

// Auth signup endpoint
app.post("/make-server-cd4b9d55/auth/signup", async (c) => {
  try {
    const { email, password, name } = await c.req.json();

    if (!email || !password || !name) {
      return c.json(
        { error: "Email, password, and name are required" },
        400,
      );
    }

    const { data, error } =
      await supabase.auth.admin.createUser({
        email,
        password,
        user_metadata: { name },
        // Automatically confirm the user's email since an email server hasn't been configured.
        email_confirm: true,
      });

    if (error) {
      console.log("Signup error:", error);
      return c.json({ error: error.message }, 400);
    }

    return c.json({
      user: data.user,
      message: "User created successfully",
    });
  } catch (error) {
    console.log("Signup server error:", error);
    return c.json(
      { error: "Internal server error during signup" },
      500,
    );
  }
});

// Get user cart
app.get("/make-server-cd4b9d55/cart/:userId", async (c) => {
  try {
    const userId = c.req.param("userId");
    const accessToken = c.req
      .header("Authorization")
      ?.split(" ")[1];

    if (!accessToken) {
      return c.json(
        { error: "Authorization token required" },
        401,
      );
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(accessToken);
    if (!user || user.id !== userId) {
      return c.json(
        { error: "Unauthorized access to cart" },
        401,
      );
    }

    const cartData = await kv.get(`cart:${userId}`);
    return c.json({ cart: cartData || [] });
  } catch (error) {
    console.log("Get cart error:", error);
    return c.json(
      { error: "Internal server error while fetching cart" },
      500,
    );
  }
});

// Save user cart
app.post("/make-server-cd4b9d55/cart/:userId", async (c) => {
  try {
    const userId = c.req.param("userId");
    const accessToken = c.req
      .header("Authorization")
      ?.split(" ")[1];
    const { cartItems } = await c.req.json();

    if (!accessToken) {
      return c.json(
        { error: "Authorization token required" },
        401,
      );
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(accessToken);
    if (!user || user.id !== userId) {
      return c.json(
        { error: "Unauthorized access to cart" },
        401,
      );
    }

    await kv.set(`cart:${userId}`, cartItems);
    return c.json({ message: "Cart saved successfully" });
  } catch (error) {
    console.log("Save cart error:", error);
    return c.json(
      { error: "Internal server error while saving cart" },
      500,
    );
  }
});

// Clear user cart
app.delete("/make-server-cd4b9d55/cart/:userId", async (c) => {
  try {
    const userId = c.req.param("userId");
    const accessToken = c.req
      .header("Authorization")
      ?.split(" ")[1];

    if (!accessToken) {
      return c.json(
        { error: "Authorization token required" },
        401,
      );
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(accessToken);
    if (!user || user.id !== userId) {
      return c.json(
        { error: "Unauthorized access to cart" },
        401,
      );
    }

    await kv.del(`cart:${userId}`);
    return c.json({ message: "Cart cleared successfully" });
  } catch (error) {
    console.log("Clear cart error:", error);
    return c.json(
      { error: "Internal server error while clearing cart" },
      500,
    );
  }
});

// Create new order
app.post("/make-server-cd4b9d55/orders", async (c) => {
  try {
    const accessToken = c.req
      .header("Authorization")
      ?.split(" ")[1];
    const { 
      userId, 
      items, 
      total, 
      orderNumber, 
      status,
      couponCode,
      couponDiscountAmount,
      productDiscountAmount,
      subtotal,
      totalDiscountAmount
    } = await c.req.json();

    if (!accessToken) {
      return c.json(
        { error: "Authorization token required" },
        401,
      );
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(accessToken);
    if (!user || user.id !== userId) {
      return c.json(
        { error: "Unauthorized access" },
        401,
      );
    }

    const orderId = crypto.randomUUID();
    const order = {
      id: orderId,
      userId,
      items,
      total,
      orderNumber,
      status: status || 'pending',
      createdAt: new Date().toISOString(),
      // Include discount information
      couponCode: couponCode || null,
      couponDiscountAmount: couponDiscountAmount || 0,
      productDiscountAmount: productDiscountAmount || 0,
      subtotal: subtotal || total,
      totalDiscountAmount: totalDiscountAmount || 0
    };

    // Save order to KV store
    await kv.set(`order:${orderId}`, order);
    
    // Also save to user's orders list
    const userOrders = await kv.get(`orders:${userId}`) || [];
    userOrders.push(orderId);
    await kv.set(`orders:${userId}`, userOrders);

    return c.json(order);
  } catch (error) {
    console.log("Create order error:", error);
    return c.json(
      { error: "Internal server error while creating order" },
      500,
    );
  }
});

// Get user orders
app.get("/make-server-cd4b9d55/orders/:userId", async (c) => {
  try {
    const userId = c.req.param("userId");
    const accessToken = c.req
      .header("Authorization")
      ?.split(" ")[1];

    if (!accessToken) {
      return c.json(
        { error: "Authorization token required" },
        401,
      );
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(accessToken);
    if (!user || user.id !== userId) {
      return c.json(
        { error: "Unauthorized access to orders" },
        401,
      );
    }

    const orderIds = await kv.get(`orders:${userId}`) || [];
    const orders = [];
    
    for (const orderId of orderIds) {
      const order = await kv.get(`order:${orderId}`);
      if (order) {
        orders.push(order);
      }
    }

    return c.json({ orders });
  } catch (error) {
    console.log("Get orders error:", error);
    return c.json(
      { error: "Internal server error while fetching orders" },
      500,
    );
  }
});

// Get specific order
app.get("/make-server-cd4b9d55/orders/detail/:orderId", async (c) => {
  try {
    const orderId = c.req.param("orderId");
    const accessToken = c.req
      .header("Authorization")
      ?.split(" ")[1];

    if (!accessToken) {
      return c.json(
        { error: "Authorization token required" },
        401,
      );
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(accessToken);
    if (!user) {
      return c.json(
        { error: "Unauthorized access" },
        401,
      );
    }

    const order = await kv.get(`order:${orderId}`);
    if (!order) {
      return c.json(
        { error: "Order not found" },
        404,
      );
    }

    // Verify user owns this order
    if (order.userId !== user.id) {
      return c.json(
        { error: "Unauthorized access to order" },
        401,
      );
    }

    return c.json(order);
  } catch (error) {
    console.log("Get order error:", error);
    return c.json(
      { error: "Internal server error while fetching order" },
      500,
    );
  }
});

// Update order status
app.put("/make-server-cd4b9d55/orders/:orderId/status", async (c) => {
  try {
    const orderId = c.req.param("orderId");
    const accessToken = c.req
      .header("Authorization")
      ?.split(" ")[1];
    const { status } = await c.req.json();

    if (!accessToken) {
      return c.json(
        { error: "Authorization token required" },
        401,
      );
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(accessToken);
    if (!user) {
      return c.json(
        { error: "Unauthorized access" },
        401,
      );
    }

    const order = await kv.get(`order:${orderId}`);
    if (!order) {
      return c.json(
        { error: "Order not found" },
        404,
      );
    }

    // Verify user owns this order
    if (order.userId !== user.id) {
      return c.json(
        { error: "Unauthorized access to order" },
        401,
      );
    }

    // Update order status
    order.status = status;
    order.updatedAt = new Date().toISOString();
    await kv.set(`order:${orderId}`, order);

    return c.json({ message: "Order status updated successfully" });
  } catch (error) {
    console.log("Update order status error:", error);
    return c.json(
      { error: "Internal server error while updating order" },
      500,
    );
  }
});

Deno.serve(app.fetch);