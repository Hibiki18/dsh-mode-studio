import React, { useEffect, useId, useRef, useState } from 'react'
import { allowed, builtins, estimate, normalize, render, warnings } from '../model.js'
import { Button, Switch, Tabs, Notes, TextBlock, Summary, useUI, saveFile } from './shared.jsx'

function Prompt({ m, patch }) {
  const { t } = useUI()
  const main = useRef(null), before = useRef(null), target = useRef('prompt')
  function insert(key) {
    const field = target.current
    const area = field === 'prompt' ? main.current : before.current
    const text = `{{${key}}}`, start = area.selectionStart
    patch({ [field]: m[field].slice(0,start) + text + m[field].slice(area.selectionEnd) })
    requestAnimationFrame(() => { area.focus(); area.setSelectionRange(start + text.length, start + text.length) })
  }
  return <>
    <div className="ms-actions">{[['replace',t('完整替换','Replace')],['append',t('继承并追加','Inherit and append')]].map(([id,label]) =>
      <label className="ms-radio" key={id}><input type="radio" name="ms-strategy" checked={m.strategy === id} onChange={() => patch({ strategy:id })}/>{label}</label>)}</div>
    <small>{m.strategy === 'replace' ? t('替换 DSH 常规提示词段。工具定义、必需上下文及服务商规则不受此设置影响。','Replace normal DSH prompt sections, not tool schemas, mandatory context or provider policies.') : t('保留宿主身份和工具指导。前置文本在常规指导之前，正文在其后。','Keep host identity and tool guidance. The prefix precedes regular instructions; the main text follows them.')}</small>
    <label className="ms-field">{t('前置文本（可选）','Prefix (optional)')}<textarea rows={2} ref={before} maxLength={16384} value={m.prefix} onFocus={() => target.current = 'prefix'} onChange={e => patch({prefix:e.target.value})}/></label>
    <label className="ms-field">{t('系统提示词','System prompt')}<textarea rows={8} ref={main} maxLength={65536} value={m.prompt} onFocus={() => target.current = 'prompt'} onChange={e => patch({prompt:e.target.value})}/></label>
    <small>{m.prompt.length + m.prefix.length} {t('字符 · 点击变量插入光标位置；使用 \\{{name}} 保留原文。','characters · Insert a variable at the cursor. Escape with \\{{name}}.')}</small>
    <div className="ms-actions ms-vars">{[...builtins, ...m.variables.map(v => v.name).filter(Boolean)].map((key,i) => <Button key={i} onClick={() => insert(key)}>{`{{${key}}}`}</Button>)}</div>
    <h3>{t('自定义变量','Custom variables')}</h3>
    <small>{t('变量仅用于这个模式，值不会递归展开。请勿填写密钥，导出及历史版本会保留这些值。','Variables are local to this mode and are not expanded recursively. Exports and versions contain their values. Do not enter secrets.')}</small>
    {m.variables.map((v,i) => {
      const edit = x => patch({variables:m.variables.map((a,j) => i === j ? {...a,...x} : a)})
      return <div className="ms-var" key={i}>
        <input aria-label={t('变量名','Variable')} placeholder="style" maxLength={48} value={v.name} onChange={e => edit({name:e.target.value})}/>
        <textarea aria-label={t('变量值','Value')} rows={1} maxLength={8192} placeholder={t('变量值','Value')} value={v.value} onChange={e => edit({value:e.target.value})}/>
        <Button onClick={() => patch({ variables:m.variables.filter((_,j) => j!==i) })}>{t('移除','Remove')}</Button>
      </div>
    })}
    <div><Button disabled={m.variables.length >= 64} onClick={() => patch({variables:[...m.variables,{name:'',value:''}]})}>{t('＋ 添加变量','+ Variable')}</Button></div>
  </>
}

function Tools({ m, patch }) {
  const { data, t, zh, refresh } = useUI()
  const [query,setQuery] = useState(''), [filter,setFilter] = useState('all'), [extra,setExtra] = useState('')
  const groups = { web:t('网络','Web'), files:t('文件','Files'), shell:t('终端','Shell'), jobs:t('后台任务','Jobs'),
    schedule:t('定时任务','Schedules'), goals:t('目标','Goals'), agents:t('多智能体','Agents'), planning:t('计划','Planning'),
    utility:t('实用工具','Utilities'), system:t('系统','System'), office:t('文档','Office'), plugin:t('第三方插件','Other plugins'), mcp:'MCP' }
  const all = [...data.tools, ...m.tools.filter(n => !data.tools.some(t => t.name === n)).map(name => ({ name, group:'other', source:'plugin', risk:true }))]
  const matches = all.filter(x => (filter === 'all' || (filter === 'selected' ? m.tools.includes(x.name) : x.source === filter)) &&
    [x.name,x.zh,x.en].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const add = names => patch({tools:[...new Set([...m.tools,...names])]})
  const remove = names => patch({tools:m.tools.filter(n=>!names.includes(n))})
  return <>
    <div className="ms-actions"><input className="ms-grow" type="search" placeholder={t('按名称或说明搜索','Search tools')} value={query} onChange={e => setQuery(e.target.value)}/>
      <Button onClick={refresh}>{t('刷新目录','Refresh')}</Button><Button onClick={() => patch({tools:[]})}>{t('清空选择','Clear all')}</Button></div>
    <Tabs items={[[ 'all',t('全部','All')], ['selected',`${t('已选','Selected')} ${m.tools.length}`], ['native',t('原生','Native')], ['plugin',t('插件','Plugins')], ['mcp','MCP']]} current={filter} select={setFilter}/>
    {filter==='mcp' && <>
      <small>{t('已配置的服务器 · 仅管理此模式可调用的工具，不改变全局连接。','Configured servers · Tool access for this mode only. Global connections are unchanged.')}</small>
      {data.servers.map(server=>{
        const prefix=`mcp__${server.name}__`
        const subset=m.tools.filter(n=>n.startsWith(prefix))
        return <div className="ms-row" key={server.name}><span>{server.name} · {server.state} · {subset.length} {t('已选','selected')}</span>
          <div className="ms-actions"><Button onClick={()=>setQuery(prefix)}>{t('筛选','Filter')}</Button><Button disabled={!subset.length} onClick={()=>remove(subset)}>{t('取消此服务器','Clear server')}</Button></div></div>
      })}
      {!data.servers.length && <small>{t('当前没有受管服务器。其他插件提供的 MCP 工具仍可按名称选择。','No managed servers. Standalone MCP tools may still be available.')}</small>}
    </>}
    <small>{t('只开放勾选的名称。标有「需留意」的工具可能修改数据、访问外部服务或执行代码。技能工具在「技能」中单独设置。','Only checked names are allowed. Review marked tools for data changes, external services or code execution. Configure the skill tool under Skills.')}</small>
    {!matches.length && <small>{t('没有匹配的工具。','No matching tools.')}</small>}
    {[...new Set(matches.map(x => x.group))].map(group => {
      const items = matches.filter(x => x.group === group), names = items.map(x => x.name)
      return <section key={group} className="ms-group">
        <div className="ms-row"><strong>{groups[group] || t('待发现','Not yet discovered')} · {names.filter(n => m.tools.includes(n)).length}/{names.length}</strong>
          <div className="ms-actions"><Button kind="link" onClick={()=>add(items.filter(x=>!x.unavailable && !x.risk).map(x=>x.name))} disabled={!items.some(x=>!x.unavailable && !x.risk && !m.tools.includes(x.name))}>{t('选中常规项','Add unmarked')}</Button>
          <Button kind="link" onClick={() => remove(names)}>{t('取消本组','Clear group')}</Button></div></div>
        <div className="ms-choices">{items.map(x => <label className="ms-choice" key={x.name}>
          <input type="checkbox" checked={m.tools.includes(x.name)} onChange={e => e.target.checked ? add([x.name]) : remove([x.name])}/>
          <span><b>{(zh ? x.zh : x.en) || t('手动添加','Manually added')}</b>{x.risk && <em>{t('需留意','Review')}</em>}<code>{x.name}</code>{x.unavailable && <small>{x.unavailable}</small>}</span>
        </label>)}</div>
      </section>
    })}
    <h3>{t('按名称添加动态工具','Allow a dynamic tool by name')}</h3>
    <small>{t('仅填写受信任的完整注册名。按需 MCP 还需选中对应的 load_tools；此处不会创建或连接服务器。','Use the exact trusted tool name. For on-demand MCP also select its load_tools. This does not create or connect servers.')}</small>
    <div className="ms-actions"><input className="ms-grow" aria-label={t('工具名称','Tool name')} value={extra} placeholder="mcp__server__tool" onChange={e=>setExtra(e.target.value)}/>
      <Button disabled={!extra.trim() || extra.trim() === 'skill'} onClick={()=>{add([extra.trim()]); setExtra(''); setQuery(''); setFilter('selected')}}>{t('加入白名单','Allow name')}</Button></div>
  </>
}

function Skills({ m, patch }) {
  const {data,t,refresh} = useUI()
  const [input,setInput] = useState('')
  const all = m.skills === '*'
  const selected = all ? [] : m.skills
  const choices = [...data.skills, ...selected.filter(n => !data.skills.some(x => x.name === n)).map(name => ({ name }))]
  return <>
    <Switch title={t('允许全部技能','Allow all skills')} value={all} change={v => patch({skills:v?'*':[]})}
      detail={t('包括以后新增的技能。关闭后请重新按名称选择。','Includes future skills. Turning this off clears the selection.')}/>
    <small>{t('不选技能则不开放 skill 工具。此目录不读取项目文件，项目技能可按名称添加。宿主的斜杠菜单可能仍列出未选技能。','No selection disables the skill tool. Add workspace skills by name. Host slash suggestions may still list unselected skills.')}</small>
    <div className="ms-actions"><Button onClick={refresh}>{t('刷新技能','Refresh skills')}</Button>
      <Button disabled={all} onClick={()=>patch({skills:[]})}>{t('清空选择','Clear')}</Button></div>
    <div className="ms-group">{choices.map(x => <label className="ms-choice" key={x.name}>
      <input type="checkbox" checked={all || selected.includes(x.name)} disabled={all} onChange={e=>patch({skills:e.target.checked?[...selected,x.name]:selected.filter(n=>n!==x.name)})}/>
      <span><b>{x.name}</b><small>{x.description || t('当前宿主未发现此名称','Not found in the host catalog')}</small></span>
    </label>)}</div>
    {!all && <div className="ms-actions"><input className="ms-grow" placeholder={t('工作区技能名','Workspace skill name')} value={input} onChange={e=>setInput(e.target.value)}/>
      <Button disabled={!input.trim() || selected.includes(input.trim())} onClick={()=>{patch({skills:[...selected,input.trim()]});setInput('')}}>{t('添加技能','Add skill')}</Button></div>}
  </>
}

function Context({ m, patch }) {
  const { t } = useUI()
  const rows = [
    ['identity',t('DSH 运行环境身份','DSH identity'),t('说明宿主，不改变模型身份。继承策略已包含宿主默认身份。','Identify the host, not the model. Inherited prompts already include the host identity.')],
    ['model',t('当前模型','Current model')], ['mode',t('模式名称','Mode name')], ['platform',t('操作系统','Operating system')],
    ['time',t('时间与时区','Clock and time zone'),t('由 DSH 在会话步骤中提供，不重复写入静态提示词。','Provided by the host at step time, separately from the prompt.')],
    ['runtime',t('宿主运行上下文','Host runtime context'),t('包含工作目录和可选环境信息；必需的安全提示始终由宿主决定。','Includes the working directory and optional runtime details. The host controls mandatory notices.')],
    ['cwd',t('工作目录','Working directory')], ['project',t('项目指令','Project instructions'),t('启用时同时打开宿主运行上下文，加载工作区约定。','Also enables host runtime context and reads workspace guidance.')],
    ['compact',t('自动压缩上下文','Automatic compaction')], ['manual',t('手动 /compact','Manual /compact')],
  ]
  function change(key,v) {
    const c = {...m.context,[key]:v}
    if (key === 'project' && v) c.runtime = c.cwd = true
    if (key === 'runtime') { c.cwd = v; if (!v) c.project = false }
    if (key === 'compact' && !v) c.manual = false
    patch({context:c})
  }
  return <div className="ms-group">{rows.map(([id,title,detail])=><Switch key={id} title={title} detail={detail} value={m.context[id]}
    disabled={(id==='cwd' && m.context.runtime) || (id==='manual' && !m.context.compact)} change={v=>change(id,v)}/>)}</div>
}

export function RealPreview({ value }) {
  const { t } = useUI()
  return <>
    <h3>{t('宿主组装结果','Assembled by DSH')}</h3>
    <small>{value.provider} / {value.model} · {t('提示词','Prompt')} ≈ {value.tokens} tokens · {t('工具定义','Tools')} ≈ {value.toolTokens} tokens</small>
    <TextBlock text={value.text}/>
    <small>{t('预设级快照，不发送模型请求。会话、时间、实际模型路由和动态工具可能改变最终请求；Token 为估算。','Preset snapshot, no model request. Session, time, routing and dynamic tools can change the final request. Token counts are estimates.')}</small>
    <strong>{t('当前可见工具','Visible tools')} · {value.tools.length}</strong><code>{value.tools.join(', ') || '—'}</code>
    {!!value.missing.length && <Notes messages={[t('预设阶段尚未提供（联网等工具可能在会话内加载），请核对依赖：','Not yet present. Some tools such as web load in a session; check dependencies: ') + value.missing.join(', ')]}/>}
    <details><summary>{t('系统段与上下文来源','Section and context sources')}</summary><TextBlock text={[...value.sections,...value.contexts].join('\n')}/></details>
  </>
}

export function Editor({ draft, setDraft, submit, cancel }) {
  const { data, t, action, request } = useUI()
  const [tab,setTab] = useState('basic')
  const [model,setModel] = useState(data.defaults.model)
  const [confirm,setConfirm] = useState(false)
  const [actual,setActual] = useState(null)
  const confirmBox = useRef(null), problemId=useId()
  const focusReview = () => {
    confirmBox.current?.focus({preventScroll:true})
    confirmBox.current?.scrollIntoView({block:'start'})
  }
  useEffect(()=>{ if(confirm) focusReview() },[confirm])
  const review=()=>{ if(confirm) return focusReview(); setTab('preview');setConfirm(true) }
  const m = draft.mode
  const patch = value => { setDraft({...draft,mode:{ ...m,...value }}); setConfirm(false); setActual(null) }
  const tabs = [['basic',t('基本信息','Details')],['prompt',t('提示词','Prompt')],['tools',t('工具','Tools')],['skills',t('技能','Skills')],['context',t('上下文','Context')],['preview',t('预览与诊断','Preview')]]
  let problem = '', normalized=m
  try { normalized=normalize(m) } catch (e) { problem = e.message }
  const issues = warnings(normalized,data.tools,data.skills)
  const text = render(normalized,{ ...data.defaults, model })
  const preview = [text.before,text.after].filter(Boolean).join(m.strategy === 'append'?'\n\n⋯ DSH ⋯\n\n':'\n\n')
  if (!problem && data.records.some(r => r.id!==draft.id && r.mode.name.toLowerCase()===m.name.trim().toLowerCase())) problem=t('名称已存在，请在基本信息中修改。','Name already in use. Change it under Details.')
  const invalidName = !m.name.trim() || /名称已存在|Name already/.test(problem)
  const current = draft.id && data.records.find(r=>r.id===draft.id)
  const changed = JSON.stringify(current?.mode)!==JSON.stringify(m)
  const stale = draft.revision !== data.revision
  function rebase(copy) {
    setDraft({...draft, revision:data.revision, id:copy?undefined:draft.id,
      mode:copy ? {...m,name:m.name.slice(0,54)+t(' · 副本',' · copy'),enabled:false} : m})
    setConfirm(false); setTab('basic')
  }
  return <>
    <div className="ms-row"><Button kind="link" onClick={cancel}>{t('← 返回','← Back')}</Button><strong>{draft.id ? t('编辑模式','Edit mode') : t('新建模式','New mode')}</strong>
      <span className="ms-grow"/><Button kind="primary" disabled={!!problem} onClick={review}>{t('保存','Save')}</Button></div>
    <Tabs items={tabs} current={tab} select={v=>{setTab(v);setConfirm(false)}}/>
    {stale && <div className="ms-confirm"><strong>{t('模式库已有新版。当前草稿未覆盖任何变更。','The library changed. This draft has not overwritten anything.')}</strong>
      <div className="ms-actions"><Button onClick={()=>rebase(true)}>{t('另存为副本','Save as a copy')}</Button>
        {(!draft.id || current?.rev===draft.baseRev) && <Button onClick={()=>rebase(false)}>{t('保留草稿并同步修订号','Keep draft and sync revision')}</Button>}</div></div>}
    <div aria-live="polite" id={problemId} hidden={!problem} className="ms-error">{problem}</div>
    {tab==='basic' && <>
      <label className="ms-field">{t('模式名称','Mode name')}<input maxLength={64} value={m.name} aria-invalid={invalidName} aria-describedby={invalidName?problemId:undefined} autoFocus placeholder={t('例如：只读审阅','Example: Read-only review')} onChange={e=>patch({name:e.target.value})}/></label>
      <label className="ms-field">{t('描述','Description')}<textarea rows={3} maxLength={500} value={m.description} onChange={e=>patch({description:e.target.value})}/></label>
      <Switch value={m.enabled} disabled={m.enabled && (current?.isDefault || current?.isWorkspaceDefault)} change={enabled=>patch({enabled})} title={t('启用模式','Enable mode')}
        detail={current?.isDefault || current?.isWorkspaceDefault?t('停用前请先更换对应的默认模式。','Change the assigned default before disabling.') : t('启用后可从原生模式列表选择。停用可能影响历史会话恢复。','Enabled modes appear in the native list. Disabling may prevent past sessions from resuming.')}/>
      <Summary mode={m}/><small>{draft.id || t('首次保存时生成固定 ID，改名不改变 ID。','A stable ID is assigned on first save.')}</small>
    </>}
    {tab==='prompt' && <Prompt m={m} patch={patch}/>}
    {tab==='tools' && <Tools m={m} patch={patch}/>}
    {tab==='skills' && <Skills m={m} patch={patch}/>}
    {tab==='context' && <Context m={m} patch={patch}/>}
    {tab==='preview' && <>
      <div className="ms-row"><strong>{m.name}</strong><Summary mode={m}/></div>
      {confirm && <div className="ms-confirm" tabIndex={-1} ref={confirmBox}><strong>{m.enabled?t('保存并启用此模式？','Save and enable?'):t('保存为停用模式？','Save disabled?')}</strong>
        <small>{t('存入本机 DSH 配置，现有 Agent 保留旧版本。停用或删除可能影响历史会话恢复。','Stored in this profile. Live agents keep their version. Disabling or deleting may prevent resuming sessions.')}</small>
        <code>{allowed(m).join(' · ') || t('无工具','No tools')}</code>
        {!!m.skills.length && <small>{m.skills==='*'?t('包括今后安装的所有技能','All current and future skills'):m.skills.join(' · ')}</small>}
        <Notes messages={issues} warn/>
        <div className="ms-actions"><Button kind="primary" disabled={!!problem || stale} onClick={submit}>{t('确认保存','Confirm save')}</Button><Button onClick={()=>setConfirm(false)}>{t('继续编辑','Keep editing')}</Button></div></div>}
      {!confirm && <Notes messages={issues} warn/>}
      <label className="ms-field">{t('示例模型（仅用于草稿预览）','Example model (draft only)')}<input value={model} onChange={e=>setModel(e.target.value)}/></label>
      <strong>{t('草稿文本','Draft prompt')} · ≈ {estimate(preview)} tokens</strong><TextBlock text={preview}/>
      <small>{t('仅估算自定义文本，不含宿主指导。启用后可查看 DSH 实际组装的预设快照。','Custom text only, excluding host guidance. Enable the mode for the actual DSH preset snapshot.')}</small>
      <div className="ms-actions"><Button disabled={!!problem} onClick={()=>action(async()=>saveFile(m.name,await request('export',{mode:m})))}>{t('导出草稿','Export draft')}</Button>
        {current?.mode.enabled && <Button disabled={changed} onClick={()=>action(async()=>setActual(await request('preview',{id:draft.id,rev:current.rev})))}>{t('查看已保存的实际提示词','Inspect saved prompt')}</Button>}</div>
      {actual && <RealPreview value={actual}/>}
    </>}
    {problem && (tab==='tools'||tab==='skills') && <Notes warn messages={[problem]}/>}
    {!confirm && <div className="ms-actions ms-end"><Button onClick={cancel}>{t('取消','Cancel')}</Button><Button kind="primary" disabled={!!problem} onClick={review}>{t('检查并保存','Review and save')}</Button></div>}
  </>
}
