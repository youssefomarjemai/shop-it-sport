
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';

import {
    fetchProfile,
    loginUser,
    registerUser,
    type AuthUser,
} from '../api/auth';

import { AuthContext } from './authContext';

export default function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null);

    const [loading, setLoading] = useState(
        () => Boolean(sessionStorage.getItem('shopit_token'))
    );

    const logout = useCallback(() => {
        sessionStorage.removeItem('shopit_token');
        setUser(null);
    }, []);

    useEffect(() => {
        const token = sessionStorage.getItem('shopit_token');

        if (!token) return;

        let cancelled = false;

        fetchProfile()
            .then((profile) => {
                if (!cancelled) {
                    setUser(profile);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    sessionStorage.removeItem('shopit_token');
                    setUser(null);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const login = useCallback(async (email: string, password: string) => {
        const result = await loginUser({ email, password });

        sessionStorage.setItem('shopit_token', result.token);
        setUser(result.user);
    }, []);

    const register = useCallback(async (
        name: string,
        email: string,
        password: string
    ) => {
        const result = await registerUser({ name, email, password });

        sessionStorage.setItem('shopit_token', result.token);
        setUser(result.user);
    }, []);

    const value = useMemo(
        () => ({ user, loading, login, register, logout }),
        [user, loading, login, register, logout]
    );

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}
