import { proxy } from 'valtio';
import { DEFAULT_CFG, createTimer } from '@/lib/pomodoro';
import { emptyStats } from '@/lib/stats';

const state = proxy({
  ready: false,
  // تایمر
  cfg: { ...DEFAULT_CFG },
  timer: createTimer(DEFAULT_CFG),
  tasks: [],
  activeTask: null,
  stats: emptyStats(),
  // صدا
  music: false,
  station: 'rainy',
  volume: 0.6,
  rainVol: 0.0,
  vinylVol: 0.25,
  sfx: true,
  // صحنه
  timeMode: 'auto', // auto | morning | day | evening | night
  weather: 'clear', // clear | rain
  lamp: 'auto', // auto | on | off
  camera: 'desk', // desk | window | laptop
  focusMode: false,
  reduceMotion: false,
  // رابط
  tab: 'tasks', // tasks | mix | stats | settings
  panelOpen: true,
  toast: '',
  catPetted: 0,
  notify: false,
});

export default state;
