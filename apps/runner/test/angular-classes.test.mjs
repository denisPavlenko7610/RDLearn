import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compileDecorators} from '../src/live/angular-classes.ts';

const compile = source => compileDecorators({name: 'app.ts', source, firstLine: 0});

test('a class decorator becomes a call after the class and keeps the lines', () => {
    const source =
        "@Component({\n    selector: 'app-root',\n})\nexport class App {\n    name = 'Mira';\n}\nconsole.log(1);";
    const result = compile(source);
    assert.match(result, /const decorator1 = Component\(\{\n {4}selector: 'app-root',\n\}\);\nexport class App \{/);
    assert.match(result, /\};decorator1\(App\);\nconsole\.log\(1\);$/);
    assert.equal(result.split('\n').length, source.split('\n').length);
});

test('signal inputs, outputs, models and queries are described for the runtime compiler', () => {
    const result = compile(`@Component({})
class Card {
    title = input.required<string>();
    size = input(1, {alias: 'cardSize'});
    open = model(false);
    closed = output<void>();
    box = viewChild.required<ElementRef>('box');
    own = signal(1);
}`);
    const fields = /static propDecorators = \{(.*)\};\}/.exec(result)[1];
    assert.match(fields, /title: \[\{type: ng\.Input, args: \[\{isSignal: true, alias: "title", required: true/);
    assert.match(fields, /size: \[\{type: ng\.Input, args: \[\{isSignal: true, alias: "cardSize", required: false/);
    assert.match(fields, /open: \[\{type: ng\.Input.*?\{type: ng\.Output, args: \["open" \+ 'Change'\]\}\]/);
    assert.match(fields, /closed: \[\{type: ng\.Output, args: \["closed"\]\}\]/);
    assert.match(fields, /box: \[\{type: ng\.ViewChild, args: \['box', \{isSignal: true\}\]\}\]/);
    assert.doesNotMatch(fields, /own/);
});

test('member decorators move to the description, and broken code names its line', () => {
    const result = compile("@Directive({})\nclass Mark {\n    @HostListener('click', ['$event'])\n    press() {}\n}");
    assert.match(result, /press: \[\{type: HostListener, args: \['click', \['\$event'\]\]\}\]/);
    assert.throws(() => compile('class A {\n    x = ;\n}'), {line: 2});
});
