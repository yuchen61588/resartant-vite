import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import 'pinia-plugin-persistedstate' // 确保你安装并配置了这个插件

// 购物车单项结构
export interface CartItem {
  dishId: string
  dishName: string
  price: number
  quantity: number
  dishImage: string // 用于展示
}
export const useOrderDishStore = defineStore(
  'orderDish',
  () => {
    // --- State ---
    const currentTableId = ref<number | null>(null) // 当前选中的桌号
    const cartItems = ref<CartItem[]>([]) // 购物车列表

    // --- Getters ---

    // 购物车总金额
    const totalAmount = computed(() => {
      return cartItems.value.reduce((sum, item) => sum + item.price * item.quantity, 0)
    })

    // 购物车总数量
    const totalCount = computed(() => {
      return cartItems.value.reduce((sum, item) => sum + item.quantity, 0)
    })

    // --- Actions ---

    // 1. 选桌子
    const setTable = (tableNo: number) => {
      currentTableId.value = tableNo
    }

    // 2. 加菜 (核心逻辑: 有则加数，无则Push)
    const addDishToCart = (dish: {
      dishId: string
      dishName: string
      price: number
      dishImage: string
    }) => {
      if (!currentTableId.value) {
        ElMessage.warning('请先选择桌号！')
        return
      }
      //点过一个菜就追加，没点过就增加一个Push数组
      const existingItem = cartItems.value.find((item) => item.dishId === dish.dishId)

      if (existingItem) {
        existingItem.quantity++
      } else {
        cartItems.value.push({
          dishId: dish.dishId,
          dishName: dish.dishName,
          price: dish.price,
          dishImage: dish.dishImage,
          quantity: 1,
        })
      }
      ElMessage.success(`${dish.dishName} 已加入`)
    }

    // 3. 减菜
    const removeDishFromCart = (dishId: string) => {
      const index = cartItems.value.findIndex((item) => item.dishId === dishId)

      if (index !== -1) {
        const item = cartItems.value[index]
        if (!item) return
        if (item.quantity > 1) {
          item.quantity--
        } else {
          cartItems.value.splice(index, 1)
        }
      }
    }

    // 4. 清空购物车 (下单成功后调用)
    const clearCart = () => {
      currentTableId.value = null
      cartItems.value = []
    }

    return {
      currentTableId,
      cartItems,
      totalAmount,
      totalCount,
      setTable,
      addDishToCart,
      removeDishFromCart,
      clearCart,
    }
  },
  {
    // 持久化配置：刷新页面不丢失购物车
    persist: {
      storage: localStorage,
      pick: ['currentTableId', 'cartItems'],
    },
  },
)
