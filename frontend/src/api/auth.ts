
import api from './client';

export interface AuthUser {
    id: string;
    name: string;
    email: string;
    role: 'user' | 'admin';
}

interface AuthResponse {
    token: string;
    user: AuthUser;
    message: string;
}

export const registerUser = async (data: {
    name: string;
    email: string;
    password: string;
}) => (await api.post<AuthResponse>('/auth/register', data)).data;

export const loginUser = async (data: {
    email: string;
    password: string;
}) => (await api.post<AuthResponse>('/auth/login', data)).data;

export const fetchProfile = async () =>
    (await api.get<{ user: AuthUser }>('/auth/profile')).data.user;
