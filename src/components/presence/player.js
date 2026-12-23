import { sceneRenderer } from "./renderer.js";
import tourStyles from "./tour.css?raw";
const lockup = "/brand/v1/time-machine-horizontal-dark.svg",
  emblem = "/brand/v1/compact.svg";
// A short public tour of the hybrid capture experiment.
const chapters = [
  {
    tab: "Six views",
    title: "One dance, six views",
    label: "Fixed cameras",
    caption:
      "Six cameras stay still as the dancers turn. Each sees a different side of the same moment.",
    detail:
      "Our hybrid capture experiment starts with six fixed GoPro cameras. As one dancer turns away from a lens, another camera may still see the expression on their face.",
    view: [0.39, 0.445, 9.72, 1.06],
  },
  {
    tab: "The walk",
    title: "Around the dancers",
    label: "A moving viewpoint",
    caption:
      "A person walks with a phone to see details the fixed cameras might miss.",
    detail:
      "The phone follows a path through the space. A different angle can reveal a hand behind a shoulder. A view helps only where we can place it reliably in the scene and in time.",
    view: [-0.23, 0.57, 9.75, 0.99],
  },
  {
    tab: "Alignment",
    title: "Finding the same instant",
    label: "Time and geometry",
    caption:
      "We line up the recordings in time and work out where each camera was looking.",
    detail:
      "When two views catch the same gesture, their different angles give us clues about depth. We estimate the camera positions, then check that shared details line up in three dimensions.",
    view: [0.58, 0.66, 10, 0.96],
  },
  {
    tab: "The room",
    title: "The room on its own",
    label: "Static reconstruction",
    caption:
      "We scan the empty room separately, from the grain of the floor to the light by the window.",
    detail:
      "We build a static Gaussian splat of the room. Each splat is a soft patch of color in 3D. Many together describe the surfaces you see as you change viewpoint.",
    view: [0.49, 0.32, 9.05, 1.12],
  },
  {
    tab: "Motion",
    title: "A gesture in motion",
    label: "Dynamic splat training",
    caption:
      "We follow the dancers through time, down to the movement of a hand or a fold of fabric.",
    detail:
      "We separate what moves from what stays still. Training adjusts a second set of splats over time to match the recorded views of people and moving objects, wherever the cameras have enough coverage.",
    view: [0.45, 0.13, 4.1, 0.94],
  },
  {
    tab: "Layers",
    title: "Back in the room",
    label: "Layered playback",
    caption:
      "The dancers and the room share one space. Switch either layer off to see what it contributes.",
    detail:
      "The viewer draws the room and the moving splats from the same viewpoint. We compare the result with the recordings, looking for details like feet meeting the floor and a hand staying in contact.",
    view: [0.51, 0.24, 5.85, 1.01],
  },
  {
    tab: "Presence",
    title: "A place to stand",
    label: "Future vision",
    caption:
      "Move closer to the dancers. What changes when you can choose where to stand?",
    detail:
      "Our goal for virtual and augmented reality is to bring back the feeling of being there with someone. Their posture, the space between you and the timing of a glance all help make a moment feel like theirs.",
    view: [0.15, 0.065, 3.52, 1.17],
  },
];
const icons = {
  play: "M7 4L20 12 7 20Z",
  pause: "M7 5V19M17 5V19",
  next: "M9 5L16 12 9 19",
  prev: "M15 5L8 12 15 19",
  expand: "M14 4H20V10M4 14V20H10M20 4L14 10M4 20L10 14",
  close: "M6 6L18 18M6 18L18 6",
  reset: "M4 10A8 8 0 1 1 5 16M4 4V10H10",
  more: "M5 12H19M12 5V19",
  less: "M5 12H19",
  drag: "M3 12H21M7 8L3 12 7 16M17 8L21 12 17 16",
  replay: "M4 10A8 8 0 1 1 5 16M4 4V10H10",
};
const icon = (n) =>
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="' +
  (n === "play" ? "currentColor" : "none") +
  '" stroke="currentColor" stroke-width="' +
  (n === "pause" ? 3 : 1.75) +
  '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  icons[n] +
  '"/></svg>';
const round = (a, b, x) => Math.max(a, Math.min(b, x));
class PresenceTour extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: "open" }),
      $ = (s) => root.querySelector(s);
    root.innerHTML = `
      <style>${tourStyles}</style>
      <dialog aria-label="How we reconstruct a moment">
        <div class="aleatory-accent-bar"><span></span><span></span><span></span><span></span></div>
        <div class="shell">
          <header>
            <img class="wordmark" src="${lockup}" alt="aleatory Time Machine">
            <img class="emblem" src="${emblem}" alt="aleatory Time Machine">
            <span class="tag">Hybrid capture <i></i> Illustration</span>
            <button type="button" id="open" aria-label="Expand the capture tour" title="Expand tour">${icon("expand")}<span>Expand</span></button>
            <button type="button" id="close" aria-label="Close expanded tour" title="Close (Esc)">${icon("close")}</button>
          </header>
          <div class="layout">
            <div class="visual">
              <div class="stage" role="button" tabindex="0" aria-label="Expand the illustrated scene">
                <canvas aria-hidden="true"></canvas><canvas class="indicators" aria-hidden="true"></canvas>
              </div>
              <div class="legend"></div>
              <div class="hint">${icon("drag")} Drag to orbit</div>
              <div class="tools">
                <button aria-label="Zoom out" id="minus">${icon("less")}</button>
                <button aria-label="Zoom in" id="plus">${icon("more")}</button>
                <button aria-label="Reset viewpoint" id="reset">${icon("reset")}</button>
              </div>
            </div>
            <div class="copy">
              <div class="narrative" aria-live="polite" aria-atomic="true">
                <div class="eyebrow"><span id="counter"></span> <i></i> <span id="category"></span></div>
                <h3></h3>
                <p class="caption"></p>
                <p class="detail"></p>
              </div>
              <div class="layers" hidden>
                <button data-layer="room" aria-pressed="true">Room</button>
                <button data-layer="people" aria-pressed="true">Motion</button>
              </div>
              <div class="actions">
                <button id="play"></button>
                <div class="buttons"><button id="prev" aria-label="Previous step">${icon("prev")}</button><button id="next" aria-label="Next step">${icon("next")}</button></div>
              </div>
            </div>
          </div>
          <nav aria-label="Tour chapters">${chapters.map((item, i) => '<button aria-label="' + (i + 1) + ". " + item.title + '" title="' + item.title + '" data-jump="' + i + '"><span class="track"><span></span></span><span class="name">' + item.tab + "</span></button>").join("")}</nav>
        </div>
      </dialog>`;
    const dialog = $("dialog"),
      stage = $(".stage"),
      play = $("#play"),
      canvas = $("canvas");
    const reduced = matchMedia("(prefers-reduced-motion:reduce)");
    const buttons = Array.from(root.querySelectorAll("nav button"));
    const s = {
      chapter: 0,
      clock: 0.4,
      time: 0.6,
      expanded: false,
      room: 1,
      people: 1,
      mapping: 0,
    };
    let running = false,
      elapsed = 0,
      done = false,
      visible = false,
      autoOrbit = true,
      renderer,
      animation,
      last = 0,
      dirty = true;
    const goal = {};
    function reset() {
      const [yaw, pitch, distance, level] = chapters[s.chapter].view;
      Object.assign(goal, { yaw, pitch, distance, level });
      autoOrbit = true;
      invalidate();
    }
    function setPlay() {
      const type = running ? "pause" : done ? "replay" : "play";
      play.innerHTML =
        icon(type) +
        "<span>" +
        (running
          ? "Pause"
          : done
            ? "Replay"
            : elapsed
              ? "Resume"
              : "Play tour") +
        "</span>";
    }
    function select(i, keep = false) {
      if (!keep) running = false;
      s.chapter = i;
      elapsed = 0;
      s.time = 0.6;
      done = false;
      const ch = chapters[i];
      $("#counter").textContent = "0" + (i + 1) + " / 07";
      $("#category").textContent = ch.label;
      $("h3").textContent = ch.title;
      $(".caption").textContent = ch.caption;
      $(".detail").textContent = ch.detail;
      $(".legend").innerHTML = [
        "<b></b> 6 fixed cameras",
        '<b></b> Fixed  <b class="green"></b> Phone',
        '<b class="yellow"></b> Shared position',
        "<b></b> Room scan",
        '<b class="green"></b> Moving layer',
        '<b></b> Room  <b class="green"></b> Motion',
        "",
      ][i];
      $(".layers").hidden = i !== 5;
      $("#prev").disabled = i === 0;
      $("#next").disabled = i === 6;
      buttons.forEach((btn, j) => {
        btn.setAttribute("aria-current", String(i === j));
        btn.classList.toggle("past", j < i);
        btn.firstChild.firstChild.style.transform =
          "scaleX(" + (j < i ? 1 : 0) + ")";
      });
      goal.room = i === 4 ? 0 : i === 2 ? 0.64 : 1;
      goal.people = i === 3 ? 0 : 1;
      goal.mapping = i === 2 ? 1 : 0;
      for (const b of root.querySelectorAll("[data-layer]"))
        b.setAttribute("aria-pressed", String(!!goal[b.dataset.layer]));
      reset();
      setPlay();
      if (!reduced.matches && $(".narrative").animate)
        $(".narrative").animate(
          [
            { opacity: 0.3, transform: "translateY(4px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 360, easing: "ease-out" },
        );
    }
    function toggle() {
      if (done) select(0);
      running = !running;
      setPlay();
      invalidate();
    }
    play.onclick = toggle;
    buttons.forEach((el, i) => (el.onclick = () => select(i)));
    $("#prev").onclick = () => select(Math.max(0, s.chapter - 1));
    $("#next").onclick = () => select(Math.min(6, s.chapter + 1));
    for (const b of root.querySelectorAll("[data-layer]"))
      b.onclick = () => {
        const key = b.dataset.layer,
          other = key === "room" ? "people" : "room";
        if (!goal[other] && goal[key]) {
          goal[other] = 1;
          $('[data-layer="' + other + '"]').setAttribute(
            "aria-pressed",
            "true",
          );
        }
        goal[key] = 1 - goal[key];
        b.setAttribute("aria-pressed", String(!!goal[key]));
        $(".legend").innerHTML =
          (goal.room ? "<b></b> Room" : "") +
          (goal.people ? '<b class="green"></b> Motion' : "");
        running = false;
        setPlay();
        invalidate();
      };
    const resize = () => {
      if (renderer) {
        renderer.size();
        invalidate();
      }
    };
    function expand() {
      if (dialog.open) return;
      s.expanded = true;
      dialog.showModal();
      stage.setAttribute("role", "group");
      stage.setAttribute(
        "aria-label",
        "Drag to orbit, or use the arrow keys. Use plus and minus to zoom.",
      );
      $("#close").focus({ preventScroll: true });
      resize();
    }
    $("#open").onclick = expand;
    $("#close").onclick = () => dialog.close();
    dialog.addEventListener("close", () => {
      s.expanded = false;
      stage.setAttribute("role", "button");
      stage.setAttribute("aria-label", "Expand the illustrated scene");
      $("#open").focus({ preventScroll: true });
      resize();
    });
    dialog.onclick = (e) => {
      if (e.target === dialog && dialog.open) {
        const b = dialog.getBoundingClientRect();
        if (
          e.clientX < b.left ||
          e.clientX > b.right ||
          e.clientY < b.top ||
          e.clientY > b.bottom
        )
          dialog.close();
      }
    };
    stage.onclick = expand;
    const zoom = (amount) => {
      goal.distance = round(2.65, 11.8, goal.distance * amount);
      invalidate();
    };
    $("#minus").onclick = () => zoom(1.17);
    $("#plus").onclick = () => zoom(0.85);
    $("#reset").onclick = reset;
    let drag;
    const move = (dx, dy) => {
      autoOrbit = false;
      goal.yaw = round(-1.3, 1.48, goal.yaw + dx);
      goal.pitch = round(-0.02, 1.16, goal.pitch + dy);
      invalidate();
    };
    stage.onpointerdown = (e) => {
      if (!s.expanded) return;
      drag = [e.clientX, e.clientY];
      stage.setPointerCapture(e.pointerId);
    };
    stage.onpointermove = (e) => {
      if (!drag) return;
      move((drag[0] - e.clientX) * 0.006, (e.clientY - drag[1]) * 0.004);
      drag = [e.clientX, e.clientY];
    };
    stage.onlostpointercapture = () => {
      drag = null;
    };
    stage.addEventListener(
      "wheel",
      (e) => {
        if (!s.expanded || e.ctrlKey) return;
        e.preventDefault();
        zoom(Math.exp(round(-0.2, 0.2, e.deltaY * 0.001)));
      },
      { passive: false },
    );
    dialog.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target === stage) {
        if (!s.expanded && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          expand();
          return;
        }
        if (s.expanded) {
          const keys = {
            ArrowLeft: [-0.12, 0],
            ArrowRight: [0.12, 0],
            ArrowDown: [0, -0.1],
            ArrowUp: [0, 0.1],
          };
          if (keys[e.key]) {
            e.preventDefault();
            move(...keys[e.key]);
            return;
          }
          if (e.key === "+" || e.key === "=" || e.key === "-") {
            e.preventDefault();
            zoom(e.key === "-" ? 1.15 : 0.86);
            return;
          }
        }
      }
      if (e.key === "ArrowRight") $("#next").click();
      if (e.key === "ArrowLeft") $("#prev").click();
    });
    function invalidate() {
      dirty = true;
      if (!animation && renderer && (visible || dialog.open))
        animation = requestAnimationFrame(frame);
    }
    function frame(now) {
      animation = 0;
      if (!visible && !dialog.open) return;
      const dt = Math.min((now - last) * 0.001, 0.075);
      if (!dirty && dt < (renderer.software ? 0.062 : 0.028)) {
        animation = requestAnimationFrame(frame);
        return;
      }
      last = now;
      dirty = false;
      if (running) {
        elapsed += dt / (s.expanded ? 14 : 8);
        buttons[s.chapter].firstChild.firstChild.style.transform =
          "scaleX(" + Math.min(1, elapsed) + ")";
        if (elapsed >= 1) {
          if (s.chapter === 6) {
            running = false;
            done = true;
            setPlay();
          } else select(s.chapter + 1, true);
        }
      }
      const moving = running || (!elapsed && !reduced.matches && !done);
      if (moving) {
        s.clock += dt;
        s.time += dt;
      }
      let settling = false;
      for (const key in goal) {
        const target =
          goal[key] +
          (key === "yaw" && autoOrbit && !reduced.matches
            ? 0.085 * Math.sin(s.time * 0.53)
            : 0);
        const delta = target - s[key];
        if (Math.abs(delta) < 0.0005 || reduced.matches) s[key] = target;
        else {
          settling = true;
          s[key] += delta * (1 - Math.exp(-dt * (autoOrbit ? 3.6 : 10)));
        }
      }
      renderer.draw(s);
      if (!animation && (moving || running || settling))
        animation = requestAnimationFrame(frame);
    }
    select(0);
    Object.assign(s, goal);
    const obs = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !renderer)
          renderer = sceneRenderer(canvas, $(".indicators"));
        if (visible) invalidate();
      },
      { rootMargin: "140px 0px" },
    );
    obs.observe(this);
    const sizes = new ResizeObserver(resize);
    sizes.observe(stage);
    reduced.addEventListener("change", invalidate);
    this.cleanup = () => {
      obs.disconnect();
      sizes.disconnect();
      cancelAnimationFrame(animation);
      reduced.removeEventListener("change", invalidate);
    };
  }
  disconnectedCallback() {
    this.cleanup?.();
  }
}
customElements.define("presence-tour", PresenceTour);
