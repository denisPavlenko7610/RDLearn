import {useEffect, useState} from 'react';
import {getIdlePause, idleActions, pickIdleAction, type BytePose, type IdleAction} from '../../learning/story/byte-mood';
import {useIdleMotion} from '../../appearance/use-motion';
import './byte-dragon.css';

function useIdleAction(active: boolean, solving: boolean): IdleAction | null {
    const [action, setAction] = useState<IdleAction | null>(null);

    useEffect(() => {
        if (!active) return;
        let previous: IdleAction | null = null;
        let timer = 0;

        function rest() {
            setAction(null);
            timer = window.setTimeout(act, getIdlePause(solving));
        }

        function act() {
            previous = pickIdleAction(previous);
            setAction(previous);
            timer = window.setTimeout(rest, idleActions[previous]);
        }

        timer = window.setTimeout(act, getIdlePause(solving));
        return () => {
            window.clearTimeout(timer);
            setAction(null);
        };
    }, [active, solving]);

    return action;
}

export interface ByteDragonProps {
    pose?: BytePose;
    /** The dragon moves even less while the learner solves an exercise. */
    solving?: boolean;
    className?: string;
}

/**
 * Byte, the mascot. Decorative: everything it shows is also said in text nearby.
 * The parts of every pose are always in the drawing, byte-dragon.css shows the needed ones.
 */
export function ByteDragon({pose = 'rest', solving = false, className = ''}: ByteDragonProps) {
    const idleMotion = useIdleMotion();
    const action = useIdleAction(idleMotion && pose === 'rest', solving);

    return (
        <svg
            className={('byte-dragon ' + className).trim()}
            data-pose={pose}
            data-action={action ?? undefined}
            viewBox="0 0 200 200"
            aria-hidden="true"
            focusable="false"
        >
            <ellipse className="byte-shadow" cx="112" cy="184" rx="66" ry="6" />

            <g className="byte-tail">
                <path
                    className="byte-skin"
                    d="M122 180 C156 189 190 176 190 147 C190 131 177 121 164 126 C176 131 180 143 171 154 C162 166 146 166 132 158 Z"
                />
                <path className="byte-shade" d="M128 180 C158 187 189 174 189 147 C184 166 158 178 126 173 Z" />
                <path className="byte-fin" d="M169 129 L152 133 L155 121 L145 106 L164 110 L177 120 Z" />
            </g>

            <g className="byte-wing byte-wing-back">
                <path
                    className="byte-membrane-dark"
                    d="M104 108 L110 46 C124 27 142 15 166 8 C157 21 154 32 156 45 C144 46 136 55 135 70 C126 74 116 88 104 108 Z"
                />
                <path className="byte-bone" d="M104 108 L110 46 C124 27 142 15 166 8" />
            </g>

            <g className="byte-torso">
                <path
                    className="byte-fin"
                    d="M92 54 L110 59 L100 69 L115 76 L103 86 L119 93 L108 101 L126 107 L118 114 L137 121 L128 128 L98 100 Z"
                />
                <path
                    className="byte-skin"
                    d="M68 70 C74 84 72 94 66 106 C59 120 61 140 69 154 L77 172 L128 178 C147 168 147 144 134 128 C123 114 108 106 104 92 C102 80 100 68 94 56 Z"
                />
                <path
                    className="byte-shade"
                    d="M95 58 C100 70 102 82 104 92 C108 106 123 114 134 128 C147 144 147 168 128 178 L100 176 C120 160 122 142 110 126 C98 112 92 94 95 58 Z"
                />
                <path
                    className="byte-belly"
                    d="M69 73 C74 86 72 96 66 107 C59 121 61 139 70 156 L80 160 C74 141 76 123 82 109 C86 98 86 86 81 75 Z"
                />
                <path
                    className="byte-line-soft"
                    d="M73 83 L84 84 M72 93 L85 95 M68 103 L83 106 M64 114 L79 116 M62 126 L76 128 M64 138 L76 140 M67 149 L77 150"
                />
                <path
                    className="byte-line-soft"
                    d="M90 88 l4 4 l4 -4 M89 102 l4 4 l4 -4 M99 112 l4 4 l4 -4 M92 118 l4 4 l4 -4"
                />
            </g>

            <g className="byte-leg">
                <path
                    className="byte-skin"
                    d="M103 150 C107 129 138 127 147 148 C153 165 144 179 130 181 L92 183 C86 181 87 175 93 174 L108 171 C102 166 101 158 103 150 Z"
                />
                <path
                    className="byte-shade"
                    d="M147 148 C153 165 144 179 130 181 L98 182 C126 176 140 168 136 138 C141 140 145 143 147 148 Z"
                />
                <path className="byte-line-soft" d="M114 142 l4 4 l4 -4 M124 146 l4 4 l4 -4 M116 153 l4 4 l4 -4" />
                <path className="byte-claw" d="M92 175 L83 183 L93 183 Z M99 175 L92 183 L102 183 Z" />
            </g>

            <g className="byte-arm byte-arm-rest">
                <path
                    className="byte-skin"
                    d="M74 122 C86 120 92 132 88 146 L82 169 L85 181 L67 182 L69 171 L72 150 C67 140 66 128 74 122 Z"
                />
                <path
                    className="byte-shade"
                    d="M84 125 C91 130 91 138 88 146 L82 169 L85 181 L78 181 L77 169 L82 146 C84 138 85 131 84 125 Z"
                />
                <path className="byte-claw" d="M69 174 L60 182 L70 182 Z M76 175 L69 183 L79 183 Z" />
            </g>

            <g className="byte-wing byte-wing-front">
                <path
                    className="byte-membrane"
                    d="M110 116 L126 54 C146 37 168 29 196 26 C185 37 180 46 181 59 C168 59 161 66 160 80 C148 80 141 90 140 106 C129 104 119 108 110 116 Z"
                />
                <path
                    className="byte-line-soft"
                    d="M127 55 C146 50 164 51 181 59 M127 55 C142 58 152 66 160 80 M126 57 C134 70 139 86 140 106"
                />
                <path className="byte-bone" d="M110 116 L126 54 C146 37 168 29 196 26" />
                <path className="byte-claw" d="M123 56 L117 42 L130 51 Z" />
            </g>

            <g className="byte-head">
                <path className="byte-horn byte-horn-back" d="M72 38 C84 28 98 22 114 8 C110 25 99 37 86 43 Z" />
                <path className="byte-fin" d="M82 58 L111 60 L98 67 L108 78 L90 75 L88 84 L74 72 Z" />
                <g className="byte-breath">
                    <path
                        className="byte-flame"
                        d="M34 64 C24 58 16 64 6 58 C10 66 0 68 -8 66 C-2 74 6 72 10 78 C16 74 24 76 36 70 Z"
                    />
                    <path className="byte-flame-core" d="M32 66 C24 63 18 67 12 66 C18 71 26 71 33 69 Z" />
                </g>
                <g className="byte-jaw">
                    <path className="byte-mouth" d="M34 63 L78 66 L76 74 L48 74 Z" />
                    <path
                        className="byte-skin"
                        d="M31 65 C42 67 56 69 66 71 L80 70 C80 77 72 81 62 79 C50 78 36 74 31 65 Z"
                    />
                    <path className="byte-claw" d="M41 67 L43 61 L46 68 Z" />
                </g>
                <path className="byte-claw" d="M35 62 L38 70 L41 63 Z M47 64 L50 70 L53 65 Z" />
                <path
                    className="byte-skin"
                    d="M92 45 C86 36 76 33 67 37 L57 43 C47 44 38 45 31 49 C25 52 24 59 28 63 C40 64 54 65 66 69 L82 74 C92 72 98 62 96 53 Z"
                />
                <path
                    className="byte-shade"
                    d="M28 62 C40 64 54 65 66 69 L82 74 C92 72 98 62 96 53 C90 64 80 67 68 63 C54 58 40 61 26 57 Z"
                />
                <path className="byte-line" d="M31 54 L35 52" />
                <path className="byte-line-soft" d="M44 48 L47 53 M51 46 L54 51" />
                <path className="byte-horn" d="M82 42 C96 36 114 34 134 20 C128 40 112 52 94 54 Z" />
                <path className="byte-line-soft" d="M97 38 L103 50 M109 35 L114 45" />
                <g className="byte-eye byte-eye-open">
                    <path className="byte-iris-color" d="M59 50 L78 49 C77 59 65 60 59 50 Z" />
                    <g className="byte-iris">
                        <path className="byte-pupil" d="M69 49 L71.5 53.5 L69 58 L66.5 53.5 Z" />
                    </g>
                </g>
                <path className="byte-eye byte-eye-closed" d="M60 52 C66 57 73 56 78 51" />
                <path className="byte-brow" d="M54 43 L69 39 L84 47 L78 50 L58 48.5 Z" />
            </g>

            <g className="byte-arm byte-arm-raised">
                <path
                    className="byte-skin"
                    d="M82 120 C93 126 91 141 79 144 L58 139 L43 133 C36 131 33 126 36 122 L46 122 L61 126 L73 123 Z"
                />
                <path
                    className="byte-shade"
                    d="M91 132 C89 140 85 143 79 144 L58 139 L43 133 L38 129 C54 133 78 140 91 132 Z"
                />
                <path className="byte-claw" d="M38 122 L27 116 L35 128 Z M46 122 L41 111 L39 122 Z" />
                <g className="byte-spark">
                    <path
                        className="byte-flame"
                        d="M34 110 C22 104 25 94 33 84 C33 91 41 93 42 100 C44 106 40 110 34 110 Z"
                    />
                    <path className="byte-flame-core" d="M34 108 C29 104 31 99 34 96 C37 100 39 105 34 108 Z" />
                </g>
            </g>

            <circle className="byte-puff" cx="22" cy="48" r="6" />
        </svg>
    );
}
