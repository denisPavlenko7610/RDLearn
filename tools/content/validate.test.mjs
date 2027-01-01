import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { courseDirectories } from "./courses.ts";

const repositoryRoot = fileURLToPath(new URL("../..", import.meta.url));
const validatorPath = path.join(
  repositoryRoot,
  "tools",
  "content",
  "validate.mjs",
);

async function withCourseFixture(run) {
  const fixtureRoot = await mkdtemp(
    path.join(repositoryRoot, ".content-validate-test-"),
  );
  try {
    const contentRoot = path.join(fixtureRoot, "content");
    await mkdir(contentRoot, { recursive: true });
    await cp(path.join(repositoryRoot, "content", "planned-courses.json"), path.join(contentRoot, "planned-courses.json"));
    await cp(
      path.join(repositoryRoot, "content", "schemas"),
      path.join(contentRoot, "schemas"),
      { recursive: true },
    );
    await Promise.all(
      courseDirectories.map((directory) =>
        cp(
          path.join(repositoryRoot, "content", "courses", directory),
          path.join(contentRoot, "courses", directory),
          { recursive: true },
        ),
      ),
    );
    await cp(
      path.join(repositoryRoot, "content", "tracks"),
      path.join(contentRoot, "tracks"),
      { recursive: true },
    );
    await cp(
      path.join(repositoryRoot, "content", "articles"),
      path.join(contentRoot, "articles"),
      { recursive: true },
    );
    await run(fixtureRoot);
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
}

function runValidator(cwd) {
  return spawnSync(process.execPath, [validatorPath], {
    cwd,
    encoding: "utf8",
  });
}

test("rejects a cyclic direction dependency", async () => {
    await withCourseFixture(async (fixtureRoot) => {
        const trackPath = path.join(fixtureRoot, "content", "tracks", "backend-dotnet.json");
        const track = JSON.parse(await readFile(trackPath, "utf8"));
        track.courses[0].prerequisiteCourseIds = [track.courses[1].courseId];
        await writeFile(trackPath, JSON.stringify(track), "utf8");
        const result = runValidator(fixtureRoot);
        assert.equal(result.status, 1);
        assert.match(result.stderr, /backend-dotnet: cycle/);
    });
});


test("validates the course package successfully", async () => {
  await withCourseFixture((fixtureRoot) => {
    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 0, result.error?.message ?? result.stderr);
    assert.match(result.stdout, /Validated content v1:/);
  });
});

test("rejects empty course prerequisite labels", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const coursePath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "course.json",
    );
    const course = JSON.parse(await readFile(coursePath, "utf8"));
    course.prerequisites = [""];
    await writeFile(coursePath, JSON.stringify(course), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(result.stderr, /Content validation failed/);
  });
});

test("accepts a lesson without a story and rejects an unknown character", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const lessonPath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "cs-lesson-001",
      "lesson.json",
    );
    const { story, ...lesson } = JSON.parse(await readFile(lessonPath, "utf8"));

    await writeFile(lessonPath, JSON.stringify(lesson), "utf8");
    const withoutStory = runValidator(fixtureRoot);
    assert.equal(withoutStory.status, 0, withoutStory.stderr);

    await writeFile(
      lessonPath,
      JSON.stringify({ ...lesson, story: { ...story, speaker: "nora" } }),
      "utf8",
    );
    const unknown = runValidator(fixtureRoot);
    assert.equal(unknown.status, 1, unknown.stdout);
    assert.match(unknown.stderr, /story\/speaker/);
  });
});

test("accepts legacy lesson story data and rejects an unknown story-line speaker", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const lessonPath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "cs-lesson-001",
      "lesson.json",
    );
    const lesson = JSON.parse(await readFile(lessonPath, "utf8"));
    const { lines, ...legacyStory } = lesson.story;
    lesson.story = legacyStory;
    await writeFile(lessonPath, JSON.stringify(lesson), "utf8");

    const legacy = runValidator(fixtureRoot);
    assert.equal(legacy.status, 0, legacy.error?.message ?? legacy.stderr);

    lesson.story.lines = lines;
    lesson.story.lines[0].speaker = "nora";
    await writeFile(lessonPath, JSON.stringify(lesson), "utf8");
    const unknown = runValidator(fixtureRoot);
    assert.equal(unknown.status, 1, unknown.stdout);
    assert.match(unknown.stderr, /story\/lines\/0\/speaker/);
  });
});

test("returns a failing exit code for malformed content JSON", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const exercisePath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "cs-lesson-001",
      "cs-ex-001.json",
    );
    await writeFile(exercisePath, "{ invalid json", "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(result.stderr, /Content validation failed/);
    assert.match(result.stderr, /invalid JSON/);
  });
});

test("rejects a track manifest without courses", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const trackPath = path.join(
      fixtureRoot,
      "content",
      "tracks",
      "programming-start.json",
    );
    await writeFile(
      trackPath,
      JSON.stringify({
        schemaVersion: 1,
        id: "programming-start",
        locale: "ru",
        title: "C# с нуля",
        courseIds: [],
      }),
      "utf8",
    );

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(result.stderr, /Content validation failed/);
  });
});

test("rejects an article that references an unknown lesson or article", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const articlePath = path.join(
      fixtureRoot,
      "content",
      "articles",
      "csharp-types",
      "article.json",
    );
    const article = JSON.parse(await readFile(articlePath, "utf8"));
    article.relatedIds = ["missing-lesson"];
    await writeFile(articlePath, JSON.stringify(article), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(
      result.stderr,
      /article kb-csharp-types references unknown related content missing-lesson/,
    );
  });
});

test("accepts article prerequisites that reference an existing article", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const articlePath = path.join(
      fixtureRoot,
      "content",
      "articles",
      "csharp-types",
      "article.json",
    );
    const article = JSON.parse(await readFile(articlePath, "utf8"));
    article.prerequisites = ["kb-csharp-operators"];
    await writeFile(articlePath, JSON.stringify(article), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 0, result.error?.message ?? result.stderr);
  });
});

test("rejects an article prerequisite that references an unknown article", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const articlePath = path.join(
      fixtureRoot,
      "content",
      "articles",
      "csharp-types",
      "article.json",
    );
    const article = JSON.parse(await readFile(articlePath, "utf8"));
    article.prerequisites = ["missing-article"];
    await writeFile(articlePath, JSON.stringify(article), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(
      result.stderr,
      /article kb-csharp-types references unknown prerequisite missing-article/,
    );
  });
});

test("rejects cyclic article prerequisites", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const typesPath = path.join(
      fixtureRoot,
      "content",
      "articles",
      "csharp-types",
      "article.json",
    );
    const operatorsPath = path.join(
      fixtureRoot,
      "content",
      "articles",
      "csharp-operators",
      "article.json",
    );
    const types = JSON.parse(await readFile(typesPath, "utf8"));
    const operators = JSON.parse(await readFile(operatorsPath, "utf8"));
    types.prerequisites = ["kb-csharp-operators"];
    operators.prerequisites = ["kb-csharp-types"];
    await writeFile(typesPath, JSON.stringify(types), "utf8");
    await writeFile(operatorsPath, JSON.stringify(operators), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(
      result.stderr,
      /article prerequisite cycle includes kb-csharp-(types|operators)/,
    );
  });
});

test("rejects a track manifest that references an unknown course", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const trackPath = path.join(
      fixtureRoot,
      "content",
      "tracks",
      "programming-start.json",
    );
    await writeFile(
      trackPath,
      JSON.stringify({
        schemaVersion: 1,
        id: "programming-start",
        locale: "ru",
        title: "C# с нуля",
        courseIds: ["missing-course"],
      }),
      "utf8",
    );

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(
      result.stderr,
      /track programming-start references unknown course missing-course/,
    );
  });
});

test("rejects duplicate track IDs", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const duplicatePath = path.join(
      fixtureRoot,
      "content",
      "tracks",
      "duplicate.json",
    );
    await writeFile(
      duplicatePath,
      JSON.stringify({
        schemaVersion: 1,
        id: "programming-start",
        locale: "ru",
        title: "Другой трек",
        courseIds: ["csharp-basic"],
      }),
      "utf8",
    );

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(result.stderr, /duplicate track id: programming-start/);
  });
});

test("rejects duplicate module IDs", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const coursePath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "course.json",
    );
    const course = JSON.parse(await readFile(coursePath, "utf8"));
    course.modules[1].id = course.modules[0].id;
    await writeFile(coursePath, JSON.stringify(course), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(result.stderr, /duplicate module id: awakening/);
  });
});

test("rejects duplicate lesson IDs", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const lessonRoot = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
    );
    const firstPath = path.join(lessonRoot, "cs-lesson-001", "lesson.json");
    const secondPath = path.join(lessonRoot, "cs-lesson-002", "lesson.json");
    const firstLesson = JSON.parse(await readFile(firstPath, "utf8"));
    const secondLesson = JSON.parse(await readFile(secondPath, "utf8"));
    secondLesson.id = firstLesson.id;
    await writeFile(secondPath, JSON.stringify(secondLesson), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(result.stderr, /duplicate lesson id: cs-lesson-001/);
  });
});

test("rejects duplicate lesson slugs within the same locale", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const lessonRoot = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
    );
    const firstPath = path.join(lessonRoot, "cs-lesson-001", "lesson.json");
    const secondPath = path.join(lessonRoot, "cs-lesson-002", "lesson.json");
    const firstLesson = JSON.parse(await readFile(firstPath, "utf8"));
    const secondLesson = JSON.parse(await readFile(secondPath, "utf8"));
    secondLesson.slug = firstLesson.slug;
    await writeFile(secondPath, JSON.stringify(secondLesson), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(
      result.stderr,
      new RegExp(
        `duplicate lesson slug: ${firstLesson.locale}:${firstLesson.slug}`,
      ),
    );
  });
});

test("rejects duplicate exercise IDs", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const exerciseRoot = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "cs-lesson-001",
    );
    const firstPath = path.join(exerciseRoot, "cs-ex-001.json");
    const secondPath = path.join(exerciseRoot, "cs-ex-002.json");
    const firstExercise = JSON.parse(await readFile(firstPath, "utf8"));
    const secondExercise = JSON.parse(await readFile(secondPath, "utf8"));
    secondExercise.id = firstExercise.id;
    await writeFile(secondPath, JSON.stringify(secondExercise), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(result.stderr, /duplicate exercise id: cs-ex-001/);
  });
});

test("rejects a course module that references a missing lesson", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const coursePath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "course.json",
    );
    const course = JSON.parse(await readFile(coursePath, "utf8"));
    course.modules[0].lessonIds.push("missing-lesson");
    await writeFile(coursePath, JSON.stringify(course), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(
      result.stderr,
      /module awakening references missing lesson missing-lesson/,
    );
  });
});

test("rejects malformed module completion scene entries", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const coursePath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "course.json",
    );
    const course = JSON.parse(await readFile(coursePath, "utf8"));
    course.modules[0].completion.scene = [
      { speaker: "unknown", mood: "neutral", text: "Строка" },
    ];
    await writeFile(coursePath, JSON.stringify(course), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
  });
});

test("rejects a lesson that references a missing exercise", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const lessonPath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "cs-lesson-001",
      "lesson.json",
    );
    const lesson = JSON.parse(await readFile(lessonPath, "utf8"));
    lesson.exerciseIds.push("missing-exercise");
    await writeFile(lessonPath, JSON.stringify(lesson), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(
      result.stderr,
      /cs-lesson-001 references missing exercise missing-exercise/,
    );
  });
});

test("rejects a lesson that references a missing prerequisite", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const lessonPath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "cs-lesson-002",
      "lesson.json",
    );
    const lesson = JSON.parse(await readFile(lessonPath, "utf8"));
    lesson.prerequisites = ["missing-prerequisite"];
    await writeFile(lessonPath, JSON.stringify(lesson), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(
      result.stderr,
      /cs-lesson-002 references missing prerequisite missing-prerequisite/,
    );
  });
});

test("rejects cyclic lesson prerequisites", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const lessonPath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "cs-lesson-001",
      "lesson.json",
    );
    const lesson = JSON.parse(await readFile(lessonPath, "utf8"));
    lesson.prerequisites = ["cs-lesson-002"];
    await writeFile(lessonPath, JSON.stringify(lesson), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(result.stderr, /prerequisite cycle includes cs-lesson-001/);
  });
});

test("rejects a lesson that references an unknown course", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const lessonPath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "cs-lesson-001",
      "lesson.json",
    );
    const lesson = JSON.parse(await readFile(lessonPath, "utf8"));
    lesson.courseId = "missing-course";
    await writeFile(lessonPath, JSON.stringify(lesson), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(
      result.stderr,
      /cs-lesson-001 references unknown course missing-course/,
    );
  });
});

test("rejects a lesson assigned to a different module than its course listing", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const lessonPath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "cs-lesson-001",
      "lesson.json",
    );
    const lesson = JSON.parse(await readFile(lessonPath, "utf8"));
    lesson.moduleId = "missing-module";
    await writeFile(lessonPath, JSON.stringify(lesson), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(
      result.stderr,
      /cs-lesson-001 declares module missing-module, expected awakening/,
    );
  });
});

test("rejects an exercise that is not assigned to a lesson", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const lessonPath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "cs-lesson-001",
      "lesson.json",
    );
    const lesson = JSON.parse(await readFile(lessonPath, "utf8"));
    lesson.exerciseIds = lesson.exerciseIds.filter((id) => id !== "cs-ex-001");
    await writeFile(lessonPath, JSON.stringify(lesson), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(
      result.stderr,
      /cs-ex-001 must belong to exactly one lesson \(found 0\)/,
    );
  });
});

test("rejects an ID shared by two content kinds", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const trackPath = path.join(
      fixtureRoot,
      "content",
      "tracks",
      "programming-start.json",
    );
    const track = JSON.parse(await readFile(trackPath, "utf8"));
    track.id = "cs-lesson-001";
    await writeFile(trackPath, JSON.stringify(track), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(
      result.stderr,
      /duplicate id across kinds: cs-lesson-001 \(lesson in .*lesson\.json, track in content\/tracks\/programming-start\.json\)/,
    );
  });
});

test("rejects a code block with a broken place, lesson or ID", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const snippetsPath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "snippets.json",
    );
    const manifest = JSON.parse(await readFile(snippetsPath, "utf8"));
    const [first, second, third] = manifest.snippets;
    first.code = "Console.WriteLine();";
    second.lessonId = "cs-lesson-404";
    third.id = first.id;
    await writeFile(snippetsPath, JSON.stringify(manifest), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(
      result.stderr,
      /cs-block-output needs at least one place to fill/,
    );
    assert.match(
      result.stderr,
      /cs-block-variable references missing lesson cs-lesson-404/,
    );
    assert.match(result.stderr, /duplicate snippet id: cs-block-output/);
  });
});

test("requires a purpose for exercises of lessons that are ready for learners", async () => {
  await withCourseFixture(async (fixtureRoot) => {
    const exercisePath = path.join(
      fixtureRoot,
      "content",
      "courses",
      "csharp",
      "basic",
      "cs-lesson-001",
      "cs-ex-001.json",
    );
    const exercise = JSON.parse(await readFile(exercisePath, "utf8"));
    delete exercise.purpose;
    await writeFile(exercisePath, JSON.stringify(exercise), "utf8");

    const result = runValidator(fixtureRoot);
    assert.equal(result.status, 1, result.error?.message ?? result.stdout);
    assert.match(result.stderr, /cs-ex-001 needs "purpose"/);
  });
});

test("rejects recommended links to missing lessons or to the same lesson", async () => {
  await withCourseFixture(async (root) => {
    const file = path.join(
      root,
      "content",
      "courses",
      "csharp",
      "basic",
      "cs-lesson-001",
      "lesson.json",
    );
    const lesson = JSON.parse(await readFile(file, "utf8"));
    lesson.relatedLessonIds = [lesson.id, "missing-lesson"];
    await writeFile(file, JSON.stringify(lesson));
    const result = runValidator(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /cs-lesson-001 cannot recommend itself/);
    assert.match(
      result.stderr,
      /cs-lesson-001 references unknown related lesson missing-lesson/,
    );
  });
});

test("keeps a program with its character and lists requests last", async () => {
  await withCourseFixture(async (root) => {
    const lessonRoot = path.join(root, "content", "courses", "csharp", "basic", "cs-lesson-004");
    const lessonFile = path.join(lessonRoot, "lesson.json");
    const lesson = JSON.parse(await readFile(lessonFile, "utf8"));
    lesson.exerciseIds.reverse();
    await writeFile(lessonFile, JSON.stringify(lesson));
    const file = path.join(lessonRoot, "cs-ex-047.json");
    const exercise = JSON.parse(await readFile(file, "utf8"));
    exercise.request.speaker = "sam";
    await writeFile(file, JSON.stringify(exercise));

    const result = runValidator(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /program repair-bill belongs to/);
    assert.match(result.stderr, /cs-lesson-004 must list requests after the required exercises/);
  });
});
