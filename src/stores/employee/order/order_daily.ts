import { defineStore } from 'pinia'
import { ref } from 'vue'
import 'pinia-plugin-persistedstate'
import type { HomeOrderDTO } from '@/api/employee_home'

export const userorderStore = defineStore('order', () => {
  const orderList = ref<HomeOrderDTO[]>([])
  //数据刷新 总是覆盖，但是在这里通过api实现
  const setOrderList = (val: HomeOrderDTO[]) => {
    orderList.value = val
  }
  //根据获得的订单号筛选被占用的桌号

  const occupiedTableNumbers = computed(() => {
    return orderList.value.filter((order) => order.status === 1).map((order) => order.tableNumber)
  })
  /**
   * 检查指定桌号是否可用
   */
  const isTableOccupied = (tableNo: number) => {
    return occupiedTableNumbers.value.includes(tableNo)
  }

  /**
   * 获取待处理(进行中)订单数量
   * 用途: 首页右上角或铃铛图标提示
   */
  const pendingCount = computed(() => {
    return orderList.value.filter((order) => order.status === 1).length
  })
  /**
   * 获取今天的订单
   */

  return {
    orderList,
    setOrderList,
    occupiedTableNumbers,
    isTableOccupied,
    pendingCount,
  }
})
