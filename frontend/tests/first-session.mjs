// Browser smoke test using Chromium's DevTools protocol and Node's built-in
// WebSocket. Run against a frontend server; all API traffic is intercepted.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const base = process.env.LOOP_FRONTEND_URL ?? "http://localhost:3100";
const executable = process.env.LOOP_CHROMIUM_PATH;
if (!executable) throw new Error("Set LOOP_CHROMIUM_PATH to a Chromium headless executable.");
const profile = await mkdtemp(path.join(tmpdir(), "loop-browser-test-"));
const browser = spawn(executable, ["--headless", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=0", `--user-data-dir=${profile}`], { windowsHide: true });
let socket;
try {
  const endpoint = await new Promise((resolve, reject) => {
    let output = "";
    const timeout = setTimeout(() => reject(new Error("Chromium did not start")), 15000);
    browser.on("error", reject);
    browser.stderr.on("data", (chunk) => {
      output += chunk;
      const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) { clearTimeout(timeout); resolve(match[1]); }
    });
  });
  socket = new WebSocket(endpoint);
  await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
  let sequence = 0;
  const pending = new Map();
  const runtimeErrors = [];
  let sessionId;
  function command(method, params = {}, targetSession = sessionId) {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 15000);
      pending.set(id, { resolve: (value) => { clearTimeout(timeout); resolve(value); }, reject: (error) => { clearTimeout(timeout); reject(error); } });
      socket.send(JSON.stringify({ id, method, params, ...(targetSession ? { sessionId: targetSession } : {}) }));
    });
  }
  const state = { subjects: [], topics: [], conversations: [], messages: [], outlineCalls: 0, confirmations: [], replyCalls: 0, creates: 0 };
  const stamp = "2026-09-10T08:00:00Z";
  function dashboard() {
    return {
      overview: { total_study_sessions: 0, total_completed_study_minutes: 0, current_streak_days: 0, total_subjects: state.subjects.length, active_subjects: 0 },
      continue_learning: null, recent_activity: [], weak_topics: [], upcoming_assignments: [],
      learning_start: state.conversations.length ? { subject_id: 1, subject_name: state.subjects[0].name, topic_id: 2, topic_name: state.topics[1].name, conversation_id: 1 } : null,
      subjects: state.subjects.map((subject) => ({ subject_id: subject.id, subject_name: subject.name, topic_count: state.topics.length, completed_topic_count: 0, completion_percentage: 0, learning_state: "not_started", total_study_minutes: 0, study_session_count: 0, last_studied_at: null })),
    };
  }
  async function intercept(event) {
    const { requestId, request } = event.params;
    const url = new URL(request.url);
    const route = url.pathname;
    let code = 200;
    let data;
    if (request.method === "OPTIONS") data = {};
    else if (route === "/auth/me") data = { id: 1, full_name: "New Learner", email: "learner@example.test", created_at: stamp, updated_at: stamp };
    else if (route === "/subjects") data = state.subjects;
    else if (route === "/ai/conversations" && request.method === "GET") data = state.conversations;
    else if (route === "/learning-setup/outline") {
      state.outlineCalls++;
      if (state.outlineCalls === 1) { code = 503; data = { detail: "Outline unavailable" }; }
      else data = { subject_name: "Python", topics: ["Variables", "Loops", "Functions"], first_topic_index: 0 };
    } else if (route === "/learning-setup") {
      const body = JSON.parse(request.postData);
      state.confirmations.push(body);
      if (!state.creates) {
        state.creates++;
        state.subjects = [{ id: 1, name: body.outline.subject_name, description: body.goal, created_at: stamp, updated_at: stamp }];
        state.topics = body.outline.topics.map((name, index) => ({ id: index + 1, subject_id: 1, parent_topic_id: null, name, description: null, status: "not_started", created_at: stamp, updated_at: stamp }));
        state.conversations = [{ id: 1, subject_id: 1, topic_id: body.outline.first_topic_index + 1, title: "Learning Loops", created_at: stamp, updated_at: stamp }];
        state.messages = [{ id: 1, conversation_id: 1, role: "user", content: "Help me learn Loops with an example and one question.", created_at: stamp }];
        code = 503; data = { detail: "Simulated lost confirmation" };
      } else data = { subject_id: 1, topic_id: 2, conversation_id: 1 };
    } else if (route === "/subjects/1") data = state.subjects[0];
    else if (route === "/subjects/1/topics") data = state.topics;
    else if (route === "/subjects/1/context") { code = 404; data = { detail: "Subject context not set" }; }
    else if (route === "/ai/conversations/1/messages") data = state.messages;
    else if (route === "/ai/conversations/1/reply") {
      state.replyCalls++;
      if (state.replyCalls === 1) { code = 503; data = { detail: "Edith couldn't respond. Your message is saved; try the reply again." }; }
      else {
        const reply = { id: 2, conversation_id: 1, role: "assistant", content: "A loop repeats an action. What could you repeat three times?", created_at: stamp };
        if (state.messages.length === 1) state.messages.push(reply);
        data = reply;
      }
    } else if (route === "/ai/conversations/1/context") data = {
      scope: "topic", subject: state.subjects[0], topic: state.topics[1], subject_context: null, subject_progress: null,
      topic_progress: { direct_study_session_count: 0, direct_study_minutes: 0 }, recent_activity: [], user_subjects: [], weak_topics: [],
    };
    else if (route === "/dashboard") data = dashboard();
    else { code = 404; data = { detail: `Unexpected test request: ${request.method} ${route}` }; }
    await command("Fetch.fulfillRequest", { requestId, responseCode: code, responseHeaders: [
      { name: "Content-Type", value: "application/json" }, { name: "Access-Control-Allow-Origin", value: base },
      { name: "Access-Control-Allow-Methods", value: "GET, POST, PUT, PATCH, DELETE, OPTIONS" },
      { name: "Access-Control-Allow-Headers", value: "authorization,content-type" },
    ], body: Buffer.from(JSON.stringify(data)).toString("base64") }, event.sessionId);
  }
  socket.addEventListener("message", ({ data }) => {
    const event = JSON.parse(data);
    if (event.id) {
      const promise = pending.get(event.id); pending.delete(event.id);
      if (event.error) promise?.reject(new Error(event.error.message)); else promise?.resolve(event.result);
    } else if (event.method === "Fetch.requestPaused") void intercept(event).catch((error) => runtimeErrors.push(error.message));
    else if (event.method === "Runtime.exceptionThrown") runtimeErrors.push(event.params.exceptionDetails.exception?.description ?? event.params.exceptionDetails.text);
  });
  const target = await command("Target.createTarget", { url: "about:blank" });
  sessionId = (await command("Target.attachToTarget", { targetId: target.targetId, flatten: true })).sessionId;
  await command("Page.enable"); await command("Runtime.enable");
  await command("Fetch.enable", { patterns: [{ urlPattern: "http://localhost:8000/*" }] });
  await command("Page.addScriptToEvaluateOnNewDocument", { source: "localStorage.setItem('auth_token', 'browser-test-token');" });
  await command("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  async function evaluate(expression) {
    const result = await command("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  }
  async function waitFor(expression) {
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      if (await evaluate(expression)) return;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`Timed out: ${expression}\n${await evaluate("document.body.innerText")}`);
  }
  const hasText = (text) => `document.body?.innerText.includes(${JSON.stringify(text)})`;
  async function clickText(text) {
    const expression = `[...document.querySelectorAll('button,a,summary')].find(element => element.textContent.trim() === ${JSON.stringify(text)})`;
    await waitFor(`${expression} && !${expression}.disabled`);
    const point = await evaluate(`(() => { const element = ${expression}; element.scrollIntoView({block:'center'}); const rect = element.getBoundingClientRect(); return {x:rect.x + rect.width / 2,y:rect.y + rect.height / 2}; })()`);
    await command("Input.dispatchMouseEvent", { type: "mousePressed", ...point, button: "left", clickCount: 1 });
    await command("Input.dispatchMouseEvent", { type: "mouseReleased", ...point, button: "left", clickCount: 1 });
  }
  async function fill(selector, value) {
    await evaluate(`(() => { const element = document.querySelector(${JSON.stringify(selector)}); const prototype = element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, ${JSON.stringify(value)}); element.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  }
  const screenshot = async (name) => {
    await evaluate("Promise.all(document.getAnimations().filter(animation => animation.effect.getTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})))");
    const result = await command("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
    const filename = path.join(tmpdir(), `loop-release1-${name}.png`);
    await writeFile(filename, Buffer.from(result.data, "base64")); console.log(`Screenshot: ${filename}`);
  };

  await command("Page.navigate", { url: `${base}/assistant?new=1` });
  await waitFor(hasText("What are you learning?"));
  await screenshot("welcome");
  await fill("#learning-goal", "Learn Python for my first course");
  await clickText("Help me get started");
  await waitFor(hasText("Edith couldn't suggest an outline"));
  assert.equal(await evaluate("document.querySelector('#learning-goal').value"), "Learn Python for my first course");
  await clickText("Help me get started");
  await waitFor(hasText("Your starting outline"));
  await fill("#subject-name", "Python foundations");
  await fill('[aria-label="Topic 1"]', "Variables and values");
  await evaluate('document.querySelector(\'[aria-label="Start with topic 2"]\').click()');
  await screenshot("outline");
  await clickText("Create subject and start");
  await waitFor(hasText("Retry confirmation"));
  assert.equal(await evaluate("document.querySelector('#subject-name').disabled"), true);
  await command("Page.reload");
  await waitFor(hasText("Retry confirmation"));
  await clickText("Retry confirmation");
  await waitFor(hasText("Edith couldn't respond. Your message is saved"));
  assert.deepEqual(state.confirmations[0], state.confirmations[1]);
  assert.equal(state.creates, 1);
  assert.equal(state.confirmations[0].outline.first_topic_index, 1);
  assert.equal(state.confirmations[0].outline.subject_name, "Python foundations");
  await clickText("Get Edith's reply");
  await waitFor(hasText("A loop repeats an action"));
  await waitFor(hasText("What Edith knows · Loops"));
  await clickText("What Edith knows · Loops");
  await waitFor(hasText("Python foundations → Loops"));
  assert.equal(await evaluate("document.querySelector('a[href=\"/study?subjectId=1&topicId=2\"]') !== null"), true);
  await screenshot("conversation");
  await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await screenshot("mobile-conversation");
  assert.equal(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), true);
  await clickText("Continue later");
  await waitFor(hasText("Your most recent topic conversation"));
  await command("Page.navigate", { url: `${base}/assistant?new=1` });
  await waitFor(hasText("A loop repeats an action"));
  assert.equal(state.replyCalls, 2);
  console.log("PASS: outline edits, failed generation, confirmation recovery across reload, scoped first lesson, reply retry, context panel, mobile width, dashboard resume, returning user.");

  state.subjects = []; state.topics = []; state.conversations = []; state.messages = [];
  await command("Page.navigate", { url: `${base}/dashboard` });
  await waitFor(hasText("Choose something to learn"));
  await clickText("Find my starting point");
  await waitFor(hasText("What are you learning?"));
  await clickText("Just chat with Edith");
  await waitFor("document.querySelector('#ai-composer-input') !== null");
  await command("Page.reload");
  await waitFor("document.querySelector('#ai-composer-input') !== null");
  await command("Page.navigate", { url: `${base}/assistant` });
  await waitFor("document.querySelector('#ai-composer-input') !== null");
  assert.equal(await evaluate("location.pathname"), "/assistant");
  await clickText("Choose something to learn with Edith");
  await waitFor(hasText("What are you learning?"));
  await fill("#learning-goal", "Biology");
  await clickText("Create my own outline");
  await waitFor(hasText("Your starting outline"));
  assert.equal(await evaluate("document.querySelector('#subject-name').value"), "Biology");
  await screenshot("mobile-manual-outline");
  assert.equal(runtimeErrors.length, 0, runtimeErrors.join("\n"));
  console.log("PASS: empty dashboard, persistent skip, return to setup, manual fallback; no browser runtime exceptions.");
} finally {
  socket?.close();
  browser.kill();
  await new Promise((resolve) => { if (browser.exitCode !== null) resolve(); else browser.once("exit", resolve); });
  // Remove only the temporary profile that this test created.
  if (path.dirname(profile) === path.resolve(tmpdir()) && path.basename(profile).startsWith("loop-browser-test-")) {
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}
