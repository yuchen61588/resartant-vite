export interface BusinessStatus {
  level: number
  label: string
  color: string
  desc: string
  max: number // 阈值上限 (包含)
}

export const RESTAURANT_STATUS: BusinessStatus[] = [
  {
    level: 1,
    label: '空闲',
    color: '#67C23A', // 绿色
    desc: '当前客流较少，可安排备菜或清洁',
    max: 5, // 0-5 单
  },
  {
    level: 2,
    label: '正常',
    color: '#409EFF', // 蓝色
    desc: '客流平稳，后厨有序出餐',
    max: 12, // 6-12 单
  },
  {
    level: 3,
    label: '繁忙',
    color: '#E6A23C', // 橙色
    desc: '单量激增，请加快出餐速度',
    max: 20, // 13-20 单
  },
  {
    level: 4,
    label: '爆单',
    color: '#F56C6C', // 红色
    desc: '全员进入战斗状态，暂停接单',
    max: 9999, // 20+ 单
  },
]

export const getBusinessStatus = (count: number): BusinessStatus => {
  const found = RESTAURANT_STATUS.find((s) => count <= s.max)
  if(found) {
    return found
  }

  else{
    return RESTAURANT_STATUS[RESTAURANT_STATUS.length - 1]!
  }

}
