import type { VehicleAction } from '../types/vehicle'

export type ParsedCommand = { action?: VehicleAction; reply: string; intent: string }

const includesAny = (text: string, words: string[]) => words.some((word) => text.includes(word))
const isOpen = (text: string) => includesAny(text, ['打开', '开启', '升起', '抬起'])
const isClose = (text: string) => includesAny(text, ['关闭', '关上', '降下', '落下'])

function windowTarget(text: string): 'frontLeft' | 'frontRight' | 'rearLeft' | 'rearRight' | undefined {
  if (includesAny(text, ['左前', '主驾驶', '驾驶位', '前排左'])) return 'frontLeft'
  if (includesAny(text, ['右前', '副驾驶', '前排右'])) return 'frontRight'
  if (includesAny(text, ['左后', '后排左'])) return 'rearLeft'
  if (includesAny(text, ['右后', '后排右'])) return 'rearRight'
  return undefined
}

export function parseCommand(input: string): ParsedCommand {
  const text = input.replace(/[，。！？,.!?]/g, '').trim()
  if (!text) return { reply: '请说出你想控制的功能。', intent: 'empty' }

  if (includesAny(text, ['电量', '续航', '剩余电'])) return { reply: '当前电量 82%，预计续航 436 公里。', intent: 'status' }
  if (includesAny(text, ['运动模式', '运动驾驶'])) return { action: { type: 'DRIVE_MODE_SET', value: 'sport' }, reply: '好的，已切换到运动模式。', intent: 'drive-mode' }
  if (includesAny(text, ['经济模式', '节能模式'])) return { action: { type: 'DRIVE_MODE_SET', value: 'eco' }, reply: '已切换到经济模式。', intent: 'drive-mode' }
  if (includesAny(text, ['舒适模式'])) return { action: { type: 'DRIVE_MODE_SET', value: 'comfort' }, reply: '已切换到舒适模式。', intent: 'drive-mode' }

  if (includesAny(text, ['所有车窗', '全部车窗', '全车车窗'])) {
    if (isOpen(text)) return { action: { type: 'WINDOWS_SET_ALL', value: 1 }, reply: '好的，正在打开全部车窗。', intent: 'windows-all' }
    if (isClose(text)) return { action: { type: 'WINDOWS_SET_ALL', value: 0 }, reply: '好的，正在关闭全部车窗。', intent: 'windows-all' }
  }
  if (text.includes('车窗')) {
    const target = windowTarget(text)
    if (target && isOpen(text)) return { action: { type: 'WINDOW_SET', target, value: 1 }, reply: `好的，正在打开${target === 'frontLeft' ? '左前' : target === 'frontRight' ? '右前' : target === 'rearLeft' ? '左后' : '右后'}车窗。`, intent: 'window' }
    if (target && isClose(text)) return { action: { type: 'WINDOW_SET', target, value: 0 }, reply: '好的，正在关闭指定车窗。', intent: 'window' }
    if (isOpen(text)) return { action: { type: 'WINDOWS_SET_ALL', value: 1 }, reply: '未指定位置，正在打开全部车窗。', intent: 'windows-all' }
    if (isClose(text)) return { action: { type: 'WINDOWS_SET_ALL', value: 0 }, reply: '未指定位置，正在关闭全部车窗。', intent: 'windows-all' }
  }
  if (includesAny(text, ['后备箱', '尾箱'])) {
    if (isOpen(text)) return { action: { type: 'TRUNK_SET', open: true }, reply: '好的，正在打开后备箱。', intent: 'trunk' }
    if (isClose(text)) return { action: { type: 'TRUNK_SET', open: false }, reply: '好的，正在关闭后备箱。', intent: 'trunk' }
  }
  if (includesAny(text, ['双闪', '危险警示'])) {
    if (isOpen(text)) return { action: { type: 'LIGHT_SET', target: 'hazard', enabled: true }, reply: '双闪警示灯已打开。', intent: 'hazard' }
    if (isClose(text)) return { action: { type: 'LIGHT_SET', target: 'hazard', enabled: false }, reply: '双闪警示灯已关闭。', intent: 'hazard' }
  }
  if (includesAny(text, ['远光'])) {
    if (isOpen(text)) return { action: { type: 'LIGHT_SET', target: 'highBeam', enabled: true }, reply: '远光灯已打开。', intent: 'lights' }
    if (isClose(text)) return { action: { type: 'LIGHT_SET', target: 'highBeam', enabled: false }, reply: '远光灯已关闭。', intent: 'lights' }
  }
  if (includesAny(text, ['车灯', '大灯', '近光灯'])) {
    if (isOpen(text)) return { action: { type: 'LIGHT_SET', target: 'lowBeam', enabled: true }, reply: '好的，车灯已打开。', intent: 'lights' }
    if (isClose(text)) return { action: { type: 'LIGHT_SET', target: 'lowBeam', enabled: false }, reply: '车灯已关闭。', intent: 'lights' }
  }
  if (includesAny(text, ['空调', '冷气'])) {
    if (isOpen(text)) return { action: { type: 'AC_SET', enabled: true }, reply: '智能空调已打开。', intent: 'ac' }
    if (isClose(text)) return { action: { type: 'AC_SET', enabled: false }, reply: '智能空调已关闭。', intent: 'ac' }
  }
  return { reply: '暂时没听懂。可以试试“打开左前车窗”或“查询电量”。', intent: 'unknown' }
}
