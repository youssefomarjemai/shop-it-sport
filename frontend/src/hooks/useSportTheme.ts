import { useEffect } from 'react';
import type { Theme } from '../lib/themes';

// Applique le thème sur <html> : les couleurs et le décor réagissent grâce au CSS
export function useSportTheme(theme: Theme) {
    useEffect(() => {
        document.documentElement.dataset.sport = theme;
        return () => {
            document.documentElement.dataset.sport = 'default';
        };
    }, [theme]);
}