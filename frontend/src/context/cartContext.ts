import { createContext } from 'react';
import type { Cart } from '../types';

export interface CartContextValue {
    cart: Cart | null;
    loading: boolean;
    error: string;
    totalItems: number;
    totalPrice: number;
    addItem: (productId: string, quantity?: number) => Promise<boolean>;
    updateItem: (productId: string, quantity: number) => Promise<boolean>;
    removeItem: (productId: string) => Promise<boolean>;
    clear: () => Promise<boolean>;
    refresh: () => Promise<void>;
    clearError: () => void;
}

export const CartContext = createContext<CartContextValue | null>(null);