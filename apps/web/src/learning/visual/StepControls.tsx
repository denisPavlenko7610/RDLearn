import {messages} from '../../locales/index.ts';
import {Button} from '../../components/ui';
import type {Stepper} from './useStepper.ts';

export function StepControls({stepper}: {stepper: Stepper}) {
    const {index, total, playing, speed, go, toggle, changeSpeed} = stepper;
    const text = messages.lesson.visual;
    return (
        <div className="visual-controls">
            <Button aria-label={text.first} title={text.first} aria-disabled={index === 0} onClick={() => go(0)}>
                <span aria-hidden="true">⏮</span>
            </Button>
            <Button aria-label={text.back} title={text.back} aria-disabled={index === 0} onClick={() => go(index - 1)}>
                <span aria-hidden="true">←</span>
            </Button>
            <Button variant="primary" className="visual-play" onClick={toggle}>
                {playing ? text.pause : text.play}
            </Button>
            <Button
                aria-label={text.next}
                title={text.next}
                aria-disabled={index === total - 1}
                onClick={() => go(index + 1)}
            >
                <span aria-hidden="true">→</span>
            </Button>
            <input
                type="range"
                min={0}
                max={total - 1}
                value={index}
                aria-label={text.position}
                aria-valuetext={text.step(index + 1, total)}
                onChange={event => go(Number(event.currentTarget.value))}
            />
            <span className="visual-count">
                {index + 1} / {total}
            </span>
            <Button
                className="visual-speed"
                aria-label={text.speed(speed)}
                title={text.speed(speed)}
                onClick={changeSpeed}
            >
                {String(speed).replace('.', ',')}×
            </Button>
        </div>
    );
}
