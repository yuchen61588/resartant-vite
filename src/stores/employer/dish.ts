import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { DishInfoDTO } from '@/api/admin_dish'

export const useAdminDishStore = defineStore('adminDish', () => {
  // 数据容器
  const dishList = ref<DishInfoDTO[]>([])

  // 容器操作
  const setDishList = (list: DishInfoDTO[]) => {
    dishList.value = list
  }

  // 辅助：根据ID获取本地数据
  const getDishById = (id: string) => {
    return dishList.value.find((d) => d.dishId === id)
  }

  return {
    dishList,
    setDishList,
    getDishById,
  }
})
