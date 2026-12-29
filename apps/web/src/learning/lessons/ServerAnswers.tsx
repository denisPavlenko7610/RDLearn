import {splitAnswers} from './activities/server-answers.ts';

/** What the server answered: the request, the status with its meaning in color, and the text. */
export function ServerAnswers({output}: {output: string}) {
    return (
        <pre className="lesson-example-output server-answers">
            {splitAnswers(output).map(({kind, text}, index) => (
                <span className={kind && `server-${kind}`} key={index}>
                    {text}
                </span>
            ))}
        </pre>
    );
}
