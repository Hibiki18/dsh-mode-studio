window.__ModuleLoader__.load({id:"dsh-mode-studio",factory(require){const module = {exports:{}};
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ui/plugin.jsx
var plugin_exports = {};
__export(plugin_exports, {
  default: () => plugin_default
});
module.exports = __toCommonJS(plugin_exports);
var import_react5 = __toESM(require("react"), 1);

// ui/shared.jsx
var import_react = __toESM(require("react"), 1);
var UI = (0, import_react.createContext)(null);
var useUI = () => (0, import_react.useContext)(UI);
function Mark({ size = 20 }) {
  return /* @__PURE__ */ import_react.default.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", "aria-hidden": "true" }, /* @__PURE__ */ import_react.default.createElement("path", { d: "M3 5h2m5 0h11M3 12h11m5 0h2M3 19h5m5 0h8" }), /* @__PURE__ */ import_react.default.createElement("circle", { cx: "7.5", cy: "5", r: "2.5" }), /* @__PURE__ */ import_react.default.createElement("circle", { cx: "16.5", cy: "12", r: "2.5" }), /* @__PURE__ */ import_react.default.createElement("circle", { cx: "10.5", cy: "19", r: "2.5" }));
}
function Button({ children, onClick, kind = "", ...props }) {
  return /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "ms-button " + kind, onClick, ...props }, children);
}
function Switch({ value, change, title, detail, disabled }) {
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "ms-setting" }, /* @__PURE__ */ import_react.default.createElement("div", null, /* @__PURE__ */ import_react.default.createElement("strong", null, title), detail && /* @__PURE__ */ import_react.default.createElement("small", null, detail)), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "ms-switch", disabled, role: "switch", "aria-label": title, "aria-checked": value, onClick: () => change(!value) }, /* @__PURE__ */ import_react.default.createElement("span", null)));
}
function Notes({ messages, warn = false }) {
  if (!messages?.length) return null;
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "ms-notes" + (warn ? " warn" : "") }, messages.map((n, i) => /* @__PURE__ */ import_react.default.createElement("div", { key: i }, n)));
}
function Tabs({ items, current, select }) {
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "ms-tabs" }, items.map(([id, label]) => /* @__PURE__ */ import_react.default.createElement(Button, { key: id, "aria-pressed": current === id, onClick: () => select(id) }, label)));
}
function TextBlock({ text }) {
  const { t } = useUI();
  return /* @__PURE__ */ import_react.default.createElement("pre", { tabIndex: 0 }, text || t("（空）", "(Empty)"));
}
function Summary({ mode }) {
  const { t } = useUI();
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "ms-chips" }, /* @__PURE__ */ import_react.default.createElement("span", null, mode.strategy === "append" ? t("继承并追加", "Append") : t("完整替换", "Replace")), /* @__PURE__ */ import_react.default.createElement("span", null, mode.tools.length, " ", t("工具", "tools")), !!mode.skills.length && /* @__PURE__ */ import_react.default.createElement("span", null, mode.skills === "*" ? t("全部", "All") : mode.skills.length, " ", t("技能", "skills")), mode.context.time && /* @__PURE__ */ import_react.default.createElement("span", null, t("时间感知", "Time")));
}
function saveFile(name, value) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "mode-" + name.replace(/[\\/:*?"<>|\x00-\x1f]/g, "_").slice(0, 60) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3e4);
}
var api = async (action, body, signal) => {
  const r = await fetch(new URL("api/dsh-mode-studio", document.baseURI), {
    method: "POST",
    cache: "no-store",
    credentials: "same-origin",
    signal: AbortSignal.any([signal, AbortSignal.timeout(6e4)]),
    headers: { "Content-Type": "application/json", "X-DSH-Mode-Studio": "1" },
    body: JSON.stringify({ action, body })
  });
  const result = await r.json().catch(() => null);
  if (!r.ok || !result) throw new Error(result?.error ?? `Mode studio · HTTP ${r.status}`);
  return result;
};

// ui/templates.jsx
var import_react2 = __toESM(require("react"), 1);

// model.js
var ModeError = class extends Error {
};
function check(ok, message) {
  if (!ok) throw new ModeError(message);
}
var builtins = ["model", "provider", "mode_name", "mode_description", "date", "time", "timezone", "tools", "platform"];
var baseContext = Object.freeze({
  identity: false,
  model: false,
  mode: false,
  platform: false,
  time: false,
  runtime: false,
  cwd: false,
  project: false,
  compact: true,
  manual: true
});
var makeMode = (values = {}) => ({
  name: "",
  description: "",
  enabled: true,
  strategy: "replace",
  prefix: "",
  prompt: "",
  tools: [],
  skills: [],
  variables: [],
  ...values,
  context: { ...baseContext, ...values.context }
});
var fields = Object.keys(makeMode());
var blocked = /* @__PURE__ */ new Set(["constructor", "prototype", "__proto__"]);
var object = (obj, allowed2) => {
  check(obj && typeof obj === "object" && !Array.isArray(obj), "需要 JSON 对象 / Expected a JSON object");
  for (const k of Object.keys(obj)) check(allowed2.includes(k), `不支持的字段 / Unsupported field: ${k.slice(0, 80)}`);
};
function str(value, n, field) {
  check(typeof value === "string" && value.length <= n && !value.includes("\0"), `${field}: 需要文本，最长 ${n} 字符 / Invalid text`);
  return value;
}
function names(values, field) {
  check(Array.isArray(values) && values.length <= 512, `无效列表 / Invalid list: ${field}`);
  for (const v of values) check(
    typeof v === "string" && /^[\p{L}\p{N}_@.:-][\p{L}\p{N}_@.:/-]{0,191}$/u.test(v) && !blocked.has(v),
    `${field} 名称无效 / Invalid name: ${String(v).slice(0, 72)}`
  );
  return [...new Set(values)];
}
function normalize(input) {
  object(input, fields);
  if (input.context !== void 0) object(input.context, Object.keys(baseContext));
  const m = makeMode(input);
  m.name = str(m.name, 64, "name").trim();
  check(m.name && !/[\r\n]/.test(m.name), "请填写单行模式名称 / Enter a mode name");
  m.description = str(m.description, 500, "description").trim();
  check(typeof m.enabled === "boolean" && ["append", "replace"].includes(m.strategy), "模式策略无效 / Invalid strategy");
  for (const [k, v] of Object.entries(m.context)) check(typeof v === "boolean", `无效开关 / Invalid option: ${k}`);
  check(!m.context.project || m.context.runtime, "项目指令需要开启运行上下文 / Project instructions require runtime context");
  check(!m.context.runtime || m.context.cwd, "完整运行上下文包含工作目录 / Runtime context includes the working directory");
  check(!m.context.manual || m.context.compact, "手动压缩依赖压缩服务 / Manual compression requires compaction");
  str(m.prefix, 16384, "prefix");
  str(m.prompt, 65536, "prompt");
  m.tools = names(m.tools, "tools");
  check(!m.tools.includes("skill"), "请在技能页选择技能 / Select skills in the Skills tab");
  m.skills = m.skills === "*" ? "*" : names(m.skills, "skills");
  check(m.skills === "*" || m.skills.every((s) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)), "技能名应为小写字母、数字及连字符 / Invalid skill name");
  const known = new Set(builtins);
  check(Array.isArray(m.variables) && m.variables.length <= 64, "变量最多 64 个 / Maximum 64 variables");
  m.variables = m.variables.map((v) => {
    object(v, ["name", "value"]);
    const name = str(v.name, 48, "variable").trim();
    check(/^[A-Za-z_][A-Za-z\d_]*$/.test(name) && !blocked.has(name) && !known.has(name), `变量名无效或重复 / Invalid or duplicate variable: ${name}`);
    known.add(name);
    return { name, value: str(v.value, 8192, name) };
  });
  for (const text of [m.prefix, m.prompt]) substitute(text, (key) => {
    check(known.has(key), `未定义变量 / Unknown variable: ${key}`);
    return "";
  });
  check(JSON.stringify(m).length <= 12e4, "单个模式过大 / Mode too large");
  return m;
}
function allowed(m) {
  return m.skills.length ? [...m.tools, "skill"] : [...m.tools];
}
function substitute(text, read) {
  return text.replace(/(\\?)\{\{\s*([^{}]*?)\s*\}\}/g, (whole, esc, key) => esc ? whole.slice(1) : read(key));
}
function render(m, { model, provider, platform, now = /* @__PURE__ */ new Date(), timezone } = {}) {
  const parts = new Intl.DateTimeFormat("sv-SE", { timeZone: timezone, dateStyle: "short", timeStyle: "medium", hourCycle: "h23" });
  const [date, time] = parts.format(now).split(" ");
  const values = new Map([
    ["model", model || "{{model}}"],
    ["provider", provider || "{{provider}}"],
    ["mode_name", m.name],
    ["mode_description", m.description],
    ["tools", allowed(m).join(", ")],
    ["platform", platform || "{{platform}}"],
    ["date", date],
    ["time", time],
    ["timezone", parts.resolvedOptions().timeZone],
    ...m.variables.map((x) => [x.name, x.value])
  ]);
  const c = m.context;
  const resolve = (s) => substitute(s, (key) => values.get(key) ?? `{{${key}}}`).trim();
  return { before: [
    c.identity && "You are an AI assistant running in DeepSeek Harness (DSH).",
    c.model && `Current model: ${values.get("model")}.`,
    c.mode && `Current mode: ${m.name}.`,
    c.platform && `Platform: ${values.get("platform")}.`,
    resolve(m.prefix)
  ].filter(Boolean).join("\n"), after: resolve(m.prompt) };
}
function estimate(text) {
  let score = 0;
  for (const ch of text) score += /[\x00-\x7f]/.test(ch) ? 0.28 : /[\p{L}\p{N}]/u.test(ch) ? 0.85 : 1.3;
  return Math.ceil(score);
}
function warnings(m, tools, skills) {
  const messages = [];
  const index = new Map(tools.map((t) => [t.name, t]));
  for (const name of m.tools) {
    const tool = index.get(name);
    if (!tool || tool.unavailable) messages.push(`${name} · ${tool?.unavailable || "未发现，可能需要先连接或加载 / Not discovered yet"}`);
    const match = /^(mcp__.+__)\w+$/.exec(name);
    if (match && index.has(match[1] + "load_tools") && !m.tools.includes(match[1] + "load_tools")) messages.push(`${name} → ${match[1]}load_tools`);
  }
  if (m.tools.some((n) => n.startsWith("document_")) && m.skills !== "*" && !m.skills.includes("office")) messages.push("文档工具需要 office 技能 / Document tools require the office skill");
  if (m.skills !== "*") {
    for (const name of m.skills) if (!skills.some((s) => s.name === name)) messages.push(`${name} · 未发现技能，请检查来源或工作区 / Skill not found in host catalog`);
  }
  if (m.tools.some((n) => ["bash", "pwsh", "run_code", "cua_run_code"].includes(n))) messages.push("执行工具仍可访问文件，白名单不是独立沙箱 / Execution tools can access files; the allowlist is not a sandbox");
  if (m.strategy === "replace" && !m.prompt.trim() && !m.prefix.trim()) messages.push("完整替换将移除常规系统指导 / Replacing the prompt removes normal host guidance");
  if (m.strategy === "replace" && m.skills.length && !m.context.runtime) messages.push("可用技能仍能调用，部分自动提醒可能被隐藏 / Skills remain callable; some reminders may be hidden");
  return [...new Set(messages)];
}

// ui/templates.jsx
function templates(t) {
  const web = ["web_search", "web_fetch"];
  const files = ["glob", "grep", "read", "read_image"];
  return [
    makeMode({
      name: t("自由聊天", "Open chat"),
      description: t("联网与时间感知，保留模型本身的表达风格。", "A light chat mode with web and time awareness."),
      tools: web,
      context: { identity: true, model: true, mode: true, time: true },
      prompt: t("自然地与用户交流。需要最新信息时可联网查询，并区分事实与推测。", "Converse naturally. Look up current information when needed and distinguish fact from speculation.")
    }),
    makeMode({
      name: t("深度研究", "Research"),
      description: t("检索、对比来源并标注证据。", "Compare sources and cite evidence."),
      tools: web,
      context: { time: true },
      prompt: t("你是研究助手。把问题拆成可查证的主张，优先查找原始材料，交叉验证重要结论并附上来源链接。说明分歧和证据缺口。", "Break questions into verifiable claims. Prefer primary sources, corroborate conclusions and link the evidence. Identify disagreements and gaps.")
    }),
    makeMode({
      name: t("只读审阅", "Read-only review"),
      description: t("查看项目文件，不开放终端或写入工具。", "Review project files without shell or write tools."),
      strategy: "append",
      tools: files,
      context: { runtime: true, cwd: true, project: true },
      prompt: t("审阅项目。按影响排序，给出具体位置、复现条件和建议，不修改文件。", "Review the project without editing. Prioritize findings by impact and cite locations, reproduction conditions and recommendations.")
    }),
    makeMode({
      name: t("文学创作", "Creative writing"),
      description: t("无工具写作，使用自定义风格变量。", "No tools. Includes a custom style variable."),
      variables: [{ name: "style", value: t("克制、细腻", "understated and precise") }],
      prompt: t("你是一名写作搭档。文字风格：{{style}}。尊重用户的世界设定与叙事视角，优先通过细节呈现人物。", "You are a writing partner. Style: {{style}}. Respect the world and point of view, revealing character through detail.")
    }),
    makeMode({
      name: t("双语翻译", "Translation"),
      description: t("仅翻译，保留排版和代码。", "Translate while preserving formatting and code."),
      prompt: t("中英互译。除非另有指定，中文译为英文，英文译为简体中文。保留专有名词、代码和格式，只输出译文。", "Translate between Chinese and English. Preserve proper names, code and layout. Return the translation only.")
    })
  ];
}
function Templates({ open }) {
  const { t, data, action, request } = useUI();
  const names2 = { standard: t("标准", "Standard"), chat: t("聊天", "Chat"), cordis: t("创造", "Creator"), ptc: "PTC", minimal: t("极简", "Minimal") };
  return /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("h3", null, t("场景模板", "Starter templates")), /* @__PURE__ */ import_react2.default.createElement("div", { className: "ms-grid" }, templates(t).map((mode) => /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", className: "ms-template", key: mode.name, onClick: () => open(mode) }, /* @__PURE__ */ import_react2.default.createElement("strong", null, mode.name), /* @__PURE__ */ import_react2.default.createElement("small", null, mode.description), /* @__PURE__ */ import_react2.default.createElement("span", null, t("使用模板 →", "Use template →"))))), /* @__PURE__ */ import_react2.default.createElement("h3", null, t("从内置模式生成可编辑副本", "Adapt a built-in mode")), /* @__PURE__ */ import_react2.default.createElement(Notes, { messages: [t("读取本机预设的提示词、工具和可识别的上下文，不复制任意插件或执行表达式。PTC、常驻终端和专用指令会转换成工坊支持的原生工具配置，非逐项克隆。副本默认停用。", "Copies the live prompt, tools and supported context, not arbitrary plugins or expressions. PTC, persistent terminals and special instructions are adapted to native tools, not cloned verbatim. Copies start disabled.")] }), /* @__PURE__ */ import_react2.default.createElement("div", { className: "ms-actions" }, data.builtins.map((item) => /* @__PURE__ */ import_react2.default.createElement(Button, { key: item.id, disabled: !!item.broken, title: item.broken, onClick: () => action(async () => {
    const mode = await request("builtin", { id: item.id });
    open({ ...mode, name: (item.name || names2[item.id]) + t(" · 副本", " · copy") });
  }) }, item.name || names2[item.id], " ↗"))));
}

// ui/editor.jsx
var import_react3 = __toESM(require("react"), 1);
function Prompt({ m, patch }) {
  const { t } = useUI();
  const main = (0, import_react3.useRef)(null), before = (0, import_react3.useRef)(null), target = (0, import_react3.useRef)("prompt");
  function insert(key) {
    const field = target.current;
    const area = field === "prompt" ? main.current : before.current;
    const text = `{{${key}}}`, start = area.selectionStart;
    patch({ [field]: m[field].slice(0, start) + text + m[field].slice(area.selectionEnd) });
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(start + text.length, start + text.length);
    });
  }
  return /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-actions" }, [["replace", t("完整替换", "Replace")], ["append", t("继承并追加", "Inherit and append")]].map(([id, label]) => /* @__PURE__ */ import_react3.default.createElement("label", { className: "ms-radio", key: id }, /* @__PURE__ */ import_react3.default.createElement("input", { type: "radio", name: "ms-strategy", checked: m.strategy === id, onChange: () => patch({ strategy: id }) }), label))), /* @__PURE__ */ import_react3.default.createElement("small", null, m.strategy === "replace" ? t("替换 DSH 常规提示词段。工具定义、必需上下文及服务商规则不受此设置影响。", "Replace normal DSH prompt sections, not tool schemas, mandatory context or provider policies.") : t("保留宿主身份和工具指导。前置文本在常规指导之前，正文在其后。", "Keep host identity and tool guidance. The prefix precedes regular instructions; the main text follows them.")), /* @__PURE__ */ import_react3.default.createElement("label", { className: "ms-field" }, t("前置文本（可选）", "Prefix (optional)"), /* @__PURE__ */ import_react3.default.createElement("textarea", { rows: 2, ref: before, maxLength: 16384, value: m.prefix, onFocus: () => target.current = "prefix", onChange: (e) => patch({ prefix: e.target.value }) })), /* @__PURE__ */ import_react3.default.createElement("label", { className: "ms-field" }, t("系统提示词", "System prompt"), /* @__PURE__ */ import_react3.default.createElement("textarea", { rows: 8, ref: main, maxLength: 65536, value: m.prompt, onFocus: () => target.current = "prompt", onChange: (e) => patch({ prompt: e.target.value }) })), /* @__PURE__ */ import_react3.default.createElement("small", null, m.prompt.length + m.prefix.length, " ", t("字符 · 点击变量插入光标位置；使用 \\{{name}} 保留原文。", "characters · Insert a variable at the cursor. Escape with \\{{name}}.")), /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-actions ms-vars" }, [...builtins, ...m.variables.map((v) => v.name).filter(Boolean)].map((key, i) => /* @__PURE__ */ import_react3.default.createElement(Button, { key: i, onClick: () => insert(key) }, `{{${key}}}`))), /* @__PURE__ */ import_react3.default.createElement("h3", null, t("自定义变量", "Custom variables")), /* @__PURE__ */ import_react3.default.createElement("small", null, t("变量仅用于这个模式，值不会递归展开。请勿填写密钥，导出及历史版本会保留这些值。", "Variables are local to this mode and are not expanded recursively. Exports and versions contain their values. Do not enter secrets.")), m.variables.map((v, i) => {
    const edit = (x) => patch({ variables: m.variables.map((a, j) => i === j ? { ...a, ...x } : a) });
    return /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-var", key: i }, /* @__PURE__ */ import_react3.default.createElement("input", { "aria-label": t("变量名", "Variable"), placeholder: "style", maxLength: 48, value: v.name, onChange: (e) => edit({ name: e.target.value }) }), /* @__PURE__ */ import_react3.default.createElement("textarea", { "aria-label": t("变量值", "Value"), rows: 1, maxLength: 8192, placeholder: t("变量值", "Value"), value: v.value, onChange: (e) => edit({ value: e.target.value }) }), /* @__PURE__ */ import_react3.default.createElement(Button, { onClick: () => patch({ variables: m.variables.filter((_, j) => j !== i) }) }, t("移除", "Remove")));
  }), /* @__PURE__ */ import_react3.default.createElement("div", null, /* @__PURE__ */ import_react3.default.createElement(Button, { disabled: m.variables.length >= 64, onClick: () => patch({ variables: [...m.variables, { name: "", value: "" }] }) }, t("＋ 添加变量", "+ Variable"))));
}
function Tools({ m, patch }) {
  const { data, t, zh, refresh } = useUI();
  const [query, setQuery] = (0, import_react3.useState)(""), [filter, setFilter] = (0, import_react3.useState)("all"), [extra, setExtra] = (0, import_react3.useState)("");
  const groups = {
    web: t("网络", "Web"),
    files: t("文件", "Files"),
    shell: t("终端", "Shell"),
    jobs: t("后台任务", "Jobs"),
    schedule: t("定时任务", "Schedules"),
    goals: t("目标", "Goals"),
    agents: t("多智能体", "Agents"),
    planning: t("计划", "Planning"),
    utility: t("实用工具", "Utilities"),
    system: t("系统", "System"),
    office: t("文档", "Office"),
    plugin: t("第三方插件", "Other plugins"),
    mcp: "MCP"
  };
  const all = [...data.tools, ...m.tools.filter((n) => !data.tools.some((t2) => t2.name === n)).map((name) => ({ name, group: "other", source: "plugin", risk: true }))];
  const matches = all.filter((x) => (filter === "all" || (filter === "selected" ? m.tools.includes(x.name) : x.source === filter)) && [x.name, x.zh, x.en].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const add = (names2) => patch({ tools: [.../* @__PURE__ */ new Set([...m.tools, ...names2])] });
  const remove = (names2) => patch({ tools: m.tools.filter((n) => !names2.includes(n)) });
  return /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react3.default.createElement("input", { className: "ms-grow", type: "search", placeholder: t("按名称或说明搜索", "Search tools"), value: query, onChange: (e) => setQuery(e.target.value) }), /* @__PURE__ */ import_react3.default.createElement(Button, { onClick: refresh }, t("刷新目录", "Refresh")), /* @__PURE__ */ import_react3.default.createElement(Button, { onClick: () => patch({ tools: [] }) }, t("清空选择", "Clear all"))), /* @__PURE__ */ import_react3.default.createElement(Tabs, { items: [["all", t("全部", "All")], ["selected", `${t("已选", "Selected")} ${m.tools.length}`], ["native", t("原生", "Native")], ["plugin", t("插件", "Plugins")], ["mcp", "MCP"]], current: filter, select: setFilter }), filter === "mcp" && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("small", null, t("已配置的服务器 · 仅管理此模式可调用的工具，不改变全局连接。", "Configured servers · Tool access for this mode only. Global connections are unchanged.")), data.servers.map((server) => {
    const prefix = `mcp__${server.name}__`;
    const subset = m.tools.filter((n) => n.startsWith(prefix));
    return /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-row", key: server.name }, /* @__PURE__ */ import_react3.default.createElement("span", null, server.name, " · ", server.state, " · ", subset.length, " ", t("已选", "selected")), /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react3.default.createElement(Button, { onClick: () => setQuery(prefix) }, t("筛选", "Filter")), /* @__PURE__ */ import_react3.default.createElement(Button, { disabled: !subset.length, onClick: () => remove(subset) }, t("取消此服务器", "Clear server"))));
  }), !data.servers.length && /* @__PURE__ */ import_react3.default.createElement("small", null, t("当前没有受管服务器。其他插件提供的 MCP 工具仍可按名称选择。", "No managed servers. Standalone MCP tools may still be available."))), /* @__PURE__ */ import_react3.default.createElement("small", null, t("只开放勾选的名称。标有「需留意」的工具可能修改数据、访问外部服务或执行代码。技能工具在「技能」中单独设置。", "Only checked names are allowed. Review marked tools for data changes, external services or code execution. Configure the skill tool under Skills.")), !matches.length && /* @__PURE__ */ import_react3.default.createElement("small", null, t("没有匹配的工具。", "No matching tools.")), [...new Set(matches.map((x) => x.group))].map((group) => {
    const items = matches.filter((x) => x.group === group), names2 = items.map((x) => x.name);
    return /* @__PURE__ */ import_react3.default.createElement("section", { key: group, className: "ms-group" }, /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-row" }, /* @__PURE__ */ import_react3.default.createElement("strong", null, groups[group] || t("待发现", "Not yet discovered"), " · ", names2.filter((n) => m.tools.includes(n)).length, "/", names2.length), /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react3.default.createElement(Button, { kind: "link", onClick: () => add(items.filter((x) => !x.unavailable && !x.risk).map((x) => x.name)), disabled: !items.some((x) => !x.unavailable && !x.risk && !m.tools.includes(x.name)) }, t("选中常规项", "Add unmarked")), /* @__PURE__ */ import_react3.default.createElement(Button, { kind: "link", onClick: () => remove(names2) }, t("取消本组", "Clear group")))), /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-choices" }, items.map((x) => /* @__PURE__ */ import_react3.default.createElement("label", { className: "ms-choice", key: x.name }, /* @__PURE__ */ import_react3.default.createElement("input", { type: "checkbox", checked: m.tools.includes(x.name), onChange: (e) => e.target.checked ? add([x.name]) : remove([x.name]) }), /* @__PURE__ */ import_react3.default.createElement("span", null, /* @__PURE__ */ import_react3.default.createElement("b", null, (zh ? x.zh : x.en) || t("手动添加", "Manually added")), x.risk && /* @__PURE__ */ import_react3.default.createElement("em", null, t("需留意", "Review")), /* @__PURE__ */ import_react3.default.createElement("code", null, x.name), x.unavailable && /* @__PURE__ */ import_react3.default.createElement("small", null, x.unavailable))))));
  }), /* @__PURE__ */ import_react3.default.createElement("h3", null, t("按名称添加动态工具", "Allow a dynamic tool by name")), /* @__PURE__ */ import_react3.default.createElement("small", null, t("仅填写受信任的完整注册名。按需 MCP 还需选中对应的 load_tools；此处不会创建或连接服务器。", "Use the exact trusted tool name. For on-demand MCP also select its load_tools. This does not create or connect servers.")), /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react3.default.createElement("input", { className: "ms-grow", "aria-label": t("工具名称", "Tool name"), value: extra, placeholder: "mcp__server__tool", onChange: (e) => setExtra(e.target.value) }), /* @__PURE__ */ import_react3.default.createElement(Button, { disabled: !extra.trim() || extra.trim() === "skill", onClick: () => {
    add([extra.trim()]);
    setExtra("");
    setQuery("");
    setFilter("selected");
  } }, t("加入白名单", "Allow name"))));
}
function Skills({ m, patch }) {
  const { data, t, refresh } = useUI();
  const [input, setInput] = (0, import_react3.useState)("");
  const all = m.skills === "*";
  const selected = all ? [] : m.skills;
  const choices = [...data.skills, ...selected.filter((n) => !data.skills.some((x) => x.name === n)).map((name) => ({ name }))];
  return /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement(
    Switch,
    {
      title: t("允许全部技能", "Allow all skills"),
      value: all,
      change: (v) => patch({ skills: v ? "*" : [] }),
      detail: t("包括以后新增的技能。关闭后请重新按名称选择。", "Includes future skills. Turning this off clears the selection.")
    }
  ), /* @__PURE__ */ import_react3.default.createElement("small", null, t("不选技能则不开放 skill 工具。此目录不读取项目文件，项目技能可按名称添加。宿主的斜杠菜单可能仍列出未选技能。", "No selection disables the skill tool. Add workspace skills by name. Host slash suggestions may still list unselected skills.")), /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react3.default.createElement(Button, { onClick: refresh }, t("刷新技能", "Refresh skills")), /* @__PURE__ */ import_react3.default.createElement(Button, { disabled: all, onClick: () => patch({ skills: [] }) }, t("清空选择", "Clear"))), /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-group" }, choices.map((x) => /* @__PURE__ */ import_react3.default.createElement("label", { className: "ms-choice", key: x.name }, /* @__PURE__ */ import_react3.default.createElement("input", { type: "checkbox", checked: all || selected.includes(x.name), disabled: all, onChange: (e) => patch({ skills: e.target.checked ? [...selected, x.name] : selected.filter((n) => n !== x.name) }) }), /* @__PURE__ */ import_react3.default.createElement("span", null, /* @__PURE__ */ import_react3.default.createElement("b", null, x.name), /* @__PURE__ */ import_react3.default.createElement("small", null, x.description || t("当前宿主未发现此名称", "Not found in the host catalog")))))), !all && /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react3.default.createElement("input", { className: "ms-grow", placeholder: t("工作区技能名", "Workspace skill name"), value: input, onChange: (e) => setInput(e.target.value) }), /* @__PURE__ */ import_react3.default.createElement(Button, { disabled: !input.trim() || selected.includes(input.trim()), onClick: () => {
    patch({ skills: [...selected, input.trim()] });
    setInput("");
  } }, t("添加技能", "Add skill"))));
}
function Context({ m, patch }) {
  const { t } = useUI();
  const rows = [
    ["identity", t("DSH 运行环境身份", "DSH identity"), t("说明宿主，不改变模型身份。继承策略已包含宿主默认身份。", "Identify the host, not the model. Inherited prompts already include the host identity.")],
    ["model", t("当前模型", "Current model")],
    ["mode", t("模式名称", "Mode name")],
    ["platform", t("操作系统", "Operating system")],
    ["time", t("时间与时区", "Clock and time zone"), t("由 DSH 在会话步骤中提供，不重复写入静态提示词。", "Provided by the host at step time, separately from the prompt.")],
    ["runtime", t("宿主运行上下文", "Host runtime context"), t("包含工作目录和可选环境信息；必需的安全提示始终由宿主决定。", "Includes the working directory and optional runtime details. The host controls mandatory notices.")],
    ["cwd", t("工作目录", "Working directory")],
    ["project", t("项目指令", "Project instructions"), t("启用时同时打开宿主运行上下文，加载工作区约定。", "Also enables host runtime context and reads workspace guidance.")],
    ["compact", t("自动压缩上下文", "Automatic compaction")],
    ["manual", t("手动 /compact", "Manual /compact")]
  ];
  function change(key, v) {
    const c = { ...m.context, [key]: v };
    if (key === "project" && v) c.runtime = c.cwd = true;
    if (key === "runtime") {
      c.cwd = v;
      if (!v) c.project = false;
    }
    if (key === "compact" && !v) c.manual = false;
    patch({ context: c });
  }
  return /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-group" }, rows.map(([id, title, detail]) => /* @__PURE__ */ import_react3.default.createElement(
    Switch,
    {
      key: id,
      title,
      detail,
      value: m.context[id],
      disabled: id === "cwd" && m.context.runtime || id === "manual" && !m.context.compact,
      change: (v) => change(id, v)
    }
  )));
}
function RealPreview({ value }) {
  const { t } = useUI();
  return /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("h3", null, t("宿主组装结果", "Assembled by DSH")), /* @__PURE__ */ import_react3.default.createElement("small", null, value.provider, " / ", value.model, " · ", t("提示词", "Prompt"), " ≈ ", value.tokens, " tokens · ", t("工具定义", "Tools"), " ≈ ", value.toolTokens, " tokens"), /* @__PURE__ */ import_react3.default.createElement(TextBlock, { text: value.text }), /* @__PURE__ */ import_react3.default.createElement("small", null, t("预设级快照，不发送模型请求。会话、时间、实际模型路由和动态工具可能改变最终请求；Token 为估算。", "Preset snapshot, no model request. Session, time, routing and dynamic tools can change the final request. Token counts are estimates.")), /* @__PURE__ */ import_react3.default.createElement("strong", null, t("当前可见工具", "Visible tools"), " · ", value.tools.length), /* @__PURE__ */ import_react3.default.createElement("code", null, value.tools.join(", ") || "—"), !!value.missing.length && /* @__PURE__ */ import_react3.default.createElement(Notes, { messages: [t("预设阶段尚未提供（联网等工具可能在会话内加载），请核对依赖：", "Not yet present. Some tools such as web load in a session; check dependencies: ") + value.missing.join(", ")] }), /* @__PURE__ */ import_react3.default.createElement("details", null, /* @__PURE__ */ import_react3.default.createElement("summary", null, t("系统段与上下文来源", "Section and context sources")), /* @__PURE__ */ import_react3.default.createElement(TextBlock, { text: [...value.sections, ...value.contexts].join("\n") })));
}
function Editor({ draft, setDraft, submit, cancel }) {
  const { data, t, action, request } = useUI();
  const [tab, setTab] = (0, import_react3.useState)("basic");
  const [model, setModel] = (0, import_react3.useState)(data.defaults.model);
  const [confirm, setConfirm] = (0, import_react3.useState)(false);
  const [actual, setActual] = (0, import_react3.useState)(null);
  const confirmBox = (0, import_react3.useRef)(null), problemId = (0, import_react3.useId)();
  const focusReview = () => {
    confirmBox.current?.focus({ preventScroll: true });
    confirmBox.current?.scrollIntoView({ block: "start" });
  };
  (0, import_react3.useEffect)(() => {
    if (confirm) focusReview();
  }, [confirm]);
  const review = () => {
    if (confirm) return focusReview();
    setTab("preview");
    setConfirm(true);
  };
  const m = draft.mode;
  const patch = (value) => {
    setDraft({ ...draft, mode: { ...m, ...value } });
    setConfirm(false);
    setActual(null);
  };
  const tabs = [["basic", t("基本信息", "Details")], ["prompt", t("提示词", "Prompt")], ["tools", t("工具", "Tools")], ["skills", t("技能", "Skills")], ["context", t("上下文", "Context")], ["preview", t("预览与诊断", "Preview")]];
  let problem = "", normalized = m;
  try {
    normalized = normalize(m);
  } catch (e) {
    problem = e.message;
  }
  const issues = warnings(normalized, data.tools, data.skills);
  const text = render(normalized, { ...data.defaults, model });
  const preview = [text.before, text.after].filter(Boolean).join(m.strategy === "append" ? "\n\n⋯ DSH ⋯\n\n" : "\n\n");
  if (!problem && data.records.some((r) => r.id !== draft.id && r.mode.name.toLowerCase() === m.name.trim().toLowerCase())) problem = t("名称已存在，请在基本信息中修改。", "Name already in use. Change it under Details.");
  const invalidName = !m.name.trim() || /名称已存在|Name already/.test(problem);
  const current = draft.id && data.records.find((r) => r.id === draft.id);
  const changed = JSON.stringify(current?.mode) !== JSON.stringify(m);
  const stale = draft.revision !== data.revision;
  function rebase(copy) {
    setDraft({
      ...draft,
      revision: data.revision,
      id: copy ? void 0 : draft.id,
      mode: copy ? { ...m, name: m.name.slice(0, 54) + t(" · 副本", " · copy"), enabled: false } : m
    });
    setConfirm(false);
    setTab("basic");
  }
  return /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-row" }, /* @__PURE__ */ import_react3.default.createElement(Button, { kind: "link", onClick: cancel }, t("← 返回", "← Back")), /* @__PURE__ */ import_react3.default.createElement("strong", null, draft.id ? t("编辑模式", "Edit mode") : t("新建模式", "New mode")), /* @__PURE__ */ import_react3.default.createElement("span", { className: "ms-grow" }), /* @__PURE__ */ import_react3.default.createElement(Button, { kind: "primary", disabled: !!problem, onClick: review }, t("保存", "Save"))), /* @__PURE__ */ import_react3.default.createElement(Tabs, { items: tabs, current: tab, select: (v) => {
    setTab(v);
    setConfirm(false);
  } }), stale && /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-confirm" }, /* @__PURE__ */ import_react3.default.createElement("strong", null, t("模式库已有新版。当前草稿未覆盖任何变更。", "The library changed. This draft has not overwritten anything.")), /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react3.default.createElement(Button, { onClick: () => rebase(true) }, t("另存为副本", "Save as a copy")), (!draft.id || current?.rev === draft.baseRev) && /* @__PURE__ */ import_react3.default.createElement(Button, { onClick: () => rebase(false) }, t("保留草稿并同步修订号", "Keep draft and sync revision")))), /* @__PURE__ */ import_react3.default.createElement("div", { "aria-live": "polite", id: problemId, hidden: !problem, className: "ms-error" }, problem), tab === "basic" && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("label", { className: "ms-field" }, t("模式名称", "Mode name"), /* @__PURE__ */ import_react3.default.createElement("input", { maxLength: 64, value: m.name, "aria-invalid": invalidName, "aria-describedby": invalidName ? problemId : void 0, autoFocus: true, placeholder: t("例如：只读审阅", "Example: Read-only review"), onChange: (e) => patch({ name: e.target.value }) })), /* @__PURE__ */ import_react3.default.createElement("label", { className: "ms-field" }, t("描述", "Description"), /* @__PURE__ */ import_react3.default.createElement("textarea", { rows: 3, maxLength: 500, value: m.description, onChange: (e) => patch({ description: e.target.value }) })), /* @__PURE__ */ import_react3.default.createElement(
    Switch,
    {
      value: m.enabled,
      disabled: m.enabled && (current?.isDefault || current?.isWorkspaceDefault),
      change: (enabled) => patch({ enabled }),
      title: t("启用模式", "Enable mode"),
      detail: current?.isDefault || current?.isWorkspaceDefault ? t("停用前请先更换对应的默认模式。", "Change the assigned default before disabling.") : t("启用后可从原生模式列表选择。停用可能影响历史会话恢复。", "Enabled modes appear in the native list. Disabling may prevent past sessions from resuming.")
    }
  ), /* @__PURE__ */ import_react3.default.createElement(Summary, { mode: m }), /* @__PURE__ */ import_react3.default.createElement("small", null, draft.id || t("首次保存时生成固定 ID，改名不改变 ID。", "A stable ID is assigned on first save."))), tab === "prompt" && /* @__PURE__ */ import_react3.default.createElement(Prompt, { m, patch }), tab === "tools" && /* @__PURE__ */ import_react3.default.createElement(Tools, { m, patch }), tab === "skills" && /* @__PURE__ */ import_react3.default.createElement(Skills, { m, patch }), tab === "context" && /* @__PURE__ */ import_react3.default.createElement(Context, { m, patch }), tab === "preview" && /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-row" }, /* @__PURE__ */ import_react3.default.createElement("strong", null, m.name), /* @__PURE__ */ import_react3.default.createElement(Summary, { mode: m })), confirm && /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-confirm", tabIndex: -1, ref: confirmBox }, /* @__PURE__ */ import_react3.default.createElement("strong", null, m.enabled ? t("保存并启用此模式？", "Save and enable?") : t("保存为停用模式？", "Save disabled?")), /* @__PURE__ */ import_react3.default.createElement("small", null, t("存入本机 DSH 配置，现有 Agent 保留旧版本。停用或删除可能影响历史会话恢复。", "Stored in this profile. Live agents keep their version. Disabling or deleting may prevent resuming sessions.")), /* @__PURE__ */ import_react3.default.createElement("code", null, allowed(m).join(" · ") || t("无工具", "No tools")), !!m.skills.length && /* @__PURE__ */ import_react3.default.createElement("small", null, m.skills === "*" ? t("包括今后安装的所有技能", "All current and future skills") : m.skills.join(" · ")), /* @__PURE__ */ import_react3.default.createElement(Notes, { messages: issues, warn: true }), /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react3.default.createElement(Button, { kind: "primary", disabled: !!problem || stale, onClick: submit }, t("确认保存", "Confirm save")), /* @__PURE__ */ import_react3.default.createElement(Button, { onClick: () => setConfirm(false) }, t("继续编辑", "Keep editing")))), !confirm && /* @__PURE__ */ import_react3.default.createElement(Notes, { messages: issues, warn: true }), /* @__PURE__ */ import_react3.default.createElement("label", { className: "ms-field" }, t("示例模型（仅用于草稿预览）", "Example model (draft only)"), /* @__PURE__ */ import_react3.default.createElement("input", { value: model, onChange: (e) => setModel(e.target.value) })), /* @__PURE__ */ import_react3.default.createElement("strong", null, t("草稿文本", "Draft prompt"), " · ≈ ", estimate(preview), " tokens"), /* @__PURE__ */ import_react3.default.createElement(TextBlock, { text: preview }), /* @__PURE__ */ import_react3.default.createElement("small", null, t("仅估算自定义文本，不含宿主指导。启用后可查看 DSH 实际组装的预设快照。", "Custom text only, excluding host guidance. Enable the mode for the actual DSH preset snapshot.")), /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react3.default.createElement(Button, { disabled: !!problem, onClick: () => action(async () => saveFile(m.name, await request("export", { mode: m }))) }, t("导出草稿", "Export draft")), current?.mode.enabled && /* @__PURE__ */ import_react3.default.createElement(Button, { disabled: changed, onClick: () => action(async () => setActual(await request("preview", { id: draft.id, rev: current.rev }))) }, t("查看已保存的实际提示词", "Inspect saved prompt"))), actual && /* @__PURE__ */ import_react3.default.createElement(RealPreview, { value: actual })), problem && (tab === "tools" || tab === "skills") && /* @__PURE__ */ import_react3.default.createElement(Notes, { warn: true, messages: [problem] }), !confirm && /* @__PURE__ */ import_react3.default.createElement("div", { className: "ms-actions ms-end" }, /* @__PURE__ */ import_react3.default.createElement(Button, { onClick: cancel }, t("取消", "Cancel")), /* @__PURE__ */ import_react3.default.createElement(Button, { kind: "primary", disabled: !!problem, onClick: review }, t("检查并保存", "Review and save"))));
}

// ui/defaults.jsx
var import_react4 = __toESM(require("react"), 1);
function presetLabel({ id, name }, t) {
  const names2 = {
    standard: t("标准", "Standard"),
    chat: t("聊天", "Chat"),
    cordis: t("创造", "Creator"),
    ptc: "PTC",
    minimal: t("极简", "Minimal")
  };
  return name ?? (Object.hasOwn(names2, id) ? names2[id] : id);
}
function GlobalDefault({ save }) {
  const { t, data } = useUI();
  const { global, options } = data.newSessionDefaults;
  const presetId = global.presetId;
  const missing = presetId && !options.some((option) => option.id === presetId);
  return /* @__PURE__ */ import_react4.default.createElement("section", { className: "ms-card" }, /* @__PURE__ */ import_react4.default.createElement("h3", null, t("新会话默认模式", "New session defaults")), /* @__PURE__ */ import_react4.default.createElement("p", null, t(
    "从工作区名称右侧的「…」菜单可为该工作区单独设置默认模式。",
    "Use the … menu next to a workspace name to set its own default."
  )), /* @__PURE__ */ import_react4.default.createElement("label", { className: "ms-field" }, t("全局默认模式", "Global default mode"), /* @__PURE__ */ import_react4.default.createElement(
    "select",
    {
      className: "ms-select",
      value: presetId ?? "",
      disabled: global.revision === null,
      onChange: (event) => save(event.target.value)
    },
    /* @__PURE__ */ import_react4.default.createElement("option", { value: "", disabled: true }, t("未设置", "None set")),
    missing && /* @__PURE__ */ import_react4.default.createElement("option", { value: presetId, disabled: true }, t("不可用", "Unavailable"), " · ", presetId),
    options.map((row) => /* @__PURE__ */ import_react4.default.createElement("option", { key: row.id, value: row.id }, presetLabel(row, t)))
  )), global.canReset && /* @__PURE__ */ import_react4.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react4.default.createElement(Button, { kind: "link", onClick: () => save(null) }, t("恢复 DSH 默认", "Reset to DSH default"))), global.revision === null && /* @__PURE__ */ import_react4.default.createElement("small", null, t("全局默认设置暂不可用。", "Global default settings are unavailable.")));
}
function registerWorkspaceDefaultMenu(ctx) {
  const menuId = "dsh-mode-studio.workspace-default";
  ctx.slots.inject("contextMenu.icon", () => ctx.slots.register({ name: "contextMenu.icon", key: menuId }, () => /* @__PURE__ */ import_react4.default.createElement(Mark, { size: 16 })));
  ctx.effect(() => {
    const lifetime = new AbortController();
    const dispose = ctx.contextMenus.register({
      id: menuId,
      target: "workspace",
      order: 200,
      async resolve({ workspaceId }, signal) {
        const zh = ctx.locale.getLocale().active.startsWith("zh");
        const t = (zhText, enText) => zh ? zhText : enText;
        const label = t("工作区默认模式", "Workspace default mode");
        let data;
        try {
          data = await api("workspaceDefault", { workspaceId }, signal);
        } catch {
          if (signal.aborted) return [];
          return [{ id: "mode", label: t("工作区默认模式暂不可用", "Workspace default unavailable"), disabled: true }];
        }
        const choice = (id, text, presetId) => ({
          id,
          label: presetId === data.presetId ? text + " ✓" : text,
          failureLabel: t("保存工作区默认模式失败，请重新打开菜单后重试。", "Could not save the workspace default. Reopen the menu and try again."),
          async run() {
            if (presetId === data.presetId) return;
            await api("setDefault", { scope: "workspace", workspaceId, presetId, revision: data.revision }, lifetime.signal);
            ctx.contextMenus.notify(t("工作区默认模式已保存。", "Workspace default saved."), true);
          }
        });
        const children = [choice("inherit", t("继承全局默认模式", "Use the global default"), null)];
        if (data.presetId && !data.options.some((row) => row.id === data.presetId)) {
          children.push({ id: "unavailable", label: `${t("当前模式不可用", "Current mode unavailable")} · ${data.presetId}`, disabled: true });
        }
        for (const row of data.options) children.push(choice(`preset:${row.id}`, presetLabel(row, t), row.id));
        return [{ id: "mode", label, icon: { key: menuId }, children }];
      }
    });
    return () => {
      lifetime.abort();
      dispose();
    };
  });
}

// ui/studio.css
var studio_default = ".dsh-ms{--ink:var(--dsw-alias-label-primary);--muted:var(--dsw-alias-label-secondary);--line:var(--dsw-alias-border-l1);--line2:var(--dsw-alias-border-l2);--layer:var(--dsw-alias-bg-layer-1);--soft:var(--dsw-alias-bg-layer-2);--accent:var(--dsw-alias-brand-primary);--error:var(--dsw-alias-state-error-primary);--ok:var(--dsw-alias-state-success-primary);--warn:var(--dsw-alias-state-warn-primary);color:var(--ink);font-size:14px;line-height:1.55;width:100%;height:100%;min-height:0;overflow:auto;container-type:inline-size;overflow-wrap:anywhere;overscroll-behavior:contain}\n.dsh-ms *{box-sizing:border-box;min-width:0}\n.dsh-ms :where(h2,h3,p,fieldset,pre){margin:0;padding:0;border:0}\n.dsh-ms .ms-wrap,.dsh-ms .ms-body,.dsh-ms .ms-card,.dsh-ms .ms-confirm{display:flex;flex-direction:column;gap:14px}\n.dsh-ms .ms-wrap{max-width:800px;margin:auto;padding:22px 26px 44px}\n.dsh-ms .ms-body{min-inline-size:0}\n.dsh-ms h2{font-size:20px;font-weight:650;letter-spacing:-.02em}\n.dsh-ms h3{font-size:15px;font-weight:600}\n.dsh-ms header{padding-bottom:12px;border-bottom:1px solid var(--line)}\n.dsh-ms :where(header,.ms-empty) svg{color:var(--accent);flex:none}\n.dsh-ms :where(small,p,.ms-id){display:block;color:var(--muted);font-size:13px;white-space:pre-wrap}\n.dsh-ms .ms-id{font:11px ui-monospace,monospace}\n.dsh-ms .ms-row,.dsh-ms .ms-actions,.dsh-ms .ms-setting,.dsh-ms .ms-radio,.dsh-ms .ms-chips,.dsh-ms .ms-tabs,.dsh-ms .ms-var{display:flex;align-items:center;gap:8px;flex-wrap:wrap}\n.dsh-ms .ms-row,.dsh-ms .ms-setting{justify-content:space-between}\n.dsh-ms .ms-grow,.dsh-ms .ms-setting>div{flex:1}\n.dsh-ms .ms-end{justify-content:flex-end;border-top:1px solid var(--line);padding-top:14px}\n.dsh-ms .ms-card,.dsh-ms .ms-group,.dsh-ms .ms-template,.dsh-ms .ms-empty,.dsh-ms .ms-confirm{border:1px solid var(--line);border-radius:14px;background:var(--layer);padding:16px}\n.dsh-ms .ms-card,.dsh-ms .ms-confirm{gap:10px}\n.dsh-ms .ms-empty{text-align:center;display:grid;gap:10px;justify-items:center;padding:36px 14px;border-style:dashed}\n.dsh-ms .ms-grid,.dsh-ms .ms-choices{display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr))}\n.dsh-ms :where(button,input,select,textarea){font:inherit;color:inherit;accent-color:var(--accent)}\n.dsh-ms :where(button,summary,.ms-choice,.ms-radio){cursor:pointer}\n.dsh-ms .ms-template{text-align:start;display:flex;flex-direction:column;gap:6px;color:var(--ink)}\n.dsh-ms .ms-template span{font-size:13px;margin-top:auto;padding-top:5px;color:var(--accent)}\n.dsh-ms .ms-button{font-size:13px;font-weight:500;border:1px solid var(--line2);background:var(--layer);color:var(--ink);border-radius:9px;padding:6px 12px;line-height:1.45}\n.dsh-ms :is(.ms-button,.ms-template):is(:hover,[aria-pressed=true]):not(:disabled){background:var(--soft);border-color:var(--accent)}\n.dsh-ms .ms-button.primary,.dsh-ms .ms-confirm,.dsh-ms .ms-button[aria-pressed=true]{background:color-mix(in srgb,var(--accent) 9%,var(--layer));border-color:color-mix(in srgb,var(--accent) 50%,var(--line))}\n.dsh-ms .ms-button.primary{color:var(--accent);font-weight:650}\n.dsh-ms .ms-button.link{background:transparent;border-color:transparent;color:var(--accent);padding-inline:4px}\n.dsh-ms .ms-button.danger,.dsh-ms .bad,.dsh-ms .ms-error{color:var(--error)}\n.dsh-ms .good,.dsh-ms .ms-success{color:var(--ok)}\n.dsh-ms :is(button,input,select,textarea):disabled{opacity:.52;cursor:default}\n.dsh-ms :focus-visible{outline:2px solid var(--accent);outline-offset:2px}\n.dsh-ms .ms-switch{border:0;width:34px;min-width:34px;height:20px;border-radius:15px;background:var(--dsw-alias-state-idle-primary);padding:3px}\n.dsh-ms .ms-switch[aria-checked=true]{background:var(--accent)}\n.dsh-ms .ms-switch span{display:block;width:14px;height:14px;border-radius:50%;background:var(--dsw-alias-bg-base)}\n.dsh-ms .ms-switch[aria-checked=true] span{margin-left:14px}\n.dsh-ms .ms-setting{padding:12px 0;gap:16px;flex-wrap:nowrap}\n.dsh-ms .ms-setting+.ms-setting{border-top:1px solid var(--line)}\n.dsh-ms .ms-setting:first-child{padding-top:0}.dsh-ms .ms-setting:last-child{padding-bottom:0}\n.dsh-ms .ms-field{display:grid;gap:6px;font-size:13px;font-weight:550}\n.dsh-ms :is(input:not([type]),input[type=search],select.ms-select,textarea){padding:9px 11px;background:var(--dsw-alias-bg-base);color:var(--ink);border:1px solid var(--line2);border-radius:9px;width:100%;font-size:14px;font-weight:400}\n.dsh-ms input.ms-find[type=search]{max-width:48%;padding:5px 10px}\n.dsh-ms textarea{resize:vertical;line-height:1.65}\n.dsh-ms .ms-choice{display:flex;align-items:start;gap:8px;padding:9px 6px;border-radius:8px}\n.dsh-ms .ms-choice:hover{background:var(--soft)}\n.dsh-ms .ms-choice b{font-size:13px;font-weight:550}\n.dsh-ms .ms-choice code,.dsh-ms .ms-choice small{display:block;max-height:6.2em;overflow:auto;color:var(--muted)}\n.dsh-ms .ms-choice em,.dsh-ms .warn{color:var(--warn);font-style:normal}\n.dsh-ms .ms-choice em{font-size:11px;margin-left:5px}\n.dsh-ms :where(code,pre,.ms-vars button){font-family:ui-monospace,Consolas,monospace;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere}\n.dsh-ms pre{max-height:380px;overflow:auto;padding:13px;border-radius:10px;border:1px solid var(--line);background:var(--soft);user-select:text}\n.dsh-ms .ms-var{display:grid;grid-template-columns:minmax(86px,1fr) minmax(100px,2fr) auto}\n.dsh-ms .ms-tabs{border-bottom:1px solid var(--line);padding-bottom:8px;gap:4px}\n.dsh-ms .ms-tabs button{border-color:transparent;background:transparent;padding-inline:9px}\n.dsh-ms .ms-chips span,.dsh-ms .ms-status{font-size:12px;background:var(--soft);border-radius:7px;padding:3px 7px}\n.dsh-ms .ms-chips{color:var(--muted);gap:6px}\n.dsh-ms .ms-notes,.dsh-ms .ms-error,.dsh-ms .ms-success{padding:10px 12px;background:var(--soft);border-radius:9px;font-size:13px;white-space:pre-line}\n.dsh-ms summary{font-size:13px;color:var(--muted);margin-bottom:6px}\n.dsh-ms progress{width:100%;height:5px;accent-color:var(--accent)}\n@container (max-width:520px){.dsh-ms .ms-wrap{padding:14px 12px 32px}.dsh-ms .ms-grid,.dsh-ms .ms-choices{grid-template-columns:1fr}.dsh-ms .ms-card,.dsh-ms .ms-group{padding:12px}.dsh-ms .ms-button{padding:6px 9px}.dsh-ms .ms-var{grid-template-columns:1fr}.dsh-ms .ms-grow[type=search]{flex-basis:100%}}\n";

// ui/plugin.jsx
function Card({ row, open, show, mutate }) {
  const { t, action, request } = useUI();
  const [choice, setChoice] = (0, import_react5.useState)(null);
  const { mode, id, broken, isDefault, isWorkspaceDefault } = row;
  const usedAsDefault = isDefault || isWorkspaceDefault;
  const defaultLabel = isDefault && isWorkspaceDefault ? t("全局及工作区默认", "Global and workspace default") : isDefault ? t("全局默认", "Global default") : t("工作区默认", "Workspace default");
  const status = broken ? t("加载失败", "Error") : !mode.enabled ? t("已停用", "Disabled") : usedAsDefault ? defaultLabel : t("已启用", "Enabled");
  const enter = (type) => action(async () => show({ type, row, value: await request(type, { id, rev: row.rev }) }));
  return /* @__PURE__ */ import_react5.default.createElement("article", { className: "ms-card" }, /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-row" }, /* @__PURE__ */ import_react5.default.createElement("h3", null, mode.name), /* @__PURE__ */ import_react5.default.createElement("span", { className: "ms-status " + (broken ? "bad" : mode.enabled ? "good" : "") }, status)), mode.description && /* @__PURE__ */ import_react5.default.createElement("p", null, mode.description), /* @__PURE__ */ import_react5.default.createElement(Summary, { mode }), broken && /* @__PURE__ */ import_react5.default.createElement(Notes, { warn: true, messages: [broken] }), !!row.warnings.length && /* @__PURE__ */ import_react5.default.createElement("details", null, /* @__PURE__ */ import_react5.default.createElement("summary", null, t("依赖与注意事项", "Dependencies and notices"), " · ", row.warnings.length), /* @__PURE__ */ import_react5.default.createElement(Notes, { messages: row.warnings, warn: true })), /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: () => open(mode, id) }, t("编辑", "Edit")), /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: () => open({ ...mode, name: mode.name.slice(0, 54) + t(" · 副本", " · copy"), enabled: false }) }, t("复制", "Duplicate")), mode.enabled && !broken && /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: () => enter("preview") }, t("实际预览", "Preview")), /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: () => show({ type: "history", row }) }, t("版本", "Versions"), " · ", row.history.length + 1), /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: () => setChoice(choice ? null : "more"), "aria-expanded": !!choice }, choice ? t("收起", "Less") : t("更多", "More"))), choice === "more" && /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: () => enter("config") }, t("查看配置", "Configuration")), /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: () => action(async () => saveFile(mode.name, await request("export", { id }))) }, t("导出 JSON", "Export JSON")), /* @__PURE__ */ import_react5.default.createElement(Button, { disabled: usedAsDefault && mode.enabled, onClick: () => setChoice("toggle") }, mode.enabled ? t("停用", "Disable") : t("启用", "Enable")), /* @__PURE__ */ import_react5.default.createElement(Button, { disabled: usedAsDefault, kind: "danger", onClick: () => setChoice("delete") }, t("删除", "Delete")), usedAsDefault && /* @__PURE__ */ import_react5.default.createElement("small", null, t("停用或删除前，请先更换对应的默认模式。", "Change the assigned default before disabling or deleting this mode."))), (choice === "delete" || choice === "toggle") && /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-confirm" }, choice === "delete" || mode.enabled ? /* @__PURE__ */ import_react5.default.createElement(Notes, { warn: true, messages: [choice === "delete" ? t("永久删除模式及所有版本，无法撤销。", "Permanently delete this mode and every version.") : t("停用后不再注册此模式。", "This mode will be unregistered."), t("历史会话可能无法恢复。建议先导出备份，导入副本不会复用原 ID。", "Past sessions may not resume. Export a backup first. Imported copies use a different ID.")] }) : /* @__PURE__ */ import_react5.default.createElement(import_react5.default.Fragment, null, /* @__PURE__ */ import_react5.default.createElement("strong", null, t("启用此模式和以下能力？", "Enable this mode with these capabilities?")), /* @__PURE__ */ import_react5.default.createElement(TextBlock, { text: JSON.stringify({ tools: mode.tools, skills: mode.skills, context: mode.context }, null, 2) })), choice === "toggle" && !mode.enabled && /* @__PURE__ */ import_react5.default.createElement(Notes, { warn: true, messages: row.warnings }), /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react5.default.createElement(
    Button,
    {
      kind: choice === "delete" ? "danger" : "primary",
      disabled: usedAsDefault && (choice === "delete" || mode.enabled),
      onClick: () => mutate(choice, { id, enabled: !mode.enabled })
    },
    choice === "delete" ? t("确认删除", "Delete permanently") : t("确认切换", "Confirm change")
  ), /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: () => setChoice(null) }, t("取消", "Cancel")))), /* @__PURE__ */ import_react5.default.createElement("small", { className: "ms-id" }, id, " · v", row.rev));
}
function Detail({ page, back, mutate, open }) {
  const { t, request, action, data } = useUI();
  const { type, value, row } = page;
  const [version, setVersion] = (0, import_react5.useState)(null);
  return /* @__PURE__ */ import_react5.default.createElement(import_react5.default.Fragment, null, /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-row" }, /* @__PURE__ */ import_react5.default.createElement(Button, { kind: "link", onClick: back }, t("← 我的模式", "← My modes")), /* @__PURE__ */ import_react5.default.createElement("h3", null, row.mode.name)), type === "preview" && /* @__PURE__ */ import_react5.default.createElement(RealPreview, { value }), type === "config" && /* @__PURE__ */ import_react5.default.createElement(import_react5.default.Fragment, null, /* @__PURE__ */ import_react5.default.createElement("small", null, t("只读 · 启用时为注册表声明，停用时为预计生成的插件行。", "Read-only. Registered definition if enabled, generated rows otherwise.")), /* @__PURE__ */ import_react5.default.createElement(TextBlock, { text: value.text })), type === "history" && /* @__PURE__ */ import_react5.default.createElement(import_react5.default.Fragment, null, /* @__PURE__ */ import_react5.default.createElement("small", null, t("保留最近 15 个历史版本。恢复会创建新版本，不改模式 ID。", "Up to 15 previous versions. Restoring creates a new version with the same mode ID.")), /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-group" }, [row, ...row.history].map((v) => /* @__PURE__ */ import_react5.default.createElement("div", { key: v.rev, className: "ms-setting" }, /* @__PURE__ */ import_react5.default.createElement("div", null, /* @__PURE__ */ import_react5.default.createElement("strong", null, "v", v.rev, " · ", v.name ?? row.mode.name, " ", row.rev === v.rev && t("（当前）", "(Current)")), /* @__PURE__ */ import_react5.default.createElement("small", null, new Date(v.at).toLocaleString())), /* @__PURE__ */ import_react5.default.createElement(Button, { "aria-pressed": version?.rev === v.rev, onClick: () => action(async () => setVersion(await request("version", { id: row.id, rev: v.rev }))) }, t("查看", "View"))))), version && /* @__PURE__ */ import_react5.default.createElement(import_react5.default.Fragment, null, /* @__PURE__ */ import_react5.default.createElement("strong", null, "v", version.rev, " · ", version.mode.name), /* @__PURE__ */ import_react5.default.createElement(Summary, { mode: version.mode }), /* @__PURE__ */ import_react5.default.createElement(TextBlock, { text: JSON.stringify(version.mode, null, 2) }), /* @__PURE__ */ import_react5.default.createElement(Notes, { warn: true, messages: [...warnings(version.mode, data.tools, data.skills), ...!version.mode.enabled ? [t("此版本处于停用状态。恢复后旧会话可能无法继续。", "This version is disabled. Restoring it may prevent sessions from resuming.")] : []] }), /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: () => open({ ...version.mode, name: version.mode.name.slice(0, 46) + " · v" + version.rev, enabled: false }) }, t("复制为新模式", "Copy to new mode")), version.rev !== row.rev && /* @__PURE__ */ import_react5.default.createElement(Button, { kind: "primary", onClick: () => mutate("restore", { id: row.id, rev: version.rev }) }, t("确认恢复全部配置到", "Restore all settings to"), " v", version.rev)), /* @__PURE__ */ import_react5.default.createElement("small", null, t("包括工具选择和启用状态；现有 Agent 保留原版本。", "Includes tool selection and enabled state. Live agents keep their current version.")))));
}
function Studio({ ctx, memory }) {
  const lang = (0, import_react5.useSyncExternalStore)((fn) => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot()).active;
  const zh = lang.startsWith("zh"), t = (a, b) => zh ? a : b;
  const [data, setData] = (0, import_react5.useState)(null), [page, setPage] = (0, import_react5.useState)(null), [draft, updateDraft] = (0, import_react5.useState)(() => memory.draft);
  const setDraft = (next) => {
    memory.draft = next;
    updateDraft(next);
  };
  const [busy, setBusy] = (0, import_react5.useState)(false), [error, setError] = (0, import_react5.useState)(""), [notice, setNotice] = (0, import_react5.useState)("");
  const [discard, setDiscard] = (0, import_react5.useState)(false), [query, setQuery] = (0, import_react5.useState)("");
  const pending = (0, import_react5.useRef)(null), file = (0, import_react5.useRef)(null), root = (0, import_react5.useRef)(null);
  const request = (action2, body = {}) => api(action2, body, pending.current?.signal);
  async function action(fn) {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (e) {
      if (!controller.signal.aborted) setError(e?.message ?? String(e));
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }
  const refresh = () => action(async () => setData(await request("snapshot")));
  (0, import_react5.useEffect)(() => {
    refresh();
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, []);
  (0, import_react5.useEffect)(() => {
    root.current?.scrollTo({ top: 0 });
  }, [page?.type, !!draft, error, discard]);
  const back = () => {
    setPage(null);
    setDraft(null);
    setDiscard(false);
    setError("");
    setNotice("");
  };
  const open = (mode, id) => {
    back();
    setDraft({ mode, id, initial: JSON.stringify(mode), revision: data.revision, baseRev: data.records.find((r) => r.id === id)?.rev });
  };
  const cancel = () => JSON.stringify(draft.mode) === draft.initial ? back() : setDiscard(true);
  const mutate = (type, body) => action(async () => {
    const result = await request(type, { revision: draft?.revision ?? data.revision, ...body });
    back();
    setQuery("");
    setData(null);
    setNotice((type === "delete" ? t("已删除。", "Deleted.") : t("已保存。启用的模式可在新会话中选择。", "Saved. Choose an enabled mode in a new session.")) + (result.notified ? "" : t(" 若列表未更新，请刷新页面。", " Refresh the page if the list did not update.")));
    setData(await request("snapshot"));
  });
  const saveDefault = (presetId) => action(async () => {
    const revision = data.newSessionDefaults.global.revision;
    await request("setDefault", { scope: "global", presetId, revision });
    setNotice(t("默认模式已保存。下次新建会话时生效。", "Default saved. It applies when you create a new session."));
    setData(await request("snapshot"));
  });
  const importFile = (e) => {
    const selected = e.target.files?.[0];
    e.target.value = "";
    if (selected) action(async () => {
      if (selected.size > 5e5) throw new Error(t("文件超过 500 KB。", "File exceeds 500 KB."));
      open(await request("import", { json: await selected.text() }));
      setNotice(t("已作为停用草稿导入。请检查提示词、工具和技能，确认后再启用。", "Imported as a disabled draft. Review the prompt, tools and skills before enabling."));
    });
  };
  const rows = data?.records.filter((r) => (r.mode.name + " " + r.mode.description).toLowerCase().includes(query.toLowerCase()));
  return /* @__PURE__ */ import_react5.default.createElement(UI.Provider, { value: { t, zh, request, action, refresh, data } }, /* @__PURE__ */ import_react5.default.createElement("section", { ref: root, className: "dsh-ms", "aria-busy": busy }, /* @__PURE__ */ import_react5.default.createElement("style", null, studio_default), /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-wrap" }, /* @__PURE__ */ import_react5.default.createElement("header", { className: "ms-row" }, /* @__PURE__ */ import_react5.default.createElement(Mark, { size: 23 }), /* @__PURE__ */ import_react5.default.createElement("h2", null, t("模式工坊", "Mode studio")), /* @__PURE__ */ import_react5.default.createElement("span", { className: "ms-grow" }), !page && /* @__PURE__ */ import_react5.default.createElement(Button, { disabled: busy, onClick: refresh }, t("刷新", "Refresh"))), busy && /* @__PURE__ */ import_react5.default.createElement("progress", { "aria-label": t("处理中", "Working") }), error && /* @__PURE__ */ import_react5.default.createElement("div", { role: "alert", className: "ms-error" }, error), notice && /* @__PURE__ */ import_react5.default.createElement("div", { role: "status", className: "ms-success" }, notice), data && /* @__PURE__ */ import_react5.default.createElement("fieldset", { disabled: busy, className: "ms-body" }, /* @__PURE__ */ import_react5.default.createElement(Notes, { messages: data.notices }), discard && /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-confirm" }, /* @__PURE__ */ import_react5.default.createElement("strong", null, t("放弃尚未保存的更改？", "Discard unsaved changes?")), /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: () => setDiscard(false) }, t("继续编辑", "Keep editing")), /* @__PURE__ */ import_react5.default.createElement(Button, { kind: "danger", onClick: back }, t("放弃", "Discard")))), draft ? /* @__PURE__ */ import_react5.default.createElement("fieldset", { disabled: discard, className: "ms-body" }, /* @__PURE__ */ import_react5.default.createElement(Editor, { draft, setDraft, cancel, submit: () => mutate("save", { id: draft.id, mode: draft.mode }) })) : page?.type === "templates" ? /* @__PURE__ */ import_react5.default.createElement(import_react5.default.Fragment, null, /* @__PURE__ */ import_react5.default.createElement("div", null, /* @__PURE__ */ import_react5.default.createElement(Button, { kind: "link", onClick: back }, t("← 我的模式", "← My modes"))), /* @__PURE__ */ import_react5.default.createElement(Templates, { open })) : page ? /* @__PURE__ */ import_react5.default.createElement(Detail, { page, back, open, mutate }) : /* @__PURE__ */ import_react5.default.createElement(import_react5.default.Fragment, null, /* @__PURE__ */ import_react5.default.createElement(GlobalDefault, { save: saveDefault }), /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-actions" }, /* @__PURE__ */ import_react5.default.createElement(Button, { kind: "primary", onClick: () => open(makeMode()) }, t("＋ 新建模式", "+ New mode")), /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: () => setPage({ type: "templates" }) }, t("模板库", "Templates")), /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: () => file.current?.click() }, t("导入 JSON", "Import JSON")), /* @__PURE__ */ import_react5.default.createElement("input", { type: "file", accept: ".json,application/json", hidden: true, ref: file, onChange: importFile })), !!data.records.length && /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-row" }, /* @__PURE__ */ import_react5.default.createElement("strong", null, t("我的模式", "My modes"), " · ", data.records.length), /* @__PURE__ */ import_react5.default.createElement("input", { className: "ms-find", type: "search", placeholder: t("搜索模式", "Search modes"), value: query, onChange: (e) => setQuery(e.target.value) })), !data.records.length && /* @__PURE__ */ import_react5.default.createElement("div", { className: "ms-empty" }, /* @__PURE__ */ import_react5.default.createElement(Mark, { size: 32 }), /* @__PURE__ */ import_react5.default.createElement("h3", null, t("从一个模板开始", "Start with a template")), /* @__PURE__ */ import_react5.default.createElement("p", null, t("选择自由聊天、深度研究等模板，或从本机内置模式创建副本。", "Choose chat, research and more, or make an editable copy of a built-in mode.")), /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: () => setPage({ type: "templates" }) }, t("浏览模板 →", "Browse templates →"))), !!data.records.length && !rows.length && /* @__PURE__ */ import_react5.default.createElement("small", null, t("没有匹配的模式。", "No matches.")), rows.map((row) => /* @__PURE__ */ import_react5.default.createElement(Card, { key: row.id + row.rev, row, open, show: setPage, mutate })))), !data && !busy && /* @__PURE__ */ import_react5.default.createElement(Button, { onClick: refresh }, t("重新读取", "Retry")))));
}
var plugin_default = {
  inject: ["slots", "locale"],
  apply(ctx) {
    const id = "dsh-mode-studio";
    const memory = { draft: null };
    const label = () => ctx.locale.getLocale().active.startsWith("zh") ? "模式工坊" : "Mode studio";
    ctx.slots.inject("settings.section", () => ctx.slots.register({ name: "settings.section", id, order: 21, label }, () => /* @__PURE__ */ import_react5.default.createElement(Studio, { ctx, memory })));
    ctx.slots.inject("settings.section.icon", () => ctx.slots.register({ name: "settings.section.icon", id }, Mark));
    ctx.inject(["contextMenus"], registerWorkspaceDefaultMenu);
  }
};
return module.exports.default;}});
