import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import Ajv from "ajv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const repositoryRoot = fileURLToPath(new URL("../..", import.meta.url));
const schema = JSON.parse(
  await readFile(
    path.join(repositoryRoot, "content", "schemas", "article.schema.json"),
    "utf8",
  ),
);
const validateArticle = new Ajv({ allErrors: true, strict: true }).compile(
  schema,
);
const typesArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-types",
);
const typesArticle = JSON.parse(
  await readFile(path.join(typesArticleDirectory, "article.json"), "utf8"),
);
const operatorsArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-operators",
);
const operatorsArticle = JSON.parse(
  await readFile(path.join(operatorsArticleDirectory, "article.json"), "utf8"),
);
const conditionsArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-conditions",
);
const conditionsArticle = JSON.parse(
  await readFile(path.join(conditionsArticleDirectory, "article.json"), "utf8"),
);
const forLoopArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-for-loop",
);
const forLoopArticle = JSON.parse(
  await readFile(path.join(forLoopArticleDirectory, "article.json"), "utf8"),
);
const whileLoopArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-while-loop",
);
const whileLoopArticle = JSON.parse(
  await readFile(path.join(whileLoopArticleDirectory, "article.json"), "utf8"),
);
const stringsArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-strings",
);
const stringsArticle = JSON.parse(
  await readFile(path.join(stringsArticleDirectory, "article.json"), "utf8"),
);
const arraysArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-arrays",
);
const arraysArticle = JSON.parse(
  await readFile(path.join(arraysArticleDirectory, "article.json"), "utf8"),
);
const methodsArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-methods",
);
const methodsArticle = JSON.parse(
  await readFile(path.join(methodsArticleDirectory, "article.json"), "utf8"),
);
const listArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-list",
);
const listArticle = JSON.parse(
  await readFile(path.join(listArticleDirectory, "article.json"), "utf8"),
);
const dictionaryArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-dictionary",
);
const dictionaryArticle = JSON.parse(
  await readFile(path.join(dictionaryArticleDirectory, "article.json"), "utf8"),
);
const classesArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-classes",
);
const classesArticle = JSON.parse(
  await readFile(path.join(classesArticleDirectory, "article.json"), "utf8"),
);
const interfacesArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-interfaces",
);
const interfacesArticle = JSON.parse(
  await readFile(path.join(interfacesArticleDirectory, "article.json"), "utf8"),
);
const exceptionsArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-exceptions",
);
const exceptionsArticle = JSON.parse(
  await readFile(path.join(exceptionsArticleDirectory, "article.json"), "utf8"),
);
const linqArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-linq",
);
const linqArticle = JSON.parse(
  await readFile(path.join(linqArticleDirectory, "article.json"), "utf8"),
);
const asyncAwaitArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "csharp-async-await",
);
const asyncAwaitArticle = JSON.parse(
  await readFile(path.join(asyncAwaitArticleDirectory, "article.json"), "utf8"),
);
const unityLifecycleArticleDirectory = path.join(
  repositoryRoot,
  "content",
  "articles",
  "unity-lifecycle",
);
const unityLifecycleArticle = JSON.parse(
  await readFile(
    path.join(unityLifecycleArticleDirectory, "article.json"),
    "utf8",
  ),
);

const validArticle = {
  schemaVersion: 1,
  id: "kb-csharp-variables",
  slug: "csharp-variables",
  locale: "ru",
  revision: 1,
  status: "draft",
  title: "Переменные в C#",
  body: "article.md",
  tags: ["csharp", "variables"],
  aliases: ["переменная"],
  relatedIds: ["kb-csharp-types"],
  verifiedVersion: ".NET 10",
  sourceLinks: [
    {
      label: "Microsoft Learn",
      url: "https://learn.microsoft.com/dotnet/csharp/language-reference/",
    },
  ],
};

test("accepts a complete Article v1 manifest with a Markdown body", () => {
  assert.equal(validateArticle(validArticle), true);
});

test("validates Article version, tags, prerequisites, and related IDs", () => {
  const article = {
    ...validArticle,
    prerequisites: ["kb-csharp-types"],
  };

  assert.equal(validateArticle(article), true);

  article.verifiedVersion = "";
  article.tags = ["invalid tag"];
  article.prerequisites = ["invalid/id"];
  article.relatedIds = ["invalid/id"];
  assert.equal(validateArticle(article), false);
  assert.ok(
    validateArticle.errors?.some(
      (error) => error.instancePath === "/verifiedVersion",
    ),
  );
  assert.ok(
    validateArticle.errors?.some((error) => error.instancePath === "/tags/0"),
  );
  assert.ok(
    validateArticle.errors?.some(
      (error) => error.instancePath === "/prerequisites/0",
    ),
  );
  assert.ok(
    validateArticle.errors?.some(
      (error) => error.instancePath === "/relatedIds/0",
    ),
  );
});

test("rejects duplicate Article prerequisites", () => {
  const article = {
    ...validArticle,
    prerequisites: ["kb-csharp-types", "kb-csharp-types"],
  };

  assert.equal(validateArticle(article), false);
  assert.ok(
    validateArticle.errors?.some((error) => error.keyword === "uniqueItems"),
  );
});

test("accepts the C# types article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(typesArticle), true);

  const body = await readFile(
    path.join(typesArticleDirectory, typesArticle.body),
    "utf8",
  );
  assert.match(body, /^# Типы и преобразования в C#/);
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# operators article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(operatorsArticle), true);

  const body = await readFile(
    path.join(operatorsArticleDirectory, operatorsArticle.body),
    "utf8",
  );
  assert.match(body, /^# Арифметические операторы в C#/);
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# conditions article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(conditionsArticle), true);

  const body = await readFile(
    path.join(conditionsArticleDirectory, conditionsArticle.body),
    "utf8",
  );
  assert.match(body, /^# Условия и ветвление в C#/);
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# for-loop article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(forLoopArticle), true);

  const body = await readFile(
    path.join(forLoopArticleDirectory, forLoopArticle.body),
    "utf8",
  );
  assert.match(body, /^# Цикл for в C#/);
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# while-loop article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(whileLoopArticle), true);

  const body = await readFile(
    path.join(whileLoopArticleDirectory, whileLoopArticle.body),
    "utf8",
  );
  assert.match(body, /^# Цикл while в C#/);
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# strings article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(stringsArticle), true);

  const body = await readFile(
    path.join(stringsArticleDirectory, stringsArticle.body),
    "utf8",
  );
  assert.match(body, /^# Строки в C#/);
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# arrays article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(arraysArticle), true);

  const body = await readFile(
    path.join(arraysArticleDirectory, arraysArticle.body),
    "utf8",
  );
  assert.match(body, /^# Массивы в C#/);
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# methods article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(methodsArticle), true);

  const body = await readFile(
    path.join(methodsArticleDirectory, methodsArticle.body),
    "utf8",
  );
  assert.match(body, /^# Методы в C#/);
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# List article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(listArticle), true);

  const body = await readFile(
    path.join(listArticleDirectory, listArticle.body),
    "utf8",
  );
  assert.match(body, /^# Список List<T> в C#/);
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# Dictionary article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(dictionaryArticle), true);

  const body = await readFile(
    path.join(dictionaryArticleDirectory, dictionaryArticle.body),
    "utf8",
  );
  assert.match(body, /^# Словарь Dictionary<TKey, TValue> в C#/);
  assert.ok(body.includes("TryGetValue"));
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# classes article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(classesArticle), true);

  const body = await readFile(
    path.join(classesArticleDirectory, classesArticle.body),
    "utf8",
  );
  assert.match(body, /^# Классы и экземпляры в C#/);
  assert.ok(body.includes("Поле `Charge` хранит состояние конкретного экземпляра"));
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# interfaces article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(interfacesArticle), true);

  const body = await readFile(
    path.join(interfacesArticleDirectory, interfacesArticle.body),
    "utf8",
  );
  assert.match(body, /^# Интерфейсы в C#/);
  assert.ok(body.includes("ISensor"));
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# exceptions article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(exceptionsArticle), true);

  const body = await readFile(
    path.join(exceptionsArticleDirectory, exceptionsArticle.body),
    "utf8",
  );
  assert.match(body, /^# Исключения в C#/);
  assert.ok(body.includes("FormatException"));
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# LINQ article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(linqArticle), true);

  const body = await readFile(
    path.join(linqArticleDirectory, linqArticle.body),
    "utf8",
  );
  assert.match(body, /^# LINQ в C#/);
  assert.ok(body.includes("Where"));
  assert.ok(body.includes("Select"));
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the C# async/await article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(asyncAwaitArticle), true);

  const body = await readFile(
    path.join(asyncAwaitArticleDirectory, asyncAwaitArticle.body),
    "utf8",
  );
  assert.match(body, /^# Асинхронность async\/await в C#/);
  assert.ok(body.includes("Task<T>"));
  assert.ok(body.includes("не запускается в браузерной лаборатории RDLearn"));
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("accepts the Unity lifecycle article manifest and its Markdown body", async () => {
  assert.equal(validateArticle(unityLifecycleArticle), true);

  const body = await readFile(
    path.join(unityLifecycleArticleDirectory, unityLifecycleArticle.body),
    "utf8",
  );
  assert.match(body, /^# Жизненный цикл MonoBehaviour в Unity/);
  assert.ok(body.includes("Unity 6.3 (ветка документации `6000.3`)"));
  assert.ok(body.includes("порядок между объектами не гарантирован"));
  assert.ok(body.includes("Ожидаемый вывод:"));
});

test("requires version and source metadata", () => {
  const article = structuredClone(validArticle);
  delete article.verifiedVersion;
  article.sourceLinks = [];

  assert.equal(validateArticle(article), false);
  assert.ok(
    validateArticle.errors?.some((error) => error.keyword === "required"),
  );
  assert.ok(
    validateArticle.errors?.some((error) => error.keyword === "minItems"),
  );
});

test("rejects unsafe body paths and non-HTTP source links", () => {
  const article = structuredClone(validArticle);
  article.body = "../private.md";
  article.sourceLinks[0].url = "javascript:alert(1)";

  assert.equal(validateArticle(article), false);
  assert.ok(
    validateArticle.errors?.some((error) => error.instancePath === "/body"),
  );
  assert.ok(
    validateArticle.errors?.some(
      (error) => error.instancePath === "/sourceLinks/0/url",
    ),
  );
});

test("rejects duplicate aliases and unknown manifest fields", () => {
  const article = {
    ...validArticle,
    aliases: ["C# variables", "C# variables"],
    publishedAt: "2026-12-20",
  };

  assert.equal(validateArticle(article), false);
  assert.ok(
    validateArticle.errors?.some((error) => error.keyword === "uniqueItems"),
  );
  assert.ok(
    validateArticle.errors?.some(
      (error) => error.keyword === "additionalProperties",
    ),
  );
});
