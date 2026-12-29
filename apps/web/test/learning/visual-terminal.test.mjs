import assert from 'node:assert/strict';
import {test} from 'node:test';
import {findTerminalMistake, listHosts, parseTerminal} from '../../src/learning/visual/terminal.ts';

const page = (path, status = 200) => ({path, status, body: path});
const hosts = [
    {name: 'cafe.example', address: '203.0.113.1', services: [{port: 80, pages: [page('/menu')]}]},
    {name: 'bank.example', address: '203.0.113.2', services: [{port: 443, certificate: 'valid', pages: [page('/')]}]},
];
const setup = hosts.map(host => `setup ${JSON.stringify({hosts: [host]})}\n`).join('');

test('shows which computer of the network was asked and what it answered', () => {
    const commands = ['curl http://cafe.example/menu?day=1', 'ping bank.example'];
    const picture = parseTerminal('net', `${setup}---\n${commands.map(line => `$ ${line}\n> note\n`).join('')}`);
    const [cafe, bank] = listHosts(picture.stateAfter(1), picture.stateAfter(0), commands[0]);
    assert.deepEqual(cafe.requests, [{method: 'GET', path: '/menu?day=1', status: 404}]);
    assert.equal(cafe.isAsked, true);
    assert.deepEqual(bank, {
        name: 'bank.example',
        address: '203.0.113.2',
        ports: [{port: 443, secure: true}],
        isAsked: false,
        requests: [],
    });
    const later = listHosts(picture.stateAfter(2), picture.stateAfter(1), commands[1]);
    assert.deepEqual(
        later.map(({isAsked, requests}) => [isAsked, requests.length]),
        [
            [false, 0],
            [true, 0],
        ],
    );
});

test('describes processes and services of a lesson', () => {
    const source = `setup {"processes":[{"pid":7,"name":"soup","memoryMb":40}]}\n---\n$ kill 7\n> note`;
    const picture = parseTerminal('system', source);
    assert.equal(picture.stateAfter(0).processes.length, 1);
    assert.equal(picture.stateAfter(1).processes.length, 0);
    assert.match(findTerminalMistake('planets', source), /one of git, files, net, system/);
    assert.match(findTerminalMistake('net', 'setup {oops\n---\n$ ls\n> note'), /no commands/);
});
