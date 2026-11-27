import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as cartApi from '../api/cart';
import { getErrorMessage } from '../api/client';
import type { Cart } from '../types';
import { CartContext, type CartContextValue } from './cartContext';

export default function CartProvider({ children }: { children: ReactNode }) {
    const [cart, setCart] = useState<Cart | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Exécute une action sur le panier ; renvoie true si elle a réussi
    const run = useCallback(async (action: () => Promise<Cart>): Promise<boolean> => {
        try {
            setCart(await action());
            setError('');
            return true;
        } catch (err) {
            setError(getErrorMessage(err));
            return false;
        }
    }, []);

    // Chargement initial du panier de la session
    useEffect(() => {
        let cancelled = false;
        cartApi
            .fetchCart()
            .then((data) => {
                if (!cancelled) setCart(data);
            })
            .catch((err) => {
                if (!cancelled) setError(getErrorMessage(err));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const value = useMemo<CartContextValue>(
        () => ({
            cart,
            loading,
            error,
            totalItems: cart?.totalItems ?? 0,
            totalPrice: cart?.totalPrice ?? 0,
            addItem: (productId, quantity = 1) => run(() => cartApi.addCartItem(productId, quantity)),
            updateItem: (productId, quantity) =>
                run(() => cartApi.updateCartItem(productId, quantity)),
            removeItem: (productId) => run(() => cartApi.removeCartItem(productId)),
            clear: () => run(cartApi.clearCart),
            refresh: async () => {
                await run(cartApi.fetchCart);
            },
            clearError: () => setError(''),
        }),
        [cart, loading, error, run]
    );

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}