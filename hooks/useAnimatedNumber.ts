import { useState, useEffect, useRef } from 'react';

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

export const useAnimatedNumber = (endValue: number, duration = 500): number => {
  const [currentValue, setCurrentValue] = useState(endValue);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    // This variable stores the value at the beginning of the animation.
    const startValue = currentValue;

    // If we're already at the target, don't start a new animation.
    if (startValue === endValue) {
      return;
    }

    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsedTime = now - startTime;
      const progress = Math.min(elapsedTime / duration, 1);
      const easedProgress = easeOutCubic(progress);

      const nextValue = Math.round(startValue + (endValue - startValue) * easedProgress);
      
      setCurrentValue(nextValue);

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      }
    };

    // Clean up any existing animation frame before starting a new one.
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    animationFrameRef.current = requestAnimationFrame(animate);

    // Cleanup function to cancel the animation if the component unmounts
    // or if the effect re-runs.
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [endValue, duration, currentValue]); // Rerun effect when the target value, duration, or current value changes

  return currentValue;
};
