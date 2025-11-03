import { useContext } from 'react';
import { TourContext, TourStep } from '../contexts/TourContext';

export const useTour = () => {
    const context = useContext(TourContext);
    if (!context) {
        throw new Error('useTour must be used within a TourProvider');
    }
    return context;
};

export type { TourStep };
