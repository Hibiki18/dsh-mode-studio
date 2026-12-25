import React from 'react'
import { makeMode } from '../model.js'
import { Button, useUI, Notes } from './shared.jsx'

function templates(t) {
  const web = ['web_search','web_fetch']
  const files = ['glob','grep','read','read_image']
  return [
    makeMode({ name: t('自由聊天','Open chat'), description: t('联网与时间感知，保留模型本身的表达风格。','A light chat mode with web and time awareness.'), tools: web,
      context: { identity: true, model: true, mode: true, time: true }, prompt: t('自然地与用户交流。需要最新信息时可联网查询，并区分事实与推测。','Converse naturally. Look up current information when needed and distinguish fact from speculation.') }),
    makeMode({ name: t('深度研究','Research'), description: t('检索、对比来源并标注证据。','Compare sources and cite evidence.'), tools: web, context: { time: true },
      prompt: t('你是研究助手。把问题拆成可查证的主张，优先查找原始材料，交叉验证重要结论并附上来源链接。说明分歧和证据缺口。','Break questions into verifiable claims. Prefer primary sources, corroborate conclusions and link the evidence. Identify disagreements and gaps.') }),
    makeMode({ name: t('只读审阅','Read-only review'), description: t('查看项目文件，不开放终端或写入工具。','Review project files without shell or write tools.'),
      strategy: 'append', tools: files, context: { runtime: true, cwd: true, project: true },
      prompt: t('审阅项目。按影响排序，给出具体位置、复现条件和建议，不修改文件。','Review the project without editing. Prioritize findings by impact and cite locations, reproduction conditions and recommendations.') }),
    makeMode({ name: t('文学创作','Creative writing'), description: t('无工具写作，使用自定义风格变量。','No tools. Includes a custom style variable.'),
      variables: [{ name: 'style', value: t('克制、细腻','understated and precise') }],
      prompt: t('你是一名写作搭档。文字风格：{{style}}。尊重用户的世界设定与叙事视角，优先通过细节呈现人物。','You are a writing partner. Style: {{style}}. Respect the world and point of view, revealing character through detail.') }),
    makeMode({ name: t('双语翻译','Translation'), description: t('仅翻译，保留排版和代码。','Translate while preserving formatting and code.'),
      prompt: t('中英互译。除非另有指定，中文译为英文，英文译为简体中文。保留专有名词、代码和格式，只输出译文。','Translate between Chinese and English. Preserve proper names, code and layout. Return the translation only.') }),
  ]
}
export function Templates({ open }) {
  const { t, data, action, request } = useUI()
  const names = { standard:t('标准','Standard'), chat:t('聊天','Chat'), cordis:t('创造','Creator'), ptc:'PTC', minimal:t('极简','Minimal') }
  return <>
    <h3>{t('场景模板','Starter templates')}</h3>
    <div className="ms-grid">{templates(t).map(mode => <button type="button" className="ms-template" key={mode.name} onClick={() => open(mode)}>
      <strong>{mode.name}</strong><small>{mode.description}</small><span>{t('使用模板 →','Use template →')}</span></button>)}</div>
    <h3>{t('从内置模式生成可编辑副本','Adapt a built-in mode')}</h3>
    <Notes messages={[t('读取本机预设的提示词、工具和可识别的上下文，不复制任意插件或执行表达式。PTC、常驻终端和专用指令会转换成工坊支持的原生工具配置，非逐项克隆。副本默认停用。','Copies the live prompt, tools and supported context, not arbitrary plugins or expressions. PTC, persistent terminals and special instructions are adapted to native tools, not cloned verbatim. Copies start disabled.')]}/>
    <div className="ms-actions">{data.builtins.map(item => <Button key={item.id} disabled={!!item.broken} title={item.broken} onClick={() => action(async () => {
      const mode = await request('builtin', { id: item.id })
      open({ ...mode, name: (item.name || names[item.id]) + t(' · 副本',' · copy') })
    })}>{item.name || names[item.id]} ↗</Button>)}</div>
  </>
}
