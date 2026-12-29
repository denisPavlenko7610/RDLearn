import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isGoalReached} from '../../src/practice/terminal/check.ts';
import {createSession} from '../../src/practice/terminal/shell.ts';
import {parseYaml} from '../../src/practice/terminal/yaml.ts';

const home = '/home/trainee';
const app = `${home}/cafe`;
const dockerfile = `FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
EXPOSE 3000
CMD ["node", "server.js"]
`;
const files = {
    [`${app}/Dockerfile`]: dockerfile,
    [`${app}/.dockerignore`]: 'node_modules\n.env\n**/*.log\n',
    [`${app}/.env`]: 'PASSWORD=mint\n',
    [`${app}/logs/day.log`]: 'noise\n',
    [`${app}/package.json`]: '{"dependencies": {"express": "5"}}',
    [`${app}/package-lock.json`]: '{}',
    [`${app}/server.js`]: 'listen(3000)\n',
};
const program = {
    command: 'node server.js',
    port: 3000,
    log: 'cafe is open, $GREETING',
    pages: [
        {path: '/', status: 200, body: 'soup'},
        {method: 'POST', path: '/orders', status: 201, body: 'taken', saves: '/data/orders.txt'},
        {path: '/orders', status: 200, body: '@/data/orders.txt'},
    ],
};

function open(more = {}, extraFiles = {}) {
    const session = createSession({
        home,
        cwd: app,
        files: {...files, ...extraFiles},
        docker: {programs: [program]},
        ...more,
    });
    return {
        ...session,
        all: (...lines) => lines.map(session.run).at(-1),
        has: docker => isGoalReached({id: 'goal', title: 'goal', docker}, session.state, []),
    };
}

test('publishes a port, keeps the log and refuses a busy port', () => {
    const {all, run, has} = open();
    assert.equal(
        all('docker run -d --name web -p 8080:80 nginx:1.29-alpine', 'curl http://localhost:8080').stdout,
        '<h1>Welcome to nginx!</h1>\n',
    );
    assert.match(run('docker logs web').stdout, /GET \/ 200/);
    assert.match(run('docker run -d --name later -p 8080:80 nginx').stderr, /port is already allocated/);
    assert.match(run('docker ps').stdout, /0\.0\.0\.0:8080->80\/tcp +web/);
    assert.doesNotMatch(run('docker ps').stdout, /later/);
    assert.match(run('docker ps -a').stdout, /Created +later/);
    assert.match(run('docker rm web').stderr, /container is running/);
    assert.equal(run('docker rm -f web later').stdout, 'web\nlater\n');
    assert.equal(run('curl http://localhost:8080').code, 7);
    assert.ok(has({containers: {web: null}, maxContainers: 0}));
});

test('what a container writes goes away with it unless a volume keeps it', () => {
    const {all, run} = open();
    const order = ['curl -X POST -d tea http://localhost:3000/orders', 'docker rm -f cafe'];
    run('docker build -t cafe .');
    all('docker run -d --name cafe -p 3000:3000 cafe', ...order, 'docker run -d --name cafe -p 3000:3000 cafe');
    assert.equal(run('curl http://localhost:3000/orders').stdout, '');
    run('docker rm -f cafe');
    const kept = 'docker run -d --name cafe -p 3000:3000 -v orders:/data cafe';
    all(kept, ...order, kept);
    assert.equal(run('curl http://localhost:3000/orders').stdout, 'tea\n');
    assert.match(run('docker volume rm orders').stderr, /volume is in use/);
});

test('a folder of the computer is visible inside, and a read-only one cannot be changed', () => {
    const {all, run} = open({}, {[`${app}/site/index.html`]: 'tea'});
    all('docker run -d --name web -p 80:80 -v ./site:/usr/share/nginx/html:ro nginx', 'echo coffee > site/index.html');
    assert.equal(run('curl http://localhost').stdout, 'coffee\n');
    assert.match(
        run('docker exec web sh -c "echo x > /usr/share/nginx/html/index.html"').stderr,
        /Read-only file system/,
    );
});

test('builds by layers, hides ignored files and takes unchanged steps from the cache', () => {
    const {all, run, state, has} = open();
    assert.match(run('docker build -t cafe:1 .').stdout, /\[4\/5\] RUN npm ci --omit=dev/);
    assert.ok(
        has({
            images: {
                'cafe:1': {
                    user: 'node',
                    has: ['/app/server.js', '/app/node_modules/express'],
                    lacks: ['/app/.env', '/app/logs/day.log'],
                    hides: 'mint',
                },
            },
        }),
    );
    all('echo "listen(4000)" > server.js', 'docker build -t cafe:2 .');
    assert.deepEqual(state.docker.lastBuild.done, ['COPY . .']);
    assert.ok(has({cached: ['RUN npm ci']}));
    assert.match(run('docker run --rm cafe:2 whoami').stdout, /node/);
    assert.match(all('rm package-lock.json', 'docker build .').stderr, /did not complete successfully: exit code: 1/);
});

test('several stages leave the tools out of the image', () => {
    const source = `FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY *.csproj ./
RUN dotnet restore
COPY . .
RUN dotnet publish -c Release -o /out --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine
WORKDIR /app
COPY --from=build /out .
USER app
ENTRYPOINT ["dotnet", "Cafe.dll"]
`;
    const {run, has} = open(
        {docker: {programs: [{command: 'dotnet Cafe.dll', port: 8080, log: 'Now listening on: http://[::]:8080'}]}},
        {
            [`${app}/Dockerfile`]: source,
            [`${app}/Cafe.csproj`]: '<Project />',
        },
    );
    run('docker build -t cafe .');
    assert.ok(has({images: {cafe: {maxMb: 170, has: ['/app/Cafe.dll'], lacks: ['/src'], user: 'app'}}}));
    run('docker run -d --name cafe cafe');
    assert.match(run('docker logs cafe').stdout, /Now listening/);
});

test('containers find one another by name only in a network of their own', () => {
    const {all, run} = open();
    all('docker build -t cafe .', 'docker run -d --name cafe cafe', 'docker run -d --name guest alpine sleep infinity');
    assert.match(run('docker exec guest wget -qO- http://cafe:3000').stderr, /Could not resolve host: cafe/);
    all('docker network create hall', 'docker network connect hall cafe', 'docker network connect hall guest');
    assert.equal(run('docker exec guest wget -qO- http://cafe:3000').stdout, 'soup\n');
});

test('tells why a container ended', () => {
    const needy = {command: 'node server.js', port: 3000, env: ['TOKEN'], memoryMb: 200};
    const {all, run} = open({docker: {programs: [needy]}});
    all('docker build -t cafe .', 'docker run -d --name one cafe', 'docker run -d --name two -m 100m -e TOKEN=1 cafe');
    assert.match(run('docker ps -a').stdout, /Exited \(137\)[^\n]*two\n[^\n]*Exited \(1\)[^\n]*one/);
    assert.match(run('docker logs one').stdout, /TOKEN is not set/);
    assert.equal(run('docker inspect -f "{{.State.OOMKilled}}" two').stdout, 'true\n');
    assert.match(
        all('docker run -d --name db postgres:18', 'docker logs db').stdout,
        /superuser password is not specified/,
    );
});

const compose = `services:
  web:
    build: .
    ports:
      - "8080:3000"
    environment:
      GREETING: \${GREETING:-hello}
    depends_on:
      db:
        condition: service_healthy
  db:
    image: postgres:18
    environment:
      POSTGRES_PASSWORD: \${PASSWORD:?no password}
    volumes: [data:/var/lib/postgresql]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
volumes:
  data:
`;

test('Compose starts the database first, keeps its volume and remakes what changed', () => {
    const waiting = {...program, connects: 'db:5432'};
    const {all, run, has} = open({docker: {programs: [waiting]}}, {[`${app}/compose.yaml`]: compose});
    assert.match(run('docker compose up -d').stdout, /db-1 Started[\s\S]*web-1 Started/);
    assert.equal(run('curl http://localhost:8080').stdout, 'soup\n');
    assert.match(run('docker compose ps').stdout, /db +Up 5 seconds \(healthy\)/);
    run(`docker compose exec db psql -U postgres -c "CREATE TABLE menu (name text); INSERT INTO menu VALUES ('soup')"`);
    all('docker compose down', 'docker compose up -d');
    assert.match(run('docker compose exec db psql -U postgres -c "SELECT * FROM menu"').stdout, /soup/);
    const again = all('export GREETING=bye', 'docker compose up -d').stdout;
    assert.match(again, /db-1 Running/);
    assert.match(again, /web-1 Recreated/);
    assert.ok(has({containers: {'cafe-web-1': {env: {GREETING: 'bye'}, running: true}}, volumes: {cafe_data: {}}}));
    run('docker compose down -v');
    assert.ok(has({maxContainers: 0, volumes: {cafe_data: null}, networks: {cafe_default: null}}));
});

test('a program that does not wait for the database falls, and a restart policy lifts it', () => {
    const waiting = {...program, connects: 'db:5432'};
    const impatient = compose.replace('condition: service_healthy', 'condition: service_started');
    const {run, has} = open({docker: {programs: [waiting]}}, {[`${app}/compose.yaml`]: impatient});
    run('docker compose up -d');
    assert.match(run('docker compose logs web').stdout, /the database system is starting up/);
    assert.ok(has({containers: {'cafe-web-1': {running: false, exitCode: 1}}}));
    const stubborn = open(
        {docker: {programs: [waiting]}},
        {[`${app}/compose.yaml`]: impatient.replace('    build: .\n', '    build: .\n    restart: unless-stopped\n')},
    );
    stubborn.all('docker compose up -d', 'docker compose ps');
    assert.ok(stubborn.has({containers: {'cafe-web-1': {running: true}}}));
});

test('pushes only after a login, and the password does not go through the command line', () => {
    const {all, run, has} = open();
    all('docker build -t cafe .', 'docker tag cafe ghcr.io/horizon/cafe:1');
    assert.match(run('docker push ghcr.io/horizon/cafe:1').stderr, /unauthorized/);
    assert.equal(run('docker login ghcr.io -u mira -p secret').code, 1);
    all('echo secret | docker login ghcr.io -u mira --password-stdin', 'docker push ghcr.io/horizon/cafe:1');
    assert.ok(has({published: ['ghcr.io/horizon/cafe:1']}));
});

test('a client asks a neighbour by name only in a network of its own', () => {
    const {all, run} = open();
    all('docker network create station', 'docker run -d --name db --network station redis:8-alpine');
    const ask = 'redis:8-alpine redis-cli -h db PING';
    assert.equal(run(`docker run --rm --network station ${ask}`).stdout, 'PONG\n');
    assert.match(run(`docker run --rm ${ask}`).stdout, /Name does not resolve/);
});

test('Redis loses what it keeps in memory when it is killed, and saves it when it is stopped', () => {
    const {all, run} = open();
    const start = 'docker run -d --name db -v guests:/data redis:8-alpine';
    all(start, 'docker exec db redis-cli SET guest mira', 'docker rm -f db', start);
    assert.equal(run('docker exec db redis-cli GET guest').stdout, '(nil)\n');
    all('docker exec db redis-cli SET guest mira', 'docker stop db', 'docker rm db', start);
    assert.equal(run('docker exec db redis-cli GET guest').stdout, '"mira"\n');
});

test('what one step installs and removes weighs nothing, a later step cannot take it back', () => {
    const base = 'FROM python:3.14-slim\n';
    const install = 'apt-get update && apt-get install -y build-essential';
    const purge = 'apt-get purge -y --auto-remove build-essential && rm -rf /var/lib/apt/lists/*';
    const {all, has} = open(
        {},
        {
            [`${app}/Heavy`]: `${base}RUN ${install}\nRUN ${purge}\n`,
            [`${app}/Light`]: `${base}RUN ${install} && ${purge}\n`,
        },
    );
    all('docker build -t heavy -f Heavy .', 'docker build -t light -f Light .');
    assert.ok(has({images: {light: {maxMb: 185}}}));
    assert.ok(!has({images: {heavy: {maxMb: 400}}}));
});

test('reads the YAML of compose files', () => {
    assert.deepEqual(
        parseYaml('a: 1\nb:\n- x: "1"\n  y: [2, true, null]\n- z\nc: {d: e} # note\nt: |\n  one\n   two # kept\n'),
        {
            a: 1,
            b: [{x: '1', y: [2, true, null]}, 'z'],
            c: {d: 'e'},
            t: 'one\n two # kept\n',
        },
    );
    assert.throws(() => parseYaml('a:\n\tb: 1'), /line 2: found character that cannot start any token/);
    assert.throws(() => parseYaml('a: 1\n  b: 2'), /line 2: did not find expected key/);
    assert.throws(() => parseYaml('a: 1\na: 2'), /already defined/);
});
