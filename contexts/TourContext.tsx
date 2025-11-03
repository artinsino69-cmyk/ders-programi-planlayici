import React, { createContext, useState, useCallback, ReactNode } from 'react';

export interface TourStep {
    selector: string;
    title: string;
    content: string;
}

interface TourContextType {
    isActive: boolean;
    stepIndex: number;
    steps: TourStep[];
    setSteps: (steps: TourStep[]) => void;
    startTour: () => void;
    stopTour: () => void;
    nextStep: () => void;
    prevStep: () => void;
}

export const TourContext = createContext<TourContextType | undefined>(undefined);

export const TourProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [isActive, setIsActive] = useState(false);
    const [stepIndex, setStepIndex] = useState(0);
    const [steps, setStepsState] = useState<TourStep[]>([]);

    const setSteps = useCallback((newSteps: TourStep[]) => {
        setStepsState(newSteps);
    }, []);

    const startTour = useCallback(() => {
        setStepIndex(0);
        setIsActive(true);
    }, []);

    const stopTour = useCallback(() => {
        setIsActive(false);
    }, []);

    const nextStep = useCallback(() => {
        setStepIndex(prev => (prev < steps.length - 1 ? prev + 1 : prev));
    }, [steps.length]);

    const prevStep = useCallback(() => {
        setStepIndex(prev => (prev > 0 ? prev - 1 : prev));
    }, []);

    const value = {
        isActive,
        stepIndex,
        steps,
        setSteps,
        startTour,
        stopTour,
        nextStep,
        prevStep
    };

    return (
        <TourContext.Provider value={value}>
            {children}
        </TourContext.Provider>
    );
};
