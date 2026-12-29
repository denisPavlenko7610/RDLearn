import {useCallback, useEffect, useState} from 'react';

const stepTime = 1500;

export const speeds = [0.5, 1, 2] as const;

export interface Stepper {
    index: number;
    total: number;
    playing: boolean;
    speed: number;
    go: (index: number) => void;
    toggle: () => void;
    changeSpeed: () => void;
}

/** Position in a step-by-step picture. Playing stops at the last step and starts over from there. */
export function useStepper(total: number): Stepper {
    const [index, setIndex] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [speed, setSpeed] = useState<number>(1);
    const last = total - 1;

    useEffect(() => {
        if (!playing) return;
        const timer = setTimeout(() => {
            setIndex(index + 1);
            if (index + 1 >= last) setPlaying(false);
        }, stepTime / speed);
        return () => clearTimeout(timer);
    }, [index, last, playing, speed]);

    const go = useCallback(
        (next: number) => {
            setPlaying(false);
            setIndex(Math.min(Math.max(next, 0), last));
        },
        [last],
    );
    const toggle = () => {
        if (!playing && index >= last) setIndex(0);
        setPlaying(!playing && last > 0);
    };
    const changeSpeed = () => setSpeed(speeds[(speeds.indexOf(speed as 1) + 1) % speeds.length]);
    return {index: Math.min(index, last), total, playing, speed, go, toggle, changeSpeed};
}
