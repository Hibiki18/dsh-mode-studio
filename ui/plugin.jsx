import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { UI, Button, Mark, Notes, Summary, TextBlock, api, saveFile, useUI } from './shared.jsx'
import { Templates } from './templates.jsx'
import { Editor, RealPreview } from './editor.jsx'
import { GlobalDefault, registerWorkspaceDefaultMenu } from './defaults.jsx'
import { makeMode, warnings } from '../model.js'
import css from './studio.css'

function Card({ row, open, show, mutate }) {
  const { t, action, request } = useUI()
  const [choice, setChoice] = useState(null)
  const { mode, id, broken, isDefault, isWorkspaceDefault } = row
  const usedAsDefault = isDefault || isWorkspaceDefault
  const defaultLabel = isDefault && isWorkspaceDefault ? t('全局及工作区默认','Global and workspace default') :
    isDefault ? t('全局默认','Global default') : t('工作区默认','Workspace default')
  const status = broken ? t('加载失败','Error') : !mode.enabled ? t('已停用','Disabled') : usedAsDefault ? defaultLabel : t('已启用','Enabled')
  const enter = type => action(async () => show({ type, row, value: await request(type,{id,rev:row.rev}) }))
  return <article className="ms-card">
    <div className="ms-row"><h3>{mode.name}</h3><span className={'ms-status '+(broken?'bad':mode.enabled?'good':'')}>{status}</span></div>
    {mode.description && <p>{mode.description}</p>}
    <Summary mode={mode}/>
    {broken && <Notes warn messages={[broken]}/>}
    {!!row.warnings.length && <details><summary>{t('依赖与注意事项','Dependencies and notices')} · {row.warnings.length}</summary><Notes messages={row.warnings} warn /></details>}
    <div className="ms-actions">
      <Button onClick={()=>open(mode, id)}>{t('编辑','Edit')}</Button>
      <Button onClick={()=>open({...mode, name:(mode.name.slice(0,54)+t(' · 副本',' · copy')),enabled:false})}>{t('复制','Duplicate')}</Button>
      {mode.enabled && !broken && <Button onClick={()=>enter('preview')}>{t('实际预览','Preview')}</Button>}
      <Button onClick={()=>show({type:'history',row})}>{t('版本','Versions')} · {row.history.length+1}</Button>
      <Button onClick={()=>setChoice(choice?null:'more')} aria-expanded={!!choice}>{choice?t('收起','Less'):t('更多','More')}</Button>
    </div>
    {choice==='more' && <div className="ms-actions">
      <Button onClick={()=>enter('config')}>{t('查看配置','Configuration')}</Button>
      <Button onClick={()=>action(async()=>saveFile(mode.name,await request('export',{id})))}>{t('导出 JSON','Export JSON')}</Button>
      <Button disabled={usedAsDefault && mode.enabled} onClick={()=>setChoice('toggle')}>{mode.enabled?t('停用','Disable'):t('启用','Enable')}</Button>
      <Button disabled={usedAsDefault} kind="danger" onClick={()=>setChoice('delete')}>{t('删除','Delete')}</Button>
      {usedAsDefault && <small>{t('停用或删除前，请先更换对应的默认模式。','Change the assigned default before disabling or deleting this mode.')}</small>}
    </div>}
    {(choice==='delete'||choice==='toggle') && <div className="ms-confirm">
      {choice==='delete'||mode.enabled ? <Notes warn messages={[choice==='delete' ? t('永久删除模式及所有版本，无法撤销。','Permanently delete this mode and every version.') : t('停用后不再注册此模式。','This mode will be unregistered.'),t('历史会话可能无法恢复。建议先导出备份，导入副本不会复用原 ID。','Past sessions may not resume. Export a backup first. Imported copies use a different ID.')]}/> : <><strong>{t('启用此模式和以下能力？','Enable this mode with these capabilities?')}</strong><TextBlock text={JSON.stringify({ tools:mode.tools, skills:mode.skills, context:mode.context },null,2)}/></>}
      {choice==='toggle' && !mode.enabled && <Notes warn messages={row.warnings}/>}
      <div className="ms-actions"><Button kind={choice==='delete'?'danger':'primary'} disabled={usedAsDefault && (choice==='delete' || mode.enabled)}
        onClick={()=>mutate(choice,{ id,enabled:!mode.enabled })}>{choice==='delete'?t('确认删除','Delete permanently'):t('确认切换','Confirm change')}</Button>
        <Button onClick={()=>setChoice(null)}>{t('取消','Cancel')}</Button></div>
    </div>}
    <small className="ms-id">{id} · v{row.rev}</small>
  </article>
}

function Detail({ page, back, mutate, open }) {
  const { t, request, action, data } = useUI()
  const { type, value, row } = page
  const [version, setVersion] = useState(null)
  return <>
    <div className="ms-row"><Button kind="link" onClick={back}>{t('← 我的模式','← My modes')}</Button><h3>{row.mode.name}</h3></div>
    {type==='preview' && <RealPreview value={value}/>}
    {type==='config' && <><small>{t('只读 · 启用时为注册表声明，停用时为预计生成的插件行。','Read-only. Registered definition if enabled, generated rows otherwise.')}</small><TextBlock text={value.text}/></>}
    {type==='history' && <>
      <small>{t('保留最近 15 个历史版本。恢复会创建新版本，不改模式 ID。','Up to 15 previous versions. Restoring creates a new version with the same mode ID.')}</small>
      <div className="ms-group">{[row,...row.history].map(v=><div key={v.rev} className="ms-setting">
        <div><strong>v{v.rev} · {v.name ?? row.mode.name} {row.rev===v.rev && t('（当前）','(Current)')}</strong><small>{new Date(v.at).toLocaleString()}</small></div>
        <Button aria-pressed={version?.rev===v.rev} onClick={()=>action(async()=>setVersion(await request('version',{id:row.id,rev:v.rev})))}>{t('查看','View')}</Button>
      </div>)}</div>
      {version && <><strong>v{version.rev} · {version.mode.name}</strong><Summary mode={version.mode}/><TextBlock text={JSON.stringify(version.mode,null,2)}/>
        <Notes warn messages={[...warnings(version.mode,data.tools,data.skills), ...(!version.mode.enabled?[t('此版本处于停用状态。恢复后旧会话可能无法继续。','This version is disabled. Restoring it may prevent sessions from resuming.')]:[])]}/>
        <div className="ms-actions"><Button onClick={()=>open({...version.mode, name:version.mode.name.slice(0,46)+' · v'+version.rev,enabled:false})}>{t('复制为新模式','Copy to new mode')}</Button>
          {version.rev!==row.rev && <Button kind="primary" onClick={()=>mutate('restore',{id:row.id,rev:version.rev})}>{t('确认恢复全部配置到','Restore all settings to')} v{version.rev}</Button>}</div>
        <small>{t('包括工具选择和启用状态；现有 Agent 保留原版本。','Includes tool selection and enabled state. Live agents keep their current version.')}</small></>}
    </>}
  </>
}

function Studio({ ctx, memory }) {
  const lang = useSyncExternalStore(fn=>ctx.locale.subscribe(fn),()=>ctx.locale.getSnapshot()).active
  const zh = lang.startsWith('zh'), t = (a,b)=>zh?a:b
  const [data,setData]=useState(null), [page,setPage]=useState(null), [draft,updateDraft]=useState(()=>memory.draft)
  const setDraft = next => { memory.draft=next; updateDraft(next) }
  const [busy,setBusy]=useState(false), [error,setError]=useState(''), [notice,setNotice]=useState('')
  const [discard,setDiscard]=useState(false), [query,setQuery]=useState('')
  const pending=useRef(null), file=useRef(null), root=useRef(null)
  const request=(action,body={})=>api(action,body,pending.current?.signal)
  async function action(fn) {
    if(pending.current) return
    const controller = new AbortController()
    pending.current=controller
    setBusy(true); setError(''); setNotice('')
    try { await fn() } catch(e) { if(!controller.signal.aborted) setError(e?.message ?? String(e)) }
    finally { if(pending.current===controller){pending.current=null;setBusy(false)} }
  }
  const refresh=()=>action(async()=>setData(await request('snapshot')))
  useEffect(()=>{ refresh(); return ()=>{pending.current?.abort();pending.current=null} },[])
  useEffect(()=>{root.current?.scrollTo({top:0})},[page?.type,!!draft,error,discard])
  const back=()=>{setPage(null);setDraft(null);setDiscard(false);setError('');setNotice('')}
  const open=(mode,id)=>{back();setDraft({ mode, id, initial:JSON.stringify(mode), revision:data.revision, baseRev:data.records.find(r=>r.id===id)?.rev })}
  const cancel=()=>JSON.stringify(draft.mode)===draft.initial ? back() : setDiscard(true)
  const mutate=(type,body)=>action(async()=>{
    const result=await request(type,{revision:draft?.revision ?? data.revision,...body})
    back();setQuery('');setData(null)
    setNotice((type==='delete'?t('已删除。','Deleted.'):t('已保存。启用的模式可在新会话中选择。','Saved. Choose an enabled mode in a new session.'))+
      (result.notified?'':t(' 若列表未更新，请刷新页面。',' Refresh the page if the list did not update.')))
    setData(await request('snapshot'))
  })
  const saveDefault=presetId=>action(async()=>{
    const revision = data.newSessionDefaults.global.revision
    await request('setDefault',{scope:'global',presetId,revision})
    setNotice(t('默认模式已保存。下次新建会话时生效。','Default saved. It applies when you create a new session.'))
    setData(await request('snapshot'))
  })
  const importFile=e=>{
    const selected=e.target.files?.[0];e.target.value=''
    if(selected) action(async()=>{
      if(selected.size>500000) throw new Error(t('文件超过 500 KB。','File exceeds 500 KB.'))
      open(await request('import',{json:await selected.text()}))
      setNotice(t('已作为停用草稿导入。请检查提示词、工具和技能，确认后再启用。','Imported as a disabled draft. Review the prompt, tools and skills before enabling.'))
    })
  }
  const rows=data?.records.filter(r=>(r.mode.name+' '+r.mode.description).toLowerCase().includes(query.toLowerCase()))
  return <UI.Provider value={{t,zh,request,action,refresh,data}}>
    <section ref={root} className="dsh-ms" aria-busy={busy}>
      <style>{css}</style>
      <div className="ms-wrap">
        <header className="ms-row"><Mark size={23}/><h2>{t('模式工坊','Mode studio')}</h2><span className="ms-grow"/>
          {!page && <Button disabled={busy} onClick={refresh}>{t('刷新','Refresh')}</Button>}
        </header>
        {busy && <progress aria-label={t('处理中','Working')}/>}
        {error && <div role="alert" className="ms-error">{error}</div>}
        {notice && <div role="status" className="ms-success">{notice}</div>}
        {data && <fieldset disabled={busy} className="ms-body">
          <Notes messages={data.notices}/>
          {discard && <div className="ms-confirm"><strong>{t('放弃尚未保存的更改？','Discard unsaved changes?')}</strong><div className="ms-actions"><Button onClick={()=>setDiscard(false)}>{t('继续编辑','Keep editing')}</Button><Button kind="danger" onClick={back}>{t('放弃','Discard')}</Button></div></div>}
          {draft ? <fieldset disabled={discard} className="ms-body"><Editor draft={draft} setDraft={setDraft} cancel={cancel} submit={()=>mutate('save',{id:draft.id,mode:draft.mode})}/></fieldset> :
          page?.type==='templates' ? <><div><Button kind="link" onClick={back}>{t('← 我的模式','← My modes')}</Button></div><Templates open={open}/></> :
          page ? <Detail page={page} back={back} open={open} mutate={mutate}/> : <>
            <GlobalDefault save={saveDefault}/>
            <div className="ms-actions"><Button kind="primary" onClick={()=>open(makeMode())}>{t('＋ 新建模式','+ New mode')}</Button>
              <Button onClick={()=>setPage({type:'templates'})}>{t('模板库','Templates')}</Button>
              <Button onClick={()=>file.current?.click()}>{t('导入 JSON','Import JSON')}</Button>
              <input type="file" accept=".json,application/json" hidden ref={file} onChange={importFile}/></div>
            {!!data.records.length && <div className="ms-row"><strong>{t('我的模式','My modes')} · {data.records.length}</strong>
              <input className="ms-find" type="search" placeholder={t('搜索模式','Search modes')} value={query} onChange={e=>setQuery(e.target.value)}/></div>}
            {!data.records.length && <div className="ms-empty"><Mark size={32}/><h3>{t('从一个模板开始','Start with a template')}</h3>
              <p>{t('选择自由聊天、深度研究等模板，或从本机内置模式创建副本。','Choose chat, research and more, or make an editable copy of a built-in mode.')}</p>
              <Button onClick={()=>setPage({type:'templates'})}>{t('浏览模板 →','Browse templates →')}</Button></div>}
            {!!data.records.length && !rows.length && <small>{t('没有匹配的模式。','No matches.')}</small>}
            {rows.map(row=><Card key={row.id+row.rev} row={row} open={open} show={setPage} mutate={mutate}/>)}</>}
        </fieldset>}
        {!data && !busy && <Button onClick={refresh}>{t('重新读取','Retry')}</Button>}
      </div>
    </section>
  </UI.Provider>
}

export default {
  inject:['slots','locale'],
  apply(ctx) {
    const id='dsh-mode-studio'
    // Keep unsaved edits across settings navigation, never in browser storage or on disk.
    const memory={draft:null}
    const label=()=>ctx.locale.getLocale().active.startsWith('zh')?'模式工坊':'Mode studio'
    ctx.slots.inject('settings.section',()=>ctx.slots.register({name:'settings.section',id,order:21,label},()=> <Studio ctx={ctx} memory={memory}/>))
    ctx.slots.inject('settings.section.icon',()=>ctx.slots.register({name:'settings.section.icon',id},Mark))
    ctx.inject(['contextMenus'], registerWorkspaceDefaultMenu)
  },
}
