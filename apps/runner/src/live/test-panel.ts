export interface TestResult {
    name: string;
    status: 'passed' | 'failed' | 'skipped';
    message?: string;
}

const style = `
#test-stage { position: absolute; left: 0; top: 0; width: 100%; opacity: 0; pointer-events: none; z-index: -1; }
#tests, #tests * { all: revert; }
#tests { margin: 1.5rem 0 0; font: 1rem/1.4 system-ui, sans-serif; color: #1c2030; background: #fff; padding: .75rem 1rem; border: 1px solid; border-radius: .5rem; }
#tests h2 { margin: 0 0 .5rem; font-size: 1rem; }
#tests ul { margin: 0; padding: 0; list-style: none; }
#tests li { margin: .25rem 0; }
#tests li[data-status='passed']::before { content: '✓ '; color: #16803c; font-weight: 700; }
#tests li[data-status='failed']::before { content: '✗ '; color: #c02637; font-weight: 700; }
#tests li[data-status='skipped']::before { content: '– '; }
#tests small { display: block; margin-left: 1.25rem; overflow-wrap: anywhere; font-family: monospace; white-space: pre-wrap; }
#tests p { margin: .5rem 0 0; font-weight: 700; }
`;

/** The list of tests with their results. Goals of the exercises look for `#tests li[data-status]`. */
export function createTestPanel(place: Element) {
    const panel = document.createElement('section');
    panel.id = 'tests';
    panel.innerHTML = '<h2>Тесты</h2><ul></ul><p></p>';
    const sheet = document.createElement('style');
    sheet.textContent = style;
    document.head.append(sheet);
    place.append(panel);
    const results: TestResult[] = [];

    return {
        element: panel,
        /** Returns the line of the test, so that something else can be put into it. */
        add(result: TestResult): HTMLLIElement {
            results.push(result);
            const item = document.createElement('li');
            item.dataset.status = result.status;
            const name = document.createElement('span');
            name.textContent = result.name;
            item.append(name);
            if (result.message) {
                const reason = document.createElement('small');
                reason.textContent = result.message;
                item.append(reason);
            }
            panel.querySelector('ul')!.append(item);
            return item;
        },
        finish() {
            const count = (status: TestResult['status']) => results.filter(item => item.status === status).length;
            panel.querySelector('p')!.textContent = `Прошло ${count('passed')} из ${results.length - count('skipped')}`;
        },
    };
}
