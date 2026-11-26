import api from './client';
import type { PaginatedProducts, Product, ProductFilters } from '../types';

export const fetchProducts = async (filters: ProductFilters = {}) => {
    const { data } = await api.get<PaginatedProducts>('/products', {
        params: {
            category: filters.category || undefined,
            search: filters.search || undefined,
            page: filters.page,
            limit: filters.limit,
        },
    });
    return data;
};

export const fetchProduct = async (id: string) => {
    const { data } = await api.get<Product>(`/products/${id}`);
    return data;
};