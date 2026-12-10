const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const crypto = require("node:crypto");
const path = require("node:path");

function loadTsModule(name, stubs = {}) {
  const cache = { ...stubs };
  function load(modName) {
    const clean = modName.replace("./", "");
    if (cache[clean]) return cache[clean];
    const mod = { exports: {} };
    const code = ts.transpileModule(
      fs.readFileSync(path.join(__dirname, "../lib", `${clean}.ts`), "utf8"),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2020,
        },
      },
    ).outputText;
    vm.runInNewContext(code, {
      window: {},
      crypto: crypto.webcrypto,
      console,
      Intl,
      Date,
      process: { env: {} },
      module: mod,
      exports: mod.exports,
      require: (reqName) => load(reqName),
    });
    return (cache[clean] = mod.exports);
  }
  return load(name);
}

test("money formats amounts in INR (₹) using en-IN", () => {
  const types = loadTsModule("types");
  assert.equal(types.money(1000), "₹1,000");
  assert.equal(types.money(150000), "₹1,50,000");
});

test("getFundedPercent caps progress bar at 100%", () => {
  const types = loadTsModule("types");
  assert.equal(types.getFundedPercent(500, 1000), 50);
  assert.equal(types.getFundedPercent(2500, 1000), 100);
  assert.equal(types.getFundedPercent(100, 0), 0);
});

test("validateMediaFile enforces allowed types and 5MB/50MB size limits", () => {
  const types = loadTsModule("types");
  assert.equal(
    types.validateMediaFile({
      name: "cover.png",
      type: "image/png",
      size: 2 * 1024 * 1024,
    }).valid,
    true,
  );
  assert.equal(
    types.validateMediaFile({
      name: "huge.jpg",
      type: "image/jpeg",
      size: 6 * 1024 * 1024,
    }).valid,
    false,
  );
  assert.equal(
    types.validateMediaFile({
      name: "pitch.mp4",
      type: "video/mp4",
      size: 25 * 1024 * 1024,
    }).valid,
    true,
  );
  assert.equal(
    types.validateMediaFile({
      name: "huge.webm",
      type: "video/webm",
      size: 51 * 1024 * 1024,
    }).valid,
    false,
  );
  assert.equal(
    types.validateMediaFile({
      name: "script.exe",
      type: "application/octet-stream",
      size: 100,
    }).valid,
    false,
  );
});

test("getCampaignValidationError validates campaign steps and INR goals", () => {
  const types = loadTsModule("types");
  const apiMod = loadTsModule("api", {
    types,
    supabase: { getSupabaseClient: () => ({}) },
    "@supabase/supabase-js": {},
  });

  const valid = {
    title: "Solar lantern for rural studios",
    description: "Portable solar light designed for creators.",
    category: "Technology",
    location: "Bengaluru, India",
    tone: "teal",
    story: "We spent six months building prototypes with local craftspeople.",
    goal: "50000",
    end_date: `${new Date().getFullYear() + 1}-12-01`,
    rewardTitle: "Early bird lamp",
    rewardAmount: "1500",
    rewardDescription: "One solar lantern delivered in batch one.",
  };

  assert.equal(apiMod.getCampaignValidationError(valid, 4, false), null);
  assert.ok(apiMod.getCampaignValidationError({ ...valid, goal: "0" }, 2, false));
  assert.ok(
    apiMod.getCampaignValidationError({ ...valid, story: "Too short" }, 1, false),
  );
  assert.ok(
    apiMod.getCampaignValidationError(
      { ...valid, end_date: "2020-01-01" },
      2,
      false,
    ),
  );
});
