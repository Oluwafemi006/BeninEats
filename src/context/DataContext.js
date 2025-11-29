import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { restaurants as initialRestaurants } from '../data/restaurants';
import { menuItems as initialProducts } from '../data/menuItems';
import { categories as initialCategories } from '../constants';
import { authAPI, restaurantAPI, menuAPI, cartAPI, orderAPI, userAPI } from '../services/api';

const DataContext = createContext();

export const useData = () => useContext(DataContext);

export const DataProvider = ({ children }) => {
    const [categories, setCategories] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [products, setProducts] = useState([]);
    const [cart, setCart] = useState([]);
    const [orders, setOrders] = useState([]);
    const [user, setUser] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [drivers, setDrivers] = useState([
        { id: 'd1', name: 'Jean Livreur', status: 'available', phone: '+229 60000001' },
        { id: 'd2', name: 'Paul Express', status: 'busy', phone: '+229 60000002' },
    ]);
    const [userMode, setUserMode] = useState('customer');

    // Load initial data
    useEffect(() => {
        loadData();
    }, []);

    // Save cart to async storage
    useEffect(() => {
        if (!isLoading) {
            AsyncStorage.setItem('cart', JSON.stringify(cart));
        }
    }, [cart, isLoading]);

    const loadData = async () => {
        try {
            setIsLoading(true);

            // Check if user is logged in
            const storedToken = await AsyncStorage.getItem('auth_token');
            const storedUser = await AsyncStorage.getItem('user');

            if (storedToken && storedUser) {
                const parsedUser = JSON.parse(storedUser);
                setUser(parsedUser);
                setIsAuthenticated(true);
                setUserMode(parsedUser.role || 'customer');
                fetchRestaurants();
                fetchCart();
                fetchOrders();
            } else {
                // Load demo data
                loadDemoData();
            }
        } catch (error) {
            console.error('Error loading data:', error);
            loadDemoData();
        } finally {
            setIsLoading(false);
        }
    };

    const loadDemoData = async () => {
        try {
            setCategories(initialCategories);
            setCompanies(initialRestaurants);
            setProducts(initialProducts);
            const storedCart = await AsyncStorage.getItem('cart');
            if (storedCart) {
                setCart(JSON.parse(storedCart));
            }
        } catch (error) {
            console.error('Error loading demo data:', error);
        }
    };

    // Auth Operations
    const login = async (email, password) => {
        try {
            setIsLoading(true);
            const response = await authAPI.login({
                username: email,
                password: password,
            });

            const userData = {
                id: response.user.id,
                username: response.user.username,
                email: response.user.email,
                role: response.user.profile?.role || 'customer',
                token: response.token,
            };

            setUser(userData);
            setIsAuthenticated(true);
            setUserMode(userData.role);
            await AsyncStorage.setItem('auth_token', response.token);
            await AsyncStorage.setItem('user', JSON.stringify(userData));
            
            // Fetch user data
            await Promise.all([fetchRestaurants(), fetchCart(), fetchOrders()]);
            
            return { success: true, user: userData };
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, error: error.message };
        } finally {
            setIsLoading(false);
        }
    };

    const signup = async (userData) => {
        try {
            setIsLoading(true);
            const response = await authAPI.register({
                username: userData.email.split('@')[0],
                email: userData.email,
                password: userData.password,
                password_confirm: userData.password,
                phone: userData.phone || '',
                role: userData.role || 'customer',
            });

            const newUser = {
                id: response.user.id,
                username: response.user.username,
                email: response.user.email,
                role: response.user.profile?.role || 'customer',
                token: response.token,
            };

            setUser(newUser);
            setIsAuthenticated(true);
            setUserMode(newUser.role);
            await AsyncStorage.setItem('auth_token', response.token);
            await AsyncStorage.setItem('user', JSON.stringify(newUser));
            
            await Promise.all([fetchRestaurants(), fetchCart(), fetchOrders()]);
            
            return { success: true, user: newUser };
        } catch (error) {
            console.error('Signup error:', error);
            return { success: false, error: error.message };
        } finally {
            setIsLoading(false);
        }
    };

    const logout = async () => {
        try {
            await authAPI.logout();
        } catch (error) {
            console.error('Logout error:', error);
        }
        setUser(null);
        setIsAuthenticated(false);
        setUserMode('customer');
        setCart([]);
        setOrders([]);
        await AsyncStorage.removeItem('auth_token');
        await AsyncStorage.removeItem('user');
    };

    // Fetch operations
    const fetchRestaurants = async () => {
        try {
            const response = await restaurantAPI.list();
            const restaurants = response.results || response;
            setCompanies(restaurants);
            return restaurants;
        } catch (error) {
            console.error('Error fetching restaurants:', error);
            loadDemoData();
            return [];
        }
    };

    const fetchMenuItems = async (restaurantId) => {
        try {
            const response = await restaurantAPI.getMenu(restaurantId);
            return response;
        } catch (error) {
            console.error('Error fetching menu:', error);
            return [];
        }
    };

    const fetchCart = async () => {
        try {
            if (isAuthenticated) {
                const response = await cartAPI.getCart();
                const cartItems = response.items || [];
                setCart(cartItems);
                return cartItems;
            }
        } catch (error) {
            console.error('Error fetching cart:', error);
        }
        return [];
    };

    const fetchOrders = async () => {
        try {
            if (isAuthenticated) {
                const response = await orderAPI.list();
                const ordersList = response.results || response;
                setOrders(ordersList);
                return ordersList;
            }
        } catch (error) {
            console.error('Error fetching orders:', error);
        }
        return [];
    };

    // Cart Operations
    const addToCart = async (product) => {
        if (isAuthenticated) {
            try {
                await cartAPI.addItem({
                    menu_item_id: product.id,
                    quantity: 1,
                });
                await fetchCart();
            } catch (error) {
                console.error('Error adding to cart:', error);
            }
        } else {
            // Fallback to local cart
            setCart((prev) => {
                const existing = prev.find((p) => p.id === product.id);
                if (existing) {
                    return prev.map((p) =>
                        p.id === product.id ? { ...p, quantity: p.quantity + 1 } : p
                    );
                }
                return [...prev, { ...product, quantity: 1 }];
            });
        }
    };

    const removeFromCart = async (productId) => {
        if (isAuthenticated) {
            try {
                const cartItem = cart.find((item) => item.id === productId || item.menu_item?.id === productId);
                if (cartItem) {
                    await cartAPI.removeItem({
                        cart_item_id: cartItem.id,
                    });
                    await fetchCart();
                }
            } catch (error) {
                console.error('Error removing from cart:', error);
            }
        } else {
            setCart((prev) => prev.filter((p) => p.id !== productId));
        }
    };

    const updateCartQuantity = async (productId, quantity) => {
        if (isAuthenticated) {
            try {
                const cartItem = cart.find((item) => item.id === productId || item.menu_item?.id === productId);
                if (cartItem && quantity > 0) {
                    await cartAPI.updateItem({
                        cart_item_id: cartItem.id,
                        quantity: quantity,
                    });
                    await fetchCart();
                }
            } catch (error) {
                console.error('Error updating cart:', error);
            }
        } else {
            setCart((prev) =>
                prev.map((p) =>
                    p.id === productId ? { ...p, quantity } : p
                ).filter((p) => p.quantity > 0)
            );
        }
    };

    const clearCart = async () => {
        if (isAuthenticated) {
            try {
                await cartAPI.clear();
            } catch (error) {
                console.error('Error clearing cart:', error);
            }
        }
        setCart([]);
    };

    // Order Operations
    const placeOrder = async (customerDetails) => {
        try {
            if (!isAuthenticated) {
                return { success: false, error: 'Must be logged in to place order' };
            }

            const orderData = {
                restaurant: customerDetails.restaurantId,
                delivery_address: customerDetails.address,
                delivery_phone: customerDetails.phone,
                notes: customerDetails.notes || '',
                subtotal: customerDetails.subtotal,
                delivery_fee: customerDetails.deliveryFee,
                total_amount: customerDetails.total,
                items: cart.map((item) => ({
                    menu_item_id: item.id || item.menu_item?.id,
                    quantity: item.quantity,
                    price: item.price,
                })),
            };

            const response = await orderAPI.create(orderData);
            await clearCart();
            await fetchOrders();
            return { success: true, order: response };
        } catch (error) {
            console.error('Error placing order:', error);
            return { success: false, error: error.message };
        }
    };

    const updateOrderStatus = async (orderId, status) => {
        try {
            await orderAPI.updateStatus(orderId, { status });
            await fetchOrders();
        } catch (error) {
            console.error('Error updating order status:', error);
        }
    };

    const cancelOrder = async (orderId) => {
        try {
            await orderAPI.cancel(orderId);
            await fetchOrders();
        } catch (error) {
            console.error('Error cancelling order:', error);
        }
    };

    // Vendor Operations
    const addProduct = async (product) => {
        const newProduct = { ...product, id: Date.now() };
        const updatedProducts = [...products, newProduct];
        setProducts(updatedProducts);
        await AsyncStorage.setItem('products', JSON.stringify(updatedProducts));
    };

    const setUserRole = async (role) => {
        setUserMode(role);
        if (user) {
            const updatedUser = { ...user, role };
            setUser(updatedUser);
            try {
                await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
            } catch (error) {
                console.error('Error updating user role:', error);
            }
        }
    };

    return (
        <DataContext.Provider
            value={{
                categories,
                companies,
                products,
                cart,
                orders,
                drivers,
                userMode,
                isLoading,
                user,
                isAuthenticated,
                // Auth
                login,
                signup,
                logout,
                // Cart
                addToCart,
                removeFromCart,
                updateCartQuantity,
                clearCart,
                // Orders
                placeOrder,
                updateOrderStatus,
                cancelOrder,
                // Data fetching
                fetchRestaurants,
                fetchMenuItems,
                fetchCart,
                fetchOrders,
                // Other
                addProduct,
                setUserRole,
            }}
        >
            {children}
        </DataContext.Provider>
    );
};
