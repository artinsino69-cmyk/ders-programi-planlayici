import React, { useLayoutEffect, useState, useRef } from 'react';
import { useTour } from '../../hooks/useTour';
import { Icon } from '../ui/Icon';

const TourTooltip: React.FC = () => {
    const { isActive, steps, stepIndex, stopTour, nextStep, prevStep } = useTour();
    const [position, setPosition] = useState<{ top: number, left: number, width: number, height: number } | null>(null);
    const tooltipRef = useRef<HTMLDivElement>(null);
    
    useLayoutEffect(() => {
        if (!isActive) {
            // Cleanup highlights when tour is not active
             document.querySelectorAll('[data-tour-highlighted]').forEach(el => {
                el.removeAttribute('data-tour-highlighted');
                (el as HTMLElement).style.zIndex = '';
            });
            setPosition(null);
            return;
        }

        const step = steps[stepIndex];
        const element = document.querySelector(step.selector) as HTMLElement;

        document.querySelectorAll('[data-tour-highlighted]').forEach(el => {
            el.removeAttribute('data-tour-highlighted');
            (el as HTMLElement).style.zIndex = '';
        });

        if (element) {
            element.setAttribute('data-tour-highlighted', 'true');
            element.style.zIndex = '1001';
            element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
            
            const rect = element.getBoundingClientRect();
            setPosition({
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height
            });
        }
        
    }, [isActive, stepIndex, steps]);

    if (!isActive || !position) {
        return null;
    }

    const currentStep = steps[stepIndex];
    const isLastStep = stepIndex === steps.length - 1;
    const isFirstStep = stepIndex === 0;

    // Calculate tooltip position to avoid screen overflow
    const tooltipHeight = 200; // Estimated height
    const tooltipWidth = 300; // Estimated width
    const spaceBelow = window.innerHeight - (position.top + position.height);
    const spaceAbove = position.top;

    let tooltipTop = position.top + position.height + 10;
    let tooltipLeft = position.left + position.width / 2;
    
    if (spaceBelow < tooltipHeight && spaceAbove > spaceBelow) {
        // Position on top
        tooltipTop = position.top - 10;
    }
    
    const style: React.CSSProperties = {
        position: 'absolute',
        top: `${tooltipTop}px`,
        left: `${tooltipLeft}px`,
        transform: `translateX(-50%) ${spaceBelow < tooltipHeight && spaceAbove > spaceBelow ? 'translateY(-100%)' : ''}`,
        zIndex: 1002,
    };
    
    // Style for the highlighted element's border
    const highlightStyle: React.CSSProperties = {
        position: 'fixed',
        top: `${position.top - 4}px`,
        left: `${position.left - 4}px`,
        width: `${position.width + 8}px`,
        height: `${position.height + 8}px`,
        boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)',
        border: '2px solid #6366f1',
        borderRadius: '8px',
        zIndex: 1000,
        pointerEvents: 'none',
        transition: 'all 0.3s ease-in-out',
    };

    return (
        <>
           <div style={highlightStyle} />
            <div ref={tooltipRef} style={style} className="w-80 bg-white dark:bg-gray-800 rounded-lg shadow-2xl p-4 border dark:border-gray-700">
                <h3 className="font-bold text-lg mb-2 text-gray-900 dark:text-gray-100">{currentStep.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">{currentStep.content}</p>
                <div className="flex justify-between items-center mt-4">
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{stepIndex + 1} / {steps.length}</span>
                    <div className="flex items-center gap-2">
                         <button onClick={stopTour} className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100">Kapat</button>
                        {!isFirstStep && (
                             <button onClick={prevStep} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
                                <Icon name="arrow-left" className="h-4 w-4" />
                            </button>
                        )}
                       <button onClick={isLastStep ? stopTour : nextStep} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
                           {isLastStep ? 'Bitir' : 'İleri'}
                       </button>
                    </div>
                </div>
            </div>
        </>
    );
};

export default TourTooltip;
