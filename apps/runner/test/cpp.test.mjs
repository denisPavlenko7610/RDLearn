import assert from 'node:assert/strict';
import {test} from 'node:test';
import {openToolkit} from '../../../packages/cpp-kit/toolkit.ts';
import {packTree, unpackTree} from '../../../packages/cpp-kit/resources.ts';
import {createCpp, readDiagnostics} from '../src/workers/cpp.ts';
import {splitFiles} from '../src/workers/source-files.ts';
import {findMissingInclude} from '../src/workers/missing-include.ts';

const compiler = await openToolkit();
const cpp = createCpp(compiler, 'cpp');
const c = createCpp(compiler, 'c');
const main = (body, includes = 'iostream') =>
    `${includes
        .split(' ')
        .map(name => `#include <${name}>\n`)
        .join('')}int main() {\n${body}\n}\n`;

test('packs the disk of the compiler and unpacks the same files', () => {
    const tree = {usr: {'a.h': new Uint8Array([1, 2]), lib: {empty: new Uint8Array(), b: new Uint8Array([3])}}};
    assert.deepEqual(unpackTree(packTree(tree)), tree);
});

test('runs a program with input, exceptions, files and ready formatting', async () => {
    const body = `
    int cups; std::string drink;
    std::cin >> cups >> drink;
    std::println("{:>3} {} {:.2f}", cups + 1, drink, 2.5);
    try { throw std::runtime_error("сбой"); } catch (const std::exception& error) { std::cout << error.what() << '\\n'; }
    { std::ofstream file("log.txt"); file << "раз\\nдва\\n"; }
    std::ifstream file("log.txt");
    for (std::string line; std::getline(file, line);) std::cout << '[' << line << ']';`;
    const {outcome, stdout} = await cpp(main(body, 'iostream print string stdexcept fstream'), '41 чай');
    assert.equal(outcome, 'completed');
    assert.equal(stdout, ' 42 чай 2.50\nсбой\n[раз][два]\n');
});

test('gives the same result before the ready headers arrive', async () => {
    const early = createCpp({...compiler, readyHeaders: () => undefined}, 'cpp');
    assert.equal((await early(main('std::cout << "привет";'))).stdout, 'привет\n');
});

test('explains undefined behavior instead of a random answer', async () => {
    const cases = {
        'int a[3]{}; int i = 3; std::cout << a[i];': /Строка 4: индекс 3 за границей массива int\[3\]/,
        'int x = 2147483647; ++x; std::cout << x;': /Строка 4: переполнение, результат 2147483647 \+ 1/,
        'int zero = 0; std::cout << 5 / zero;': /Строка 4: деление на ноль/,
        'std::vector<int> v{1}; std::cout << v[1];': /Индекс за границей контейнера/,
        'int* p = nullptr; std::cout << *p;': /nullptr/,
        'throw 5;': /Исключение int никто не поймал/,
        'return 3;': /завершилась с кодом 3/,
    };
    for (const [body, message] of Object.entries(cases)) {
        const {outcome, stderr} = await cpp(main(body, 'iostream vector'));
        assert.equal(outcome, 'runtime-error', body);
        assert.match(stderr, message, body);
    }
    const {stderr} = await cpp('int f(int n) { return n + f(n + 1); }\nint main() { return f(0); }\n');
    assert.match(stderr, /исчерпала стек/);
});

test('finds leaks and wrong deletes, but not memory that a global still holds', async () => {
    const cases = {
        'auto* p = new int{5}; std::cout << *p;': /Утечка памяти: не освобождено блоков: 1, байт: 4/,
        'auto* p = new int; delete p; auto* q = p; delete q;': /Двойное освобождение/,
        'auto* p = new int[2]{}; void* q = p; delete static_cast<int*>(q);': /Нужен delete\[\]/,
        'auto* p = new int[2]{}; int i = 2; p[i] = 1; delete[] p;': /за границей блока памяти/,
    };
    for (const [body, message] of Object.entries(cases)) assert.match((await cpp(main(body))).stderr, message, body);
    const single = `#include <iostream>
struct Log { static Log& get() { static Log* log = new Log; return *log; } int lines = 1; };
int main() { std::cout << Log::get().lines; }`;
    assert.deepEqual((({outcome, stderr}) => ({outcome, stderr}))(await cpp(single)), {
        outcome: 'completed',
        stderr: '',
    });
});

test('points an error of a template to the line of the learner, once', async () => {
    const source = `#include <algorithm>
#include <vector>
struct Robot { int hp; };
int main() {
    std::vector<Robot> crew{{1}, {2}};
    std::sort(crew.begin(), crew.end());
}`;
    const {outcome, diagnostics} = await cpp(source);
    assert.equal(outcome, 'compile-error');
    assert.ok(diagnostics.length <= 3);
    assert.ok(diagnostics.every(({line, severity}) => line === 6 && severity === 'Error'));
});

test('warns, but runs the program', async () => {
    const {outcome, diagnostics} = await cpp(main('int cups = 1; if (cups = 5) std::cout << cups;'));
    assert.equal(outcome, 'completed');
    assert.deepEqual(
        diagnostics.map(({severity}) => severity),
        ['Warning'],
    );
    assert.match(diagnostics[0].message, /стоит = вместо ==/);
});

test('names a function without a body', async () => {
    const {diagnostics} = await cpp('int cups();\nint main() { return cups(); }\n');
    assert.match(diagnostics[0].message, /cups\(\) объявлена, но её тела нигде нет/);
});

test('builds several files and counts lines from the start of the text', async () => {
    const source = `// robot.h
#pragma once
int charge();
// robot.cpp
#include "robot.h"
int charge() { return 7; }
// main.cpp
#include <iostream>
#include "robot.h"
int main() { std::cout << charge(); }`;
    assert.equal((await cpp(source)).stdout, '7\n');
    const {diagnostics} = await cpp(source.replace('<< charge', '<< change'));
    assert.equal(diagnostics[0].line, 10);
    assert.match(diagnostics[0].message, /^main\.cpp: Имя change не объявлено/);
    assert.equal(splitFiles('// robot.h\nint main() {}', 'cpp').length, 1);
});

test('asks for the header that a terminal would ask for', () => {
    const find = source => findMissingInclude(source)?.message;
    assert.match(find('#include <iostream>\nstd::vector<int> v;'), /#include <vector>/);
    assert.equal(findMissingInclude('\n  std::cout << 1;').line, 2);
    assert.match(find('#include <iostream>\nauto x = std::ranges::max_element(v);'), /<algorithm>/);
    assert.equal(find('#include <iostream>\n// std::vector\nauto s = "std::map";'), undefined);
    assert.equal(find('#include <print>\nauto s = std::format("{}", 1);'), undefined);
});

test("a note without the learner's line does not lose the error", () => {
    const files = [{name: 'main.cpp', text: '', offset: 0}];
    const found = readDiagnostics('/usr/include/x.h:5:1: error: bad thing\n', files, 'error');
    assert.deepEqual(
        found.map(({line, message}) => [line, message]),
        [[1, 'bad thing']],
    );
});

test('runs C with its own library', async () => {
    const source = `#include <stdio.h>
int main(void) { int n; scanf("%d", &n); printf("%d %.1f\\n", n, 1.5); return 0; }`;
    assert.equal((await c(source, '8')).stdout, '8 1.5\n');
    assert.equal((await c('int main(void) { std::cout << 1; }')).outcome, 'compile-error');
});

test('gives a thread its turn when another one waits', async () => {
    const body = `
    std::mutex door; std::condition_variable room, food; std::queue<int> table;
    {
        std::jthread cook([&] {
            for (int i = 1; i <= 4; ++i) {
                std::unique_lock lock(door);
                room.wait(lock, [&] { return table.size() < 2; });
                table.push(i); std::cout << '+' << i; food.notify_one();
            }
        });
        std::jthread guest([&] {
            for (int i = 1; i <= 4; ++i) {
                std::unique_lock lock(door);
                food.wait(lock, [&] { return !table.empty(); });
                std::cout << '-' << table.front(); table.pop(); room.notify_one();
            }
        });
    }
    std::cout << '\\n';
    std::barrier line(2, []() noexcept { std::cout << '|'; });
    {
        auto walk = [&](char name) { for (int i = 0; i < 2; ++i) { std::cout << name; line.arrive_and_wait(); } };
        std::jthread first(walk, 'a'), second(walk, 'b');
    }
    std::cout << '\\n';
    {
        std::jthread clock([](std::stop_token stop) {
            for (; !stop.stop_requested(); std::this_thread::sleep_for(10ms)) std::cout << "tick ";
            std::cout << "stop\\n";
        });
        std::this_thread::sleep_for(35ms);
    }
    auto broken = std::async(std::launch::async, []() -> int { throw std::runtime_error("сбой"); });
    try { broken.get(); } catch (const std::exception& error) { std::cout << error.what() << '\\n'; }
    std::atomic<bool> ready = false; int data = 0;
    std::jthread writer([&] { data = 7; ready.store(true, std::memory_order_release); });
    while (!ready.load(std::memory_order_acquire)) {}
    std::cout << data << '\\n';`;
    const headers = 'atomic barrier chrono condition_variable future iostream mutex queue stdexcept stop_token thread';
    const program = main(body, headers).replace('int main', 'using namespace std::chrono_literals;\nint main');
    const {outcome, stdout, stderr} = await cpp(program);
    assert.deepEqual([outcome, stderr], ['completed', '']);
    assert.equal(stdout, '+1+2-1-2+3+4-3-4\nab|ba|\ntick tick tick tick stop\nсбой\n7\n');
});

test('finds the mistakes of threads', async () => {
    const run = async (body, headers) => (await cpp(main(body, `${headers} thread`))).stderr;
    const count = 'for (int i = 0; i < 9; ++i) ++total;';
    assert.match(
        await run(`int total = 0; std::jthread a([&] { ${count} }), b([&] { ${count} });`, 'iostream'),
        /^Гонка данных: поток 1 и поток 2 .*байт: 4/,
    );
    assert.match(
        await run('std::vector<int> v; std::jthread a([&] { v.push_back(1); }); v.push_back(2);', 'vector'),
        /^Гонка данных: главный поток и поток 1|^Гонка данных: поток 1 и главный поток|^Гонка данных: главный/,
    );
    const nap = 'std::this_thread::sleep_for(std::chrono::milliseconds(1));';
    const locks = (first, second, pause) =>
        `([&] { std::lock_guard one(${first}); ${pause} std::lock_guard two(${second}); })`;
    assert.equal(
        await run(`std::mutex x, y; std::jthread a${locks('x', 'y', nap)}, b${locks('y', 'x', nap)};`, 'chrono mutex'),
        'Программа зависла: все потоки ждут, и разбудить их некому.\nГлавный поток ждёт, когда закончит поток 2.\n' +
            'Поток 1 ждёт мьютекс, который держит поток 2.\nПоток 2 ждёт мьютекс, который держит поток 1.\n',
    );
    assert.match(
        await run(`std::mutex x, y; std::jthread a${locks('x', 'y', '')}, b${locks('y', 'x', '')};`, 'mutex'),
        /^Опасный порядок: поток 1 и поток 2/,
    );
    assert.match(await run('std::thread lost([] {});', 'iostream'), /join\(\) для него не вызвали/);
    assert.match(
        await run('std::jthread a([] { throw std::runtime_error("беда"); });', 'stdexcept'),
        /^Исключение std::runtime_error никто не поймал: беда/,
    );
    const {outcome, diagnostics} = await cpp(`#include <thread>\nthread_local int calls = 0;\n${main('++calls;')}`);
    assert.equal(outcome, 'compile-error');
    assert.equal(diagnostics[0].line, 2);
});
