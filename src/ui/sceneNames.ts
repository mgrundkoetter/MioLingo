import type { Scene } from '../content'

export const SCENE_NAMES: Record<Scene['kind'], string> = {
  dialog: 'Dialog',
  roleplay: 'Rollenspiel',
  story: 'Hörgeschichte',
  listening: 'Hörverstehen',
  tell: 'Erzähl selbst',
}
