// Tiến độ khám phá cho Notebook. Chỉ giữ trong phiên (tải lại trang là mất).
// Trạng thái: undefined = chưa thấy, 'discovered' = đã thấy, 'completed' = đã xem thật sự.
import { MILESTONES } from './config.js';

const state = {};
const listeners = new Set();

export const progress = {
  mark(id, st = 'discovered') {
    if (!MILESTONES.some((m) => m.id === id)) return;
    if (state[id] === 'completed' || state[id] === st) return;
    state[id] = st;
    listeners.forEach((f) => f());
  },
  get: (id) => state[id],
  count() {
    return { found: MILESTONES.filter((m) => state[m.id]).length, total: MILESTONES.length };
  },
  onChange(f) { listeners.add(f); },
};
