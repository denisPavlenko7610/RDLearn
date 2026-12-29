import {
    demandRoot,
    existing,
    fail,
    joinLines,
    lines,
    need,
    numberOption,
    option,
    type Call,
    type Command,
} from './command.ts';
import {isInside, mayReach, mayUse, readRight, spawn, type ShellState} from './computer.ts';
import {listEnvironment} from './file-commands.ts';

type Service = ShellState['services'][number];

function findService(call: Call, name: string | undefined): Service {
    if (name === undefined) fail(call, 'usage', 'missing service name');
    const service = call.state.services.find(item => item.name === name.replace(/\.service$/, ''));
    if (!service) fail(call, 'service', `Unit ${name} could not be found`);
    return service;
}

function stopService(state: ShellState, service: Service) {
    if (service.status === 'running') service.log += `Stopped ${service.name}\n`;
    state.processes = state.processes.filter(process => process.pid !== service.pid);
    service.pid = undefined;
    service.status = 'stopped';
}

function startService(call: Call, service: Service) {
    const {state} = call;
    if (service.status === 'running') return;
    const {needs, port, user = 'root'} = service;
    const reason =
        needs !== undefined && !(mayReach(state, needs, user) && state.files.has(needs))
            ? `cannot open ${needs}: No such file or directory`
            : needs !== undefined && !mayUse(state, needs, readRight, user)
              ? `cannot open ${needs}: Permission denied for user ${user}`
              : port !== undefined && state.processes.some(process => process.port === port)
                ? `port ${port} is already in use`
                : undefined;
    if (reason) {
        service.status = 'failed';
        service.log += `Failed to start ${service.name}: ${reason}\n`;
        fail(call, 'service', `${service.name} failed to start. See: journalctl -u ${service.name}`);
    }
    spawn(state, service);
    service.log += `Started ${service.name}\n`;
}

function setEnabled(service: Service, enabled: boolean) {
    service.enabled = enabled ? true : undefined;
}

const showService = ({name, status, enabled, pid}: Service) =>
    joinLines([
        name,
        `  Status:  ${status}`,
        `  Startup: ${enabled ? 'enabled' : 'disabled'}`,
        ...(pid === undefined ? [] : [`  PID:     ${pid}`]),
    ]);

const listServices = ({services}: ShellState) =>
    joinLines([
        'STATUS   STARTUP   NAME',
        ...services.map(
            item => `${item.status.padEnd(9)}${(item.enabled ? 'enabled' : 'disabled').padEnd(10)}${item.name}`,
        ),
    ]);

/** `640`, `u+x`, `go-r`, `+x`. */
function changeMode(call: Call, mode: number, text: string): number {
    if (/^0?[0-7]{3}$/.test(text)) return parseInt(text, 8);
    return text.split(',').reduce((current, part) => {
        const match = /^([ugoa]*)([+=-])([rwx]*)$/.exec(part);
        if (!match) fail(call, 'usage', `invalid mode: '${text}'`);
        const who = !match[1] || match[1].includes('a') ? 'ugo' : match[1];
        const rights = [...match[3]].reduce((sum, letter) => sum | {r: 4, w: 2, x: 1}[letter as 'r' | 'w' | 'x'], 0);
        return [...who].reduce((value, item) => {
            const shift = {u: 6, g: 3, o: 0}[item as 'u' | 'g' | 'o'];
            const cleared = match[2] === '=' ? value & ~(7 << shift) : value;
            return match[2] === '-' ? value & ~(rights << shift) : cleared | (rights << shift);
        }, current);
    }, mode);
}

function targets(call: Call): string[] {
    need(call, 2);
    return call.values.slice(1).flatMap(path => {
        const full = existing(call, path);
        return call.flags.has('-R')
            ? [...call.state.files.keys()].filter(item => item === full || isInside(item, full))
            : [full];
    });
}

function setVariable(state: ShellState, name: string, value: string | undefined, exported: boolean) {
    state.env.set(name, {value: value ?? state.env.get(name)?.value ?? '', exported});
}

const serviceCommand = (name: string, act: (call: Call, service: Service) => void): Command => ({
    names: [name],
    usage: `${name} <service>`,
    flags: ['-name', '-force'],
    run: call => {
        const service = findService(call, call.values[0]);
        demandRoot(call);
        act(call, service);
        return '';
    },
});

export const systemCommands: Command[] = [
    {
        names: ['ps', 'get-process'],
        usage: 'ps',
        run: ({state}) =>
            joinLines([
                '  PID   MEMORY  NAME',
                ...state.processes.map(
                    item => `${String(item.pid).padStart(5)}  ${`${item.memoryMb} MB`.padStart(7)}  ${item.name}`,
                ),
            ]),
    },
    {
        names: ['kill', 'stop-process'],
        usage: 'kill [-9] <pid>',
        flags: ['-9', '-force', '-id'],
        run: call => {
            need(call, 1);
            const {state} = call;
            for (const value of call.values) {
                const process = state.processes.find(item => String(item.pid) === value);
                if (!process) fail(call, 'process', `(${value}) - No such process`);
                if (process.owner && state.user !== 'root' && process.owner !== state.user) {
                    fail(call, 'permission', `(${value}) - Operation not permitted`);
                }
                if (process.stubborn && !call.flags.has('-9') && !call.flags.has('-force')) continue;
                state.processes = state.processes.filter(item => item !== process);
                const service = state.services.find(item => item.pid === process.pid);
                if (service) {
                    service.pid = undefined;
                    service.status = 'failed';
                    service.log += `${service.name}: process ${process.pid} was killed\n`;
                }
            }
            return '';
        },
    },
    {
        names: ['ss', 'netstat', 'get-nettcpconnection'],
        usage: 'ss',
        run: ({state}) =>
            joinLines([
                ' PORT    PID  NAME',
                ...state.processes
                    .filter(item => item.port !== undefined)
                    .map(item => `${String(item.port).padStart(5)}  ${String(item.pid).padStart(5)}  ${item.name}`),
            ]),
    },
    {
        names: ['systemctl'],
        usage: 'systemctl status|start|stop|restart|enable|disable <service>',
        run: call => {
            const [action = 'status', name] = call.values;
            const {state} = call;
            if (action === 'list-units' || (action === 'status' && name === undefined)) return listServices(state);
            const known = ['status', 'start', 'stop', 'restart', 'enable', 'disable'];
            if (!known.includes(action)) fail(call, 'usage', `unknown action ${action}`);
            const service = findService(call, name);
            if (action === 'status') {
                if (service.status !== 'running') state.code = 3;
                return (
                    showService(service) +
                    joinLines(
                        lines(service.log)
                            .slice(-3)
                            .map(line => `  ${line}`),
                    )
                );
            }
            demandRoot(call);
            if (action === 'stop' || action === 'restart') stopService(state, service);
            if (action === 'start' || action === 'restart') startService(call, service);
            if (action === 'enable' || action === 'disable') setEnabled(service, action === 'enable');
            return '';
        },
    },
    {
        names: ['get-service'],
        usage: 'Get-Service [service]',
        flags: ['-name'],
        run: call => (call.values.length ? showService(findService(call, call.values[0])) : listServices(call.state)),
    },
    serviceCommand('start-service', startService),
    serviceCommand('stop-service', (call, service) => stopService(call.state, service)),
    serviceCommand('restart-service', (call, service) => {
        stopService(call.state, service);
        startService(call, service);
    }),
    {
        names: ['set-service'],
        usage: 'Set-Service <service> -StartupType Automatic|Manual|Disabled',
        flags: ['-name'],
        options: ['-startuptype'],
        run: call => {
            const type = option(call, '-startuptype')?.toLowerCase();
            if (type === undefined || !['automatic', 'manual', 'disabled'].includes(type)) {
                fail(call, 'usage', '-StartupType must be Automatic, Manual or Disabled');
            }
            const service = findService(call, call.values[0]);
            demandRoot(call);
            setEnabled(service, type === 'automatic');
            return '';
        },
    },
    {
        names: ['journalctl'],
        usage: 'journalctl -u <service> [-n 10]',
        options: ['-u', '-n'],
        run: call => {
            const all = lines(findService(call, option(call, '-u')).log);
            return joinLines(all.slice(Math.max(all.length - (numberOption(call, '-n') ?? all.length), 0)));
        },
    },
    {names: ['whoami'], usage: 'whoami', run: ({state}) => `${state.user}\n`},
    {
        names: ['chmod'],
        usage: 'chmod [-R] <mode> <path>',
        flags: ['-R'],
        // `chmod -x file` starts with a dash, but it is a mode.
        run: call => {
            for (const path of targets(call)) {
                const access = call.state.access.get(path)!;
                if (call.state.user !== 'root' && access.owner !== call.state.user) {
                    fail(call, 'permission', `changing permissions of '${path}': Operation not permitted`);
                }
                call.state.access.set(path, {...access, mode: changeMode(call, access.mode, call.values[0])});
            }
            return '';
        },
    },
    {
        names: ['chown'],
        usage: 'chown [-R] <user> <path>',
        flags: ['-R'],
        run: call => {
            const paths = targets(call);
            if (call.state.user !== 'root') {
                fail(call, 'permission', `changing ownership of '${call.values[1]}': Operation not permitted`);
            }
            if (!/^[a-z][a-z0-9-]*$/.test(call.values[0])) fail(call, 'usage', `invalid user: '${call.values[0]}'`);
            for (const path of paths) {
                call.state.access.set(path, {...call.state.access.get(path)!, owner: call.values[0]});
            }
            return '';
        },
    },
    {
        names: ['env', 'printenv'],
        usage: 'printenv [name]',
        run: ({state, values}) => {
            if (values.length === 0) return listEnvironment(state);
            const variable = state.env.get(values[0]);
            if (variable?.exported) return `${variable.value}\n`;
            state.code = 1;
            return '';
        },
    },
    {
        names: ['export'],
        usage: 'export NAME=value',
        raw: true,
        run: call => {
            for (const word of call.values) {
                const match = /^([A-Za-z_]\w*)(?:=([\s\S]*))?$/.exec(word);
                if (!match) fail(call, 'usage', `'${word}': not a valid name`);
                setVariable(call.state, match[1], match[2], true);
            }
            return '';
        },
    },
    {
        names: ['unset'],
        usage: 'unset NAME',
        run: ({state, values}) => {
            for (const name of values) state.env.delete(name);
            return '';
        },
    },
    {names: ['true'], usage: 'true', run: () => ''},
    {
        names: ['false'],
        usage: 'false',
        run: ({state}) => {
            state.code = 1;
            return '';
        },
    },
];
