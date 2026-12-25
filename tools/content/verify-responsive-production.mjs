import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const webDist = path.join(root, "apps", "web", "dist");
const apiProject = path.join(root, "src", "RDLearn.Api", "RDLearn.Api.csproj");
const apiAssembly = path.join(
  path.dirname(apiProject),
  "bin",
  "Release",
  "net10.0",
  "RDLearn.Api.dll",
);
const edgePath =
  process.env.RDLEARN_EDGE_PATH ??
  path.join(
    process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)",
    "Microsoft",
    "Edge",
    "Application",
    "msedge.exe",
  );
const routes = [
  "/",
  "/learn",
  "/learn/csharp-basic",
  "/learn/csharp-basic/cs-lesson-001",
  "/practice",
  "/practice/cs-ex-001",
  "/playground",
  "/progress",
  "/bookmarks",
  "/review",
  "/settings",
  "/projects",
  "/about",
  "/privacy",
  "/licenses",
  "/unknown-route",
];
const viewports = [360, 768, 1024, 1440, 1920];
const temporaryRoot = await mkdtemp(
  path.join(os.tmpdir(), "rdlearn-responsive-"),
);
const previewPort = await getFreePort();
const browserPort = await getFreePort();
let previewProcess;
let browserProcess;
let pageConnection;
let previewOutput = "";
let browserOutput = "";

async function getFreePort() {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  return address.port;
}

async function verifyWorkspace(route, width) {
  const hasTask = route !== "/playground";
  await waitForEvaluation(
    `Boolean(document.querySelector('.workspace-grid') && document.querySelector('.practice-panel-controls button'))`,
    (value) => value === true,
    `practice workspace on ${route} at ${width}px`,
  );
  const panels = width <= 600 ? [...(hasTask ? ["Задание"] : []), "Код", "Результат"] : [null];
  for (const panel of panels) {
    const layout = await evaluate(`(async () => {
      const panel = ${JSON.stringify(panel)};
      if (panel) {
        [...document.querySelectorAll('.practice-panel-controls button')]
          .find((button) => button.textContent.trim() === panel).click();
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      const visible = (selector) => {
        const element = document.querySelector(selector);
        return Boolean(element && element.getClientRects().length);
      };
      const grid = document.querySelector('.workspace-grid').getBoundingClientRect();
      const editor = document.querySelector('.editor-panel').getBoundingClientRect();
      return {
        task: visible('.exercise-card'),
        editor: visible('.editor-panel'),
        result: visible('.output-panel'),
        editorShare: editor.width / grid.width,
        clippedButtons: [...document.querySelectorAll('.action-row button')]
          .filter((button) => button.getClientRects().length)
          .filter((button) => button.getBoundingClientRect().right > editor.right + 1)
          .map((button) => button.textContent.trim()),
      };
    })()`);
    const expected = {
      task: hasTask && (panel === null || panel === "Задание"),
      editor: panel === null || panel === "Код",
      result: panel === null || panel === "Результат",
    };
    const wrongPanel = Object.keys(expected).some((key) => layout[key] !== expected[key]);
    const minimumShare = hasTask && width > 900 ? 0.55 : 0.95;
    if (
      wrongPanel ||
      layout.clippedButtons.length > 0 ||
      (layout.editor && layout.editorShare < minimumShare)
    ) {
      throw new Error(
        `Broken practice layout on ${route} at ${width}px, panel ${panel}: ${JSON.stringify(layout)}`,
      );
    }
  }
}

async function waitForHttp(url, child) {
  const started = Date.now();
  while (Date.now() - started < 30_000) {
    if (child.exitCode !== null && child.exitCode !== 0) {
      throw new Error(
        "Production server exited: " + child.exitCode + "\n" + previewOutput,
      );
    }
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Wait for the production server to become available.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Timed out waiting for the production server.\n" + previewOutput);
}

async function waitForPageWebSocket() {
  const started = Date.now();
  while (Date.now() - started < 30_000) {
    try {
      const response = await fetch(
        "http://127.0.0.1:" + browserPort + "/json/list",
      );
      const targets = await response.json();
      const page = targets.find((target) => target.type === "page");
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {
      // Edge is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(
    "Timed out waiting for the Edge DevTools page.\n" + browserOutput,
  );
}

async function connect(url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    const pending = new Map();
    let nextId = 0;
    const timeout = setTimeout(
      () => reject(new Error("Could not connect to Edge DevTools WebSocket")),
      10_000,
    );

    socket.addEventListener(
      "open",
      () => {
        clearTimeout(timeout);
        resolve({
          socket,
          command(method, params = {}) {
            const id = ++nextId;
            return new Promise((commandResolve, commandReject) => {
              const commandTimeout = setTimeout(() => {
                pending.delete(id);
                commandReject(
                  new Error("DevTools command timed out: " + method),
                );
              }, 10_000);
              pending.set(id, {
                resolve: (value) => {
                  clearTimeout(commandTimeout);
                  commandResolve(value);
                },
                reject: (error) => {
                  clearTimeout(commandTimeout);
                  commandReject(error);
                },
              });
              socket.send(JSON.stringify({ id, method, params }));
            });
          },
        });
      },
      { once: true },
    );
    socket.addEventListener(
      "error",
      () => reject(new Error("Could not connect to Edge DevTools WebSocket")),
      {
        once: true,
      },
    );
    socket.addEventListener("message", (event) => {
      let message;
      try {
        message = JSON.parse(String(event.data));
      } catch {
        return;
      }
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    });
  });
}

async function evaluate(expression) {
  const result = await pageConnection.command("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails)
    throw new Error(
      result.exceptionDetails.text ?? "Browser evaluation failed.",
    );
  return result.result?.value;
}

async function waitForEvaluation(expression, predicate, name) {
  const deadline = Date.now() + 30_000;
  let value;
  while (Date.now() < deadline) {
    value = await evaluate(expression);
    if (predicate(value)) return value;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(
    "Timed out waiting for " + name + ": " + JSON.stringify(value),
  );
}

async function stopChild(child) {
  if (!child || child.exitCode !== null) return;
  child.kill();
  await new Promise((resolve) => child.once("exit", resolve));
}

try {
  if (!existsSync(edgePath))
    throw new Error(
      "Microsoft Edge not found at " + edgePath + "; set RDLEARN_EDGE_PATH.",
    );

  if (!existsSync(path.join(webDist, "index.html")))
    throw new Error("Web build not found; run npm run build first.");
  const apiBuild = spawnSync(
    "dotnet",
    ["build", apiProject, "--configuration", "Release", "--nologo"],
    { cwd: root, encoding: "utf8", windowsHide: true },
  );
  if (apiBuild.status !== 0)
    throw new Error("API build failed.\n" + apiBuild.stdout + apiBuild.stderr);
  const appUrl = "http://127.0.0.1:" + previewPort;
  previewProcess = spawn(
    "dotnet",
    [apiAssembly, "--urls", appUrl, "--webroot", webDist],
    {
      cwd: path.dirname(apiProject),
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  previewProcess.stdout
    .setEncoding("utf8")
    .on("data", (chunk) => (previewOutput += chunk));
  previewProcess.stderr
    .setEncoding("utf8")
    .on("data", (chunk) => (previewOutput += chunk));
  await waitForHttp(appUrl + "/api/v1/health", previewProcess);

  browserProcess = spawn(
    edgePath,
    [
      "--headless=new",
      "--disable-gpu",
      "--disable-background-networking",
      "--no-first-run",
      "--remote-allow-origins=*",
      "--remote-debugging-port=" + browserPort,
      "--user-data-dir=" + path.join(temporaryRoot, "edge-profile"),
      "about:blank",
    ],
    { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
  );
  browserProcess.stdout
    .setEncoding("utf8")
    .on("data", (chunk) => (browserOutput += chunk));
  browserProcess.stderr
    .setEncoding("utf8")
    .on("data", (chunk) => (browserOutput += chunk));
  pageConnection = await connect(await waitForPageWebSocket());
  await pageConnection.command("Page.enable");
  await pageConnection.command("Runtime.enable");

  const results = [];
  for (const width of viewports) {
    await pageConnection.command("Emulation.setDeviceMetricsOverride", {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: width <= 480,
    });
    for (const route of routes) {
      await pageConnection.command("Page.navigate", { url: appUrl + route });
      await waitForEvaluation(
        `(() => ({
                    ready: document.readyState === 'complete' && document.location.pathname === ${JSON.stringify(route)} && Boolean(document.querySelector('#root')?.children.length),
                    hasHeading: Boolean(document.querySelector('#root h1')),
                }))()`,
        (value) => value?.ready && value.hasHeading,
        route + " at " + width + "px",
      );
      if (route === "/learn/csharp-basic") {
        await waitForEvaluation(
          `(() => ({
                        prerequisites: document.querySelector('#course-prerequisites-title')?.textContent?.trim() ?? null,
                        prerequisiteText: document.querySelector('[aria-labelledby="course-prerequisites-title"] p')?.textContent?.trim() ?? null,
                        progress: document.querySelector('progress[aria-label="Прогресс курса"]')?.value ?? null,
                        modules: [...document.querySelectorAll('#root section h2')].map((heading) => heading.textContent?.trim()),
                        lesson: document.querySelector('.course-modules a[href="/learn/csharp-basic/cs-lesson-001"]')?.textContent?.trim() ?? null,
                    }))()`,
          (value) =>
            value?.prerequisites === "Перед началом курса" &&
            value?.prerequisiteText ===
              "Предварительные знания не требуются." &&
            value?.progress === 0 &&
            value?.modules?.includes("Пробуждение") &&
            value?.lesson === "Первый вывод",
          "course requirements, module, and progress at " + width + "px",
        );
      }
      const result = await evaluate(`(() => ({
                route: document.location.pathname,
                viewport: window.innerWidth,
                documentWidth: document.documentElement.scrollWidth,
                bodyWidth: document.body.scrollWidth,
                heading: document.querySelector('#root h1')?.textContent?.trim() ?? null,
            }))()`);
      if (
        result.viewport !== width ||
        result.documentWidth > width ||
        result.bodyWidth > width
      ) {
        throw new Error(
          "Horizontal overflow at " + width + "px: " + JSON.stringify(result),
        );
      }
      if (route === "/playground" || route.startsWith("/practice/")) {
        await verifyWorkspace(route, width);
      }
      results.push(result);
    }
  }
  await pageConnection.command("Emulation.setDeviceMetricsOverride", {
    width: 360,
    height: 900,
    deviceScaleFactor: 1,
    mobile: true,
  });
  const storySettingsUrl = "/settings";
  const publishedLessonUrl = "/learn/csharp-basic/cs-lesson-001";
  const lessonPresentation = `(() => ({
            ready: document.readyState === 'complete' && document.location.pathname === ${JSON.stringify(publishedLessonUrl)},
            theory: document.querySelectorAll('.lesson-article h2').length > 1 && Boolean(document.querySelector('.lesson-example')),
            practice: Boolean(document.querySelector('#lesson-exercises-title')),
            exerciseCount: document.querySelectorAll('.lesson-exercises a').length,
        }))()`;
  await pageConnection.command("Page.navigate", {
    url: appUrl + storySettingsUrl,
  });
  await waitForEvaluation(
    `(() => ({
                ready: document.readyState === 'complete' && document.location.pathname === ${JSON.stringify(storySettingsUrl)},
                enabled: document.querySelector('input[name="story-mode"]')?.checked ?? null,
            }))()`,
    (value) => value?.ready && value.enabled === true,
    "story mode enabled by default",
  );
  await evaluate(`(() => {
            const input = document.querySelector('input[name="story-mode"]');
            if (!input) throw new Error('Story mode setting is missing.');
            input.click();
            return true;
        })()`);
  await waitForEvaluation(
    `localStorage.getItem('rdlearn.story-mode')`,
    (value) => value === "false",
    "story mode disabled preference",
  );
  await pageConnection.command("Page.navigate", {
    url: appUrl + publishedLessonUrl,
  });
  await waitForEvaluation(
    lessonPresentation,
    (value) =>
      value?.ready && value.theory && value.practice && value.exerciseCount > 0,
    "published lesson preserves theory and practice with story mode disabled",
  );
  await pageConnection.command("Page.navigate", {
    url: appUrl + storySettingsUrl,
  });
  await waitForEvaluation(
    `(() => ({
                ready: document.readyState === 'complete' && document.location.pathname === ${JSON.stringify(storySettingsUrl)},
                enabled: document.querySelector('input[name="story-mode"]')?.checked ?? null,
            }))()`,
    (value) => value?.ready && value.enabled === false,
    "disabled story mode setting after navigation",
  );
  await evaluate(`(() => {
            const input = document.querySelector('input[name="story-mode"]');
            if (!input) throw new Error('Story mode setting is missing.');
            input.click();
            return true;
        })()`);
  await waitForEvaluation(
    `localStorage.getItem('rdlearn.story-mode')`,
    (value) => value === "true",
    "story mode enabled preference",
  );
  await pageConnection.command("Page.navigate", {
    url: appUrl + publishedLessonUrl,
  });
  await waitForEvaluation(
    lessonPresentation,
    (value) =>
      value?.ready && value.theory && value.practice && value.exerciseCount > 0,
    "published lesson preserves theory and practice with story mode enabled",
  );
  const storyModeResult = await evaluate(lessonPresentation);
  await pageConnection.command("Emulation.setDeviceMetricsOverride", {
    width: 360,
    height: 900,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await pageConnection.command("Page.navigate", { url: appUrl + "/progress" });
  await waitForEvaluation(
    `(() => ({
                ready: document.readyState === 'complete' && document.location.pathname === '/progress',
                statCount: document.querySelectorAll('.progress-stat-card').length,
            }))()`,
    (value) => value?.ready && value.statCount === 6,
    "initial progress summary",
  );
  const initialStats = await evaluate(`(() =>
            [...document.querySelectorAll('.progress-stat-card')].map((card) =>
                card.querySelector('dd')?.textContent?.trim() ?? null,
            ))()`);
  if (
    initialStats[1] !== "0 XP" ||
    initialStats[2] !== "0" ||
    initialStats[3] !== "0" ||
    initialStats[4] !== "0"
  ) {
    throw new Error(
      "Expected a fresh progress database before seeding: " +
        JSON.stringify(initialStats),
    );
  }
  await evaluate(`(async () => {
            const request = indexedDB.open('rdlearn-progress');
            const database = await new Promise((resolve, reject) => {
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
            const stores = ['lessonProgress', 'exerciseAttempts', 'achievementEvents'];
            if (!stores.every((name) => database.objectStoreNames.contains(name))) {
                database.close();
                throw new Error('Progress database is missing a required store.');
            }
            const transaction = database.transaction(stores, 'readwrite');
            const completed = new Promise((resolve, reject) => {
                transaction.oncomplete = resolve;
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error);
            });
            transaction.objectStore('lessonProgress').put({
                lessonId: 'smoke-lesson', contentRevision: 1, lastOpenedAt: 10, completedAt: 20,
            });
            transaction.objectStore('exerciseAttempts').put({
                requestId: 'smoke-attempt', exerciseId: 'smoke-exercise', contentRevision: 1,
                recordedAt: 15, status: 'passed', testResult: {passedTests: 1, totalTests: 1},
            });
            transaction.objectStore('achievementEvents').put({
                type: 'exercise-completed', objectId: 'smoke-exercise', occurredAt: 20, xp: 125,
            });
            transaction.objectStore('achievementEvents').put({
                type: 'achievement-earned', objectId: 'first-launch', occurredAt: 10,
            });
            await completed;
            database.close();
            return true;
        })()`);
  await pageConnection.command("Page.reload");
  await waitForEvaluation(
    `(() => ({
                ready: document.readyState === 'complete' && document.location.pathname === '/progress',
                statCount: document.querySelectorAll('.progress-stat-card').length,
            }))()`,
    (value) => value?.ready && value.statCount === 6,
    "progress summary after reload",
  );
  const progressResult = await evaluate(`(() => ({
            stats: [...document.querySelectorAll('.progress-stat-card')].map((card) =>
                card.querySelector('dd')?.textContent?.trim() ?? null,
            ),
            earnedAchievements: document.querySelectorAll('.progress-achievement-list li.earned').length,
            viewport: window.innerWidth,
            documentWidth: document.documentElement.scrollWidth,
        }))()`);
  const expectedStats = [
    "2",
    "125 XP",
    "1",
    "1",
    "1",
    String(Number(initialStats[5]) + 1),
  ];
  if (
    JSON.stringify(progressResult.stats) !== JSON.stringify(expectedStats) ||
    progressResult.earnedAchievements !== 1 ||
    progressResult.viewport !== 360 ||
    progressResult.documentWidth > 360
  ) {
    throw new Error(
      "Progress data did not survive reload or overflowed: " +
        JSON.stringify(progressResult),
    );
  }
  const lessonUrl = "/learn/csharp-basic/cs-lesson-001";
  await pageConnection.command("Page.navigate", { url: appUrl + lessonUrl });
  await waitForEvaluation(
    `(() => ({
                ready: document.readyState === 'complete' && document.location.pathname === ${JSON.stringify(lessonUrl)},
                bookmarkButton: Boolean(document.querySelector('.bookmark-toggle')),
            }))()`,
    (value) => value?.ready && value.bookmarkButton,
    "lesson bookmark control",
  );
  const bookmarkBeforeToggle = await evaluate(
    `document.querySelector('.bookmark-toggle')?.getAttribute('aria-pressed')`,
  );
  if (bookmarkBeforeToggle !== "false") {
    throw new Error(
      "Expected the lesson to start without a bookmark: " +
        JSON.stringify(bookmarkBeforeToggle),
    );
  }
  await evaluate(
    `(() => { document.querySelector('.bookmark-toggle')?.click(); return true; })()`,
  );
  await waitForEvaluation(
    `document.querySelector('.bookmark-toggle')?.getAttribute('aria-pressed')`,
    (value) => value === "true",
    "lesson bookmark saved",
  );
  await pageConnection.command("Page.reload");
  await waitForEvaluation(
    `(() => ({
                ready: document.readyState === 'complete' && document.location.pathname === ${JSON.stringify(lessonUrl)},
                bookmarked: document.querySelector('.bookmark-toggle')?.getAttribute('aria-pressed') === 'true',
            }))()`,
    (value) => value?.ready && value.bookmarked,
    "lesson bookmark after reload",
  );
  await pageConnection.command("Page.navigate", { url: appUrl + "/bookmarks" });
  await waitForEvaluation(
    `(() => ({
                ready: document.readyState === 'complete' && document.location.pathname === '/bookmarks',
                bookmarkCount: document.querySelectorAll('.bookmarks-list li').length,
                lessonLink: [...document.querySelectorAll('.bookmarks-list a')].some((link) =>
                    link.getAttribute('href') === ${JSON.stringify(lessonUrl)},
                ),
            }))()`,
    (value) => value?.ready && value.bookmarkCount === 1 && value.lessonLink,
    "saved bookmark link",
  );
  const bookmarkLink = await evaluate(
    `(() => ({
            href: document.querySelector('.bookmarks-list a')?.getAttribute('href') ?? null,
            title: document.querySelector('.bookmarks-list h2')?.textContent?.trim() ?? null,
        }))()`,
  );
  await evaluate(
    `(() => {
            const link = [...document.querySelectorAll('.bookmarks-list a')].find((item) =>
                item.getAttribute('href') === ${JSON.stringify(lessonUrl)},
            );
            if (!link) throw new Error('Saved lesson link is missing.');
            link.click();
            return true;
        })()`,
  );
  await waitForEvaluation(
    `(() => ({
                ready: document.readyState === 'complete' && document.location.pathname === ${JSON.stringify(lessonUrl)},
                heading: Boolean(document.querySelector('#root h1')),
            }))()`,
    (value) => value?.ready && value.heading,
    "bookmark navigation target",
  );
  console.log(
    "Responsive production smoke passed: " +
      results.length +
      " route/viewport combinations.",
  );
  console.log(
    "Progress production smoke passed: " +
      progressResult.stats.join(", ") +
      "; earned achievements=" +
      progressResult.earnedAchievements +
      "; reload retained the IndexedDB data.",
  );
  console.log(
    "Bookmarks production smoke passed: " +
      bookmarkLink.title +
      " -> " +
      bookmarkLink.href +
      "; toggle persisted after reload and the link opened the lesson.",
  );
  console.log(
    "Story mode production smoke passed: " +
      "preference persisted; lesson theory, practice, and " +
      storyModeResult.exerciseCount +
      " exercises remained available in both modes.",
  );
  for (const result of results) {
    console.log(
      result.viewport +
        "px " +
        result.route +
        ": document=" +
        result.documentWidth +
        "px, body=" +
        result.bodyWidth +
        "px",
    );
  }
} finally {
  pageConnection?.socket.close();
  await stopChild(browserProcess);
  await stopChild(previewProcess);
  await rm(temporaryRoot, { recursive: true, force: true });
}
