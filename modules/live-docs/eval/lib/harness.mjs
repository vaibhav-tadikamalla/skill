export async function run(cases) {
  const out = {};
  for (const [name, test] of Object.entries(cases)) {
    try { await test(); out[name] = ""; } catch (e) { out[name] = `${e.name}: ${e.message}`.slice(0, 300); }
  }
  console.log("\n@@" + JSON.stringify(out));
}
