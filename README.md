# 模式工坊 · Mode Studio

在 DeepSeek Harness 里为不同任务创建自己的 Agent 模式。可以从模板开始，分别设置系统提示词、工具、技能和上下文，保存后在新会话中选用。

## 安装

适用于 **DeepSeek Harness Desktop 0.4（从 0.4.0-rc.1 起）**，保留对 0.3 系列（从 0.3.0-rc.3 起）的支持。在桌面端或已登录的本机 Web 页面使用。

从旧版升级时，更新原插件目录后完全退出并重新打开 DSH，无需重新导入模式。模式 ID、历史版本和工作区默认设置沿用原配置。DSH 0.4 移除了原生 `workflow` 工具，工坊会在运行时跳过它并显示提示，保留旧配置中的工具选择。

1. 克隆本仓库，或从 GitHub 的 **Code → Download ZIP** 下载并解压。插件目录中已包含构建好的 `client.js`，可以直接安装。
2. 在 DSH 中打开 **插件 → 添加插件**，选择含有 `package.json` 的本地插件目录并启用。已有 `dsh-mode-studio-*.tgz` 安装包时，也可以解压后选择里面的 `package` 目录。
3. 打开 **设置 → 模式工坊**。如果设置页或新会话的模式列表尚未更新，刷新 DSH 页面。

## 创建第一个模式

1. 点击 **新建模式**，或在 **模板库** 中选择自由聊天、深度研究、只读审阅、文学创作、双语翻译。也可以从本机内置模式生成可编辑副本。转换会保留能识别的提示词、工具和上下文，并将 PTC、常驻终端等能力转换为工坊支持的原生工具配置。内置模式的副本默认停用。
2. 填写名称并启用模式。按需调整 **提示词**、**工具**、**技能**和**上下文**，再检查草稿并确认保存。
3. 在新会话中选择此模式，或在模式工坊中把它设为默认。
4. 在已启用的模式上打开 **实际预览**，查看默认模型下 DSH 组装的系统提示词和预设工具。预览无需调用模型。会话运行时可能加入时间、技能、联网或按需 MCP 等动态信息，显示的 Token 数为估算值。

## 设置新会话默认模式

全局默认在 **设置 → 模式工坊 → 新会话默认模式** 设置。工作区默认在左侧工作区名称旁的 **… → 工作区默认模式** 设置。两处均可选择当前可用的内置模式或已启用的自定义模式。

- **全局默认模式**与 DSH 的原生 Agent 预设设置共用同一项。点击 **恢复 DSH 默认** 可撤销手动设置。
- **工作区默认模式**单独为每个工作区保存。选择 **继承全局默认模式** 可清除该工作区的覆盖设置。
- 新建会话时，先使用显式指定的模式，再使用可用的工作区默认模式，最后使用全局默认模式。已开始的会话继续使用会话中记录的模式。
- 停用或删除自定义模式前，请先更换使用它的全局和工作区默认设置。

## 配置提示词、工具与技能

- **提示词**支持完整替换或继承并追加。内置变量包括 `{{model}}`、`{{provider}}`、`{{mode_name}}`、`{{mode_description}}`、`{{tools}}`、`{{platform}}`、`{{date}}`、`{{time}}`、`{{timezone}}`。也可以定义 `{{style}}` 等自定义变量。写成 `\{{name}}` 会保留字面文本，变量值按原文插入，日期和时间采用宿主时区。请将 API Key 等凭据保存在 DSH 对应的服务配置中。
- **工具**按名称开放，`skill` 工具由技能配置单独控制。使用第三方工具前，先在 DSH 安装所需插件或配置 MCP 连接。对于按需 MCP，同时选择对应的 `load_tools` 入口和目标工具全名。终端、代码执行、子代理和外部插件可以有自己的读写能力，调用时仍受 DSH 的沙箱和授权约束。
- **技能**可以按名称选择。存在同名技能时，按 DSH 的优先级解析。DSH 的斜杠菜单可能仍显示未选技能，此模式会拒绝从技能工具或斜杠指令加载这些技能。
- **上下文**可以按需纳入运行环境、工作目录、时间、项目指引，也可以配置上下文压缩。

## 备份、恢复与旧会话

- 在模式的 **更多** 菜单中可以导出单个模式的 JSON 配置。导入可信的 JSON 后会得到一份停用草稿，检查配置后再启用。导入时会分配新 ID，导出文件只包含配置。
- **版本**保留最近 15 个历史版本。恢复旧配置会保留模式 ID，并新增一个版本。模式和历史保存在本机用户配置中，合计上限为 6 MiB。
- 已运行的 Agent 保留启动时的配置。重启 DSH 后，旧会话会按原 ID 加载当前配置。停用、删除模式或卸载工坊可能导致旧会话无法继续。需要继续使用旧会话时，请保留原模式及启用状态。已开始的会话使用创建时选定的模式 ID。

## 本地开发

使用 Node.js 24。在仓库根目录执行以下命令。`npm pack` 会生成可分发的 `dsh-mode-studio-*.tgz`。

```sh
npm install --ignore-scripts
npm run build
npm test
npm pack
```

`npm run build` 用 esbuild 将 `ui/` 构建为 `client.js`。依赖 DSH 原生模块的集成测试需要用桌面端的 Electron Node 运行时运行。

## English quick start

Mode Studio lets you create local Agent modes for DeepSeek Harness Desktop 0.4 (from 0.4.0-rc.1) and 0.3 (from 0.3.0-rc.3). Clone or download this repository and add the folder containing `package.json` in **Plugins → Add plugin**. The front-end bundle is included.

To upgrade, update the linked folder and restart DSH. Mode IDs, history, and workspace defaults are preserved. On DSH 0.4, Mode Studio skips the retired native `workflow` tool and keeps the original selection in saved modes.

Open **Settings → Mode Studio**, start from a template or create a mode, then review its prompt, tools, skills, and context. Save it as enabled and select it in a new session. You can preview the assembled prompt, export a mode as JSON, or restore a previous revision. Keep a mode enabled while existing sessions still depend on it to resume.

Choose a global mode under **New session defaults**. For a workspace override, open **… → Workspace default mode** next to its name in the sidebar. A new session uses its workspace's available default or the global default. An explicitly selected mode takes precedence.
