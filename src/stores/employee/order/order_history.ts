import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { OrderListDTO } from '@/api/employee_list'
export const useHistoryOrderStore = defineStore('historyOrder', () => {
  // --- State (数据容器) ---
  const historyList = ref<OrderListDTO[]>([])
  const total = ref(0)
  const loading = ref(false)

  // 保持分页状态 (为了切换页面回来后还能定位在原来的页码)
  const currentPage = ref(1)
  const pageSize = ref(10)
  const currentDate = ref<string>('')

  // --- Actions (只负责修改 State，不负责发请求) ---

  // 设置数据
  const setData = (list: OrderListDTO[], totalCount: number) => {
    historyList.value = list
    total.value = totalCount
  }

  // 设置加载状态
  const setLoading = (val: boolean) => {
    loading.value = val
  }

  // 设置当前查询条件 (同步组件状态到 Store)
  const setQueryCondition = (dataStr: string, page: number) => {
    currentDate.value = dataStr
    currentPage.value = page
  }

  // 清空列表
  const clearList = () => {
    historyList.value = []
    total.value = 0
    currentPage.value = 1
  }

  return {
    historyList,
    total,
    loading,
    currentPage,
    pageSize,
    currentDate,
    setData,
    setLoading,
    setQueryCondition,
    clearList,
  }
})
