import {companionLines} from '../../locales/ru-companion-lines.ts';
import type {CompanionEvent, CompanionLine, CompanionMood, CompanionName, CompanionTalk} from './companion-talk.ts';

/** Everything the characters say. It is large, so only the lazily loaded companion may import this file. */
export const crewLines: Record<
    CompanionName,
    {chatter: readonly CompanionLine[]; reactions: Record<CompanionEvent, readonly string[]>}
> = companionLines;

const reactionMoods: Record<CompanionEvent, CompanionMood> = {
    ran: 'happy',
    passed: 'proud',
    failed: 'thinking',
    broken: 'surprised',
    crashed: 'surprised',
    stuck: 'shy',
    struggle: 'worried',
    fixed: 'proud',
    returned: 'happy',
};

export function getCompanionLine(talk: CompanionTalk): CompanionLine {
    const {speaker, positions, reaction, reactionCounts} = talk;
    if (reaction) {
        const lines = crewLines[speaker].reactions[reaction];
        // The stories already heard shift the start, so a new page does not open with the same reaction.
        const index = (positions[speaker] ?? 0) + (reactionCounts[reaction] ?? 1) - 1;
        return {mood: reactionMoods[reaction], text: lines[index % lines.length]};
    }
    const storyLine = talk.storyLines?.[talk.storyLineIndex ?? 0];
    if (storyLine) return {mood: 'neutral', text: storyLine.text};
    const {chatter} = crewLines[speaker];
    return chatter[(positions[speaker] ?? 0) % chatter.length];
}
