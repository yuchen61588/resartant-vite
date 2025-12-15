import { defineStore } from 'pinia'
import { ref } from 'vue'
import 'pinia-plugin-persistedstate'
import type { MenuDishDTO } from '@/api/employee_order'

export const userdishStore = defineStore('dish', () => {
  const dishList = ref<MenuDishDTO[]>([])
  //设置菜品列表
  const setDishList = (val: MenuDishDTO[]) => {
    dishList.value = val
  }
  /**
   * 判断是否已有缓存数据
   * 场景: 虽然首页会请求，但为了健壮性，其他页面可先判断此状态
   */
  const hasData = () => dishList.value.length > 0

  /**
   * 根据编号获取单个菜品
   * 场景: 购物车或订单详情展示时使用
   */
  const getDishByDno = (dno: string) => {
    return dishList.value.find((item) => item.dishId === dno)
  }

  return {
    dishList,
    setDishList,
    hasData,
    getDishByDno,
  }
})
