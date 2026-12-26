import type {ReactNode} from 'react';
import {messages} from '../locales/index.ts';
import type {NextStep} from '../learning/journey/next-step';
import './next-step-card.css';

interface NextStepCardProps {
    step: NextStep;
    className?: string;
    /** Other choices shown next to the action. */
    children?: ReactNode;
}

export function NextStepCard({step, className = '', children}: NextStepCardProps) {
    const onThisPage = step.href === window.location.pathname.replace(/\/+$/, '');
    return (
        <section className={('card next-step ' + className).trim()} aria-labelledby="next-step-title">
            <h2 id="next-step-title">{messages.nextStep.title}</h2>
            <p>
                <strong>{step.title}</strong>
                {messages.nextStep.reasons[step.reason]}
                {step.minutes !== undefined && (
                    <span className="next-step-minutes">{messages.nextStep.minutes(step.minutes)}</span>
                )}
            </p>
            {!onThisPage && (
                <a className="button-primary" href={step.href} aria-describedby="next-step-title">
                    {messages.nextStep.actions[step.reason]}
                </a>
            )}
            {children}
        </section>
    );
}
