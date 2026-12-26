const media = "https://forms.rememberingpresence.com/replay/balloons-v2/";
const intro = document.getElementById("intro");
const button = document.getElementById("start");
const title = button.querySelector("span");
const detail = document.getElementById("detail");
const tools = document.getElementById("tools");
const elapsed = document.getElementById("elapsed");
let failed = false;
function fail(error) {
  console.error("Replay stopped", error);
  failed = true;
  intro.hidden = false;
  tools.hidden = true;
  title.textContent = "Reload replay";
  detail.textContent =
    "Could not load the replay. Check your connection or try a browser with WebGL 2.";
  button.disabled = false;
}
const clock = (seconds) =>
  Math.floor(seconds / 60) +
  ":" +
  String(Math.floor(seconds) % 60).padStart(2, "0");
function show(viewer, started) {
  if (failed) return;
  const { state, app } = viewer;
  state.cameraMode = "orbit";
  const offset = Number(new URL(location.href).searchParams.get("t"));
  if (offset > 0 && offset < state.animationDuration) viewer.seek(offset);
  state.animationPaused = false;
  const duration = clock(state.animationDuration);
  const update = () => {
    elapsed.textContent = clock(state.animationTime || 0) + " / " + duration;
  };
  update();
  setInterval(update, 250);
  document.getElementById("reset").onclick = () => {
    state.cameraMode = "orbit";
    viewer.resetCamera();
  };
  const panel = document.querySelector(".foundry-panel");
  if (panel) {
    const stats = document.createElement("p");
    const startup = ((performance.now() - started) / 1000).toFixed(1);
    stats.textContent = "Ready in " + startup + " s";
    panel.append(stats);
    app.on("foundry:block", (e) => {
      const last = e.buffered
        ? "Buffered"
        : "Waited " + (e.waitMs / 1000).toFixed(2) + " s";
      stats.textContent = "Startup " + startup + " s · " + last;
    });
  }
  tools.hidden = false;
  intro.hidden = true;
}
button.addEventListener("click", async () => {
  if (failed) {
    location.reload();
    return;
  }
  button.disabled = true;
  title.textContent = "Opening scene";
  detail.textContent = "Loading the player…";
  const started = performance.now();
  try {
    if (!window.isSecureContext || !window.DecompressionStream)
      throw Error("Incompatible browser");
    const [{ createViewer }, settings] = await Promise.all([
      import("./index.js?v=2"),
      fetch(media + "settings.json").then((r) => {
        if (!r.ok) throw Error("Settings unavailable");
        return r.json();
      }),
    ]);
    detail.textContent = "Loading the room and first few seconds…";
    const viewer = await createViewer({
      container: document.getElementById("screen"),
      settings,
      contentUrl: media + "scene.foundry.json",
      renderer: "webgl",
      ui: true,
      noanim: false,
      exposeGlobals: false,
    });
    viewer.events.on("foundry:error", fail);
    viewer.events.on("foundry:loading", ({ text }) => {
      if (!failed) detail.textContent = text;
    });
    if (viewer.state.loaded) show(viewer, started);
    else viewer.events.once("loaded:changed", () => show(viewer, started));
  } catch (err) {
    fail(err);
  }
});
