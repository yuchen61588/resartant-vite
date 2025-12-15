export const DISH_CATEGORIES = [
  '热菜', // Index 0
  '凉菜', // Index 1
  '饮品', // Index 2
  '甜点', // Index 3
] as const //锁定为只读元组
export const SEASONS: Record<number, string> = {
  1: '春',
  2: '夏',
  3: '秋',
  4: '冬',
}
