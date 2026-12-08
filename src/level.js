export const WIDTH = 480;
export const HEIGHT = 252;
export const FLOOR = 220;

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
    platforms: [{ ...platform(109, 188, 165, 'table'), solid: true }, platform(348, 191, 73, 'bench')],
    items: [item('meeting-docs', 'docs', 220, 188)],
    cake: { x: 182, y: 188, w: 16, h: 14 },
  },
  {
    name: 'Зона печати', theme: 'print',
    platforms: [platform(74, 191, 68, 'desk'), platform(246, 184, 110, 'desk'), platform(370, 190, 64, 'bench')],
    items: [item('printer-docs', 'print', 284, 184)],
    box: { x: 190, y: 120 },
  },
  {
    name: 'Архив', theme: 'archive',
    platforms: [platform(89, 197, 82, 'cabinet'), platform(190, 182, 91, 'cabinet'), platform(315, 198, 71, 'crate')],
    items: [],
  },
  {
    name: 'Пропускная', theme: 'security',
    platforms: [platform(104, 194, 115, 'desk'), platform(318, 193, 81, 'bench')],
    items: [item('visitor-pass', 'pass', 161, 194)],
  },
  {
    name: 'Комната отдыха', theme: 'break',
    platforms: [platform(94, 195, 86, 'bench'), platform(323, 190, 88, 'table')],
    items: [],
    puddle: { x: 224, w: 42, bucketX: 276 },
  },
  {
    name: 'Хозяйственная комната', theme: 'storage',
    platforms: [platform(112, 192, 54, 'crate'), platform(172, 171, 82, 'cabinet'), platform(261, 178, 74, 'cabinet'), platform(350, 199, 61, 'bench')],
    items: [item('storage-note', 'note', 303, 178)],
    channel: { x: 192, w: 100 },
  },
  {
    name: 'Серверная', theme: 'server',
    platforms: [platform(177, 105, 41, 'rack'), platform(218, 105, 41, 'rack'), platform(259, 105, 41, 'rack'), platform(352, 185, 73, 'desk')],
    items: [item('server-pc', 'pc', 388, 185)],
    cables: [{ x: 158, top: 63, bottom: FLOOR }, { x: 319, top: 63, bottom: FLOOR }],
  },
  {
    name: 'Лифтовый холл', theme: 'lift',
    platforms: [platform(131, 196, 74, 'bench')],
    items: [],
    lift: { x: 348, w: 74 },
  },
];

export const ROOMS = rooms.map((room, index) => {
  const { channel } = room;
  const ground = channel
    ? [platform(0, FLOOR, channel.x, 'floor'), platform(channel.x + channel.w, FLOOR, WIDTH - channel.x - channel.w, 'floor')]
    : [floor];
  return {
    ...room,
    platforms: [...room.platforms, ...ground],
    left: index > 0 ? index - 1 : null,
    right: index < rooms.length - 1 ? index + 1 : null,
  };
});

export const TOTAL = ROOMS.reduce((count, room) => count + room.items.length, 0);
