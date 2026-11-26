export const CATEGORIES = [
    'football',
    'running',
    'fitness',
    'natation',
    'raquette',
    'accessoires',
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface Product {
    _id: string;
    name: string;
    description: string;
    price: number;
    category: Category;
    stock: number;
    image: string;
    createdAt: string;
    updatedAt: string;
}

export interface ProductFilters {
    category?: Category | '';
    search?: string;
    page?: number;
    limit?: number;
}

export interface PaginatedProducts {
    data: Product[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface CartItem {
    product: Product;
    quantity: number;
    subtotal: number;
}

export interface Cart {
    sessionId: string;
    items: CartItem[];
    totalItems: number;
    totalPrice: number;
}

export interface PaymentIntentResponse {
    clientSecret: string;
    orderId: string;
    amount: number;
    currency: string;
}

export type OrderStatus = 'pending' | 'paid' | 'failed' | 'cancelled';

export interface OrderItem {
    product: string;
    name: string;
    price: number;
    quantity: number;
}

export interface Order {
    _id: string;
    status: OrderStatus;
    totalAmount: number;
    currency: string;
    items: OrderItem[];
    createdAt: string;
}