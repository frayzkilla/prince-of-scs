export const WIDTH = 480;
export const HEIGHT = 252;
export const FLOOR = 220;
export const TOTAL = 7;

const platform = (x, y, w, kind) => ({ x, y, w, kind });
const item = (id, kind, x, y = FLOOR) => ({ id, kind, x, y });
const floor = platform(0, FLOOR, WIDTH, 'floor');

const rooms = [
  {
    name: 'Входная зона', theme: 'lobby',
    platforms: [platform(109, 191, 92, 'desk'), platform(345, 194, 69, 'bench')],
    items: [item('reception-pc', 'pc', 157, 191)],
  },
  {
    name: 'Опенспейс', theme: 'office',
    platforms: [platform(68, 190, 88, 'desk'), platform(174, 178, 87, 'desk'), platform(284, 190, 91, 'desk'), platform(398, 195, 59, 'desk')],
    items: [item('desk-note', 'note', 210, 178), item('office-pc', 'pc', 329, 190)],
  },
  {
    name: 'Переговорная', theme: 'meeting',
    platforms: [platform(109, 188, 165, 'table'), platform(348, 191, 73, 'bench')],
    items: [item('meeting-docs', 'docs', 220, 188)],
    trip: { x: 310, w: 26 },
  },
  {
    name: 'Зона печати', theme: 'print',
    platforms: [platform(74, 191, 68, 'desk'), platform(246, 184, 110, 'desk'), platform(370, 190, 64, 'bench')],
    items: [item('printer-docs', 'print', 284, 184)],
    box: { x: 190, y: 120 },
  },
  {
    name: 'Хозяйственная комната', theme: 'storage',
    platforms: [platform(112, 192, 54, 'crate'), platform(172, 171, 82, 'cabinet'), platform(261, 178, 74, 'cabinet'), platform(350, 199, 61, 'bench')],
    items: [item('storage-note', 'note', 303, 178)],
    hatch: { x: 192, w: 100 },
  },
  {
    name: 'Серверная', theme: 'server',
    platforms: [platform(77, 193, 61, 'rack'), platform(145, 167, 63, 'rack'), platform(216, 147, 67, 'rack'), platform(352, 185, 73, 'desk')],
    items: [item('server-pc', 'pc', 388, 185)],
    cable: { x: 285, top: 126, bottom: FLOOR },
  },
  {
    name: 'Лифтовый холл', theme: 'lift',
    platforms: [platform(131, 196, 74, 'bench')],
    items: [],
    lift: { x: 348, w: 74 },
  },
];

export const ROOMS = rooms.map((room, index) => {
  const { hatch } = room;
  const ground = hatch
    ? [platform(0, FLOOR, hatch.x, 'floor'), platform(hatch.x + hatch.w, FLOOR, WIDTH - hatch.x - hatch.w, 'floor')]
    : [floor];
  return {
    ...room,
    platforms: [...room.platforms, ...ground],
    left: index > 0 ? index - 1 : null,
    right: index < rooms.length - 1 ? index + 1 : null,
  };
});

export const ACTION = {
  pc: 'Заблокировать ПК',
  note: 'Снять стикер',
  docs: 'Забрать документы',
  print: 'Забрать документы',
};
