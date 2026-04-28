import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function NavigationTracker() {
    const location = useLocation();
    const { isAuthenticated } = useAuth();

    useEffect(() => {
        if (isAuthenticated) {
            // Navigation logging — no-op without Base44
            console.debug('[nav]', location.pathname);
        }
    }, [location, isAuthenticated]);

    return null;
}
