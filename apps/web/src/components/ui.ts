import {createElement, type ComponentPropsWithoutRef, type ReactElement} from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'stop';

type ButtonProps = Omit<ComponentPropsWithoutRef<'button'>, 'className'> & {
    className?: string;
    variant?: ButtonVariant;
};

type TextInputProps = Omit<ComponentPropsWithoutRef<'input'>, 'className'> & {
    className?: string;
};

const buttonVariantClasses: Record<ButtonVariant, string> = {
    primary: 'button-primary',
    secondary: 'button-secondary',
    stop: 'button-stop',
};

function joinClasses(baseClass: string, className?: string): string {
    return [baseClass, className].filter(Boolean).join(' ');
}

export function Button({className, type = 'button', variant = 'secondary', ...props}: ButtonProps): ReactElement {
    return createElement('button', {
        ...props,
        type,
        className: joinClasses(buttonVariantClasses[variant], className),
    });
}

export function TextInput({className, type = 'text', ...props}: TextInputProps): ReactElement {
    return createElement('input', {
        ...props,
        type,
        className: joinClasses('ui-input', className),
    });
}
