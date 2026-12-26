import {createContext, useContext} from 'react';
import type {CompanionAction} from '../../learning/story/companion-talk';

export const CompanionContext = createContext<(action: CompanionAction) => void>(() => {});

/** Tells the character in the sidebar what has just happened on the page. */
export function useCompanion() {
    return useContext(CompanionContext);
}
