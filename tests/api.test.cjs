const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const crypto = require("node:crypto").webcrypto;
const path = require("node:path");
function setup() {
  const storage = new Map();
  const localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };
  const cache = {};
  function load(name) {
    if (cache[name]) return cache[name];
    const module = { exports: {} };
    const code = ts.transpileModule(
      fs.readFileSync(path.join(__dirname, "../lib", `${name}.ts`), "utf8"),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2020,
        },
      },
    ).outputText;
    vm.runInNewContext(code, {
      window: {},
      localStorage,
      crypto,
      console,
      Intl,
      Date,
      module,
      exports: module.exports,
      require: (name) => load(name.replace("./", "")),
    });
    return (cache[name] = module.exports);
  }
  return { ...load("api"), storage, localStorage };
}
const draft = () => ({
  title: "Print club",
  description: "A shared neighborhood print studio.",
  category: "Art",
  story: "Help us open a welcoming print studio for our neighborhood.",
  goal: "5000",
  deadline: `${new Date().getFullYear() + 2}-03-01`,
  rewardTitle: "Print pack",
  rewardAmount: "25",
  rewardDescription: "Three original postcards.",
});
test("publishing persists a complete project and clears its draft", () => {
  const { api } = setup();
  api.saveDraft(draft());
  const p = api.publish(api.getDraft());
  assert.equal(api.getProject(p.slug).title, "Print club");
  assert.equal(api.getMyProjects().length, 1);
  assert.equal(api.getDraft(), null);
});
test("invalid funding, dates, stories and rewards cannot be published", () => {
  const { api } = setup();
  for (const patch of [
    { goal: "Infinity" },
    { goal: "99" },
    { goal: "1.5" },
    { rewardAmount: "Infinity" },
    { rewardAmount: "100001" },
    { rewardDescription: " " },
    { story: "Too short" },
    { category: "Unknown" },
    { deadline: "2099-02-30" },
    { deadline: "2000-01-01" },
  ]) {
    assert.throws(() => api.publish({ ...draft(), ...patch }));
  }
  assert.equal(api.getProjects().length, 8);
});
test("malformed nested browser data is discarded without hiding valid records", () => {
  const { api, storage } = setup();
  const valid = api.publish(draft());
  const malformed = { ...valid, id: "bad", slug: "bad", rewards: [null] };
  storage.set(
    "boldside-v1",
    JSON.stringify({
      projects: [malformed, valid],
      contributions: [
        { id: "c", projectId: "p1", name: "Test", amount: -500, date: "bad" },
      ],
      comments: [{ projectId: "p1", name: {}, body: "Hi", date: "bad" }],
      session: { name: "", email: "invalid" },
      draft: { ...draft(), category: "unknown" },
    }),
  );
  assert.equal(api.getProjects().length, 9);
  assert.equal(api.getContributions().length, 0);
  assert.equal(api.getComments("p1").length, 0);
  assert.equal(api.getSession(), null);
  assert.equal(api.getDraft(), null);
});
test("pledges enforce project existence and reward minimums", () => {
  const { api } = setup();
  const before = api.getProject("reloop");
  for (const args of [
    ["missing", 25, "Test", "No reward"],
    ["p1", 1, "Test", "The early bird"],
    ["p1", 25, "Test", "Unavailable"],
    ["p1", -1, "Test", "No reward"],
    ["p1", 1.5, "Test", "No reward"],
  ])
    assert.throws(() => api.contribute(...args));
  api.contribute("p1", 65, "Test", "The early bird");
  assert.equal(api.getProject("reloop").raised, before.raised + 65);
  assert.equal(api.getProject("reloop").backers, before.backers + 1);
});
test("comments require a valid demo session and existing project", () => {
  const { api } = setup();
  assert.throws(() => api.addComment("p1", "Hello"));
  api.signIn("Tester", "test@example.com");
  assert.throws(() => api.addComment("missing", "Hello"));
  api.addComment("p1", "Rooting for this idea!");
  assert.equal(api.getComments("p1").length, 1);
  api.signOut();
  assert.equal(api.getSession(), null);
});
test("incomplete drafts remain saveable and storage errors are explicit", () => {
  const { api, getDraftError, storage, localStorage } = setup();
  const partial = {
    ...draft(),
    story: "",
    goal: "",
    deadline: "",
    rewardTitle: "",
    rewardAmount: "",
    rewardDescription: "",
  };
  api.saveDraft(partial);
  assert.equal(getDraftError(partial, 0), null);
  assert.ok(getDraftError(partial, 1));
  storage.set("boldside-v1", "invalid json");
  assert.equal(api.getProjects().length, 8);
  localStorage.setItem = () => {
    throw new Error("Quota exceeded");
  };
  assert.throws(() => api.saveDraft(partial), /could not save/);
});
