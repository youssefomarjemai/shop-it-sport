
import api from './client';
import type {
    PaginatedProducts,
    Product,
    ProductFilters,
} from '../types';

export type ProductPayload = {
    name: string;
    description: string;
    price: number;
    category: Product['category'];
    stock: number;
    image: string;
};

export const createProductFormData = (
    product: ProductPayload,
    modelFile?: File | null,
    imageFile?: File | null
): FormData => {
    const formData = new FormData();

    formData.append('name', product.name);
    formData.append('description', product.description);
    formData.append('price', String(product.price));
    formData.append('category', product.category);
    formData.append('stock', String(product.stock));
    formData.append('image', product.image);

    if (modelFile) {
        formData.append('model3D', modelFile);
    }

    if (imageFile) {
        formData.append('imageFile', imageFile);
    }

    return formData;
};

export const fetchProducts = async (
    filters: ProductFilters = {}
) => {
    const { data } = await api.get<PaginatedProducts>(
        '/products',
        {
            params: {
                category: filters.category || undefined,
                search: filters.search || undefined,
                page: filters.page,
                limit: filters.limit,
            },
        }
    );

    return data;
};

export const fetchProduct = async (id: string) => {
    const { data } = await api.get<Product>(`/products/${id}`);
    return data;
};

export const createProduct = async (
    product: ProductPayload,
    modelFile?: File | null,
    imageFile?: File | null
) => {
    const formData = createProductFormData(product, modelFile, imageFile);

    const { data } = await api.post<{ product: Product }>(
        '/products',
        formData
    );

    return data.product;
};

export const updateProduct = async (
    id: string,
    product: ProductPayload,
    modelFile?: File | null,
    imageFile?: File | null
) => {
    const formData = createProductFormData(product, modelFile, imageFile);

    const { data } = await api.put<{ product: Product }>(
        `/products/${id}`,
        formData
    );

    return data.product;
};

export const deleteProduct = async (id: string) => {
    const { data } = await api.delete<{ message: string }>(
        `/products/${id}`
    );

    return data;
};
