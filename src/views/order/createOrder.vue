<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { CirclePlus, Remove, ShoppingCart } from '@element-plus/icons-vue'

// Stores
import { userdishStore } from '@/stores/employee/dish' // 菜单缓存
import { useOrderDishStore } from '@/stores/employee/order/orderdish' // 购物车持久化
import { userorderStore } from '@/stores/employee/order/order_daily' // 桌台占用状态

// APIs
import {
  getMenuBySeasonApi,
  getActiveOrders,
  createMainOrderApi,
  addOrderDetailsApi,
  type CreateMainOrderParams,
  type OrderDetailItem,
} from '@/api/employee_order'

// Constants
import { DISH_CATEGORIES, SEASONS } from '@/constants/dish'

// --- 状态初始化 ---
const dishStore = userdishStore()
const cartStore = useOrderDishStore()
const dailyOrderStore = userorderStore()

const loading = ref(false)
const activeCategory = ref(0) // 当前选中的分类 Tab (0:热菜...)
const showTableDialog = ref(false) // 是否显示选桌弹窗

// --- 辅助函数 ---
const getCurrentSeasonInt = () => {
  const month = new Date().getMonth() + 1
  if (month >= 3 && month <= 5) return 1
  if (month >= 6 && month <= 8) return 2
  if (month >= 9 && month <= 11) return 3
  return 4
}

const getTodayDateStr = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getCurrentTimeStr = () => {
  const now = new Date()
  // 格式化为 YYYY-MM-DD HH:mm:ss
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}

// --- 1. 生命周期: 挂载即请求 ---
onMounted(async () => {
  loading.value = true
  try {
    // 1.1 请求菜单 (带缓存策略)
    if (!dishStore.hasData()) {
      const season = getCurrentSeasonInt()
      console.log('使用缓存菜单，季节：', season)
      const menuRes = await getMenuBySeasonApi(season)
      dishStore.setDishList(menuRes)
      console.log(menuRes + '菜单加载完成（缓存）')
    }

    // 1.2 请求今日订单 (实时刷新，用于判断桌号占用)
    const todayStr = getTodayDateStr()
    const orderRes = await getActiveOrders(todayStr)
    dailyOrderStore.setOrderList(orderRes)
    // 1.3 自动逻辑: 如果还没选桌号，弹出选桌框
    if (!cartStore.currentTableId) {
      showTableDialog.value = true
    }
  } catch (error) {
    console.error('点餐页初始化失败', error)
  } finally {
    loading.value = false
  }
})

// --- 2. 菜单筛选逻辑 ---
const filteredMenu = computed(() => {
  return dishStore.dishList.filter((dish) => dish.category === activeCategory.value)
})

// --- 3. 选桌逻辑 ---
const handleSelectTable = async (tableNo: number) => {
  try {
    loading.value = true
    const todayStr = getTodayDateStr()
    const orderRes = await getActiveOrders(todayStr)
    dailyOrderStore.setOrderList(orderRes)

    if (dailyOrderStore.isTableOccupied(tableNo)) {
      ElMessage.warning(`${tableNo}号桌正在用餐中，请刷新页面`)
      return
    }
    cartStore.setTable(tableNo)
    showTableDialog.value = false
    ElMessage.success(`已开台：${tableNo}号桌`)
  } finally {
    loading.value = false
  }
}

// --- 4. 提交订单 (核心：两步走) ---
const submitting = ref(false)

const handleSubmitOrder = async () => {
  if (!cartStore.currentTableId) {
    showTableDialog.value = true
    return
  }
  if (cartStore.cartItems.length === 0) {
    ElMessage.warning('购物车是空的')
    return
  }

  try {
    await ElMessageBox.confirm(
      `确认在 [${cartStore.currentTableId}号桌] 下单吗？\n总金额：¥${cartStore.totalAmount}`,
      '下单确认',
      { type: 'warning' },
    )

    submitting.value = true

    // Step 1: 创建主订单
    const mainOrderParams: CreateMainOrderParams = {
      tableNumber: cartStore.currentTableId,
      totalAmount: cartStore.totalAmount, // 前端计算总价
      orderTime: getCurrentTimeStr(), // 前端生成时间
    }

    // 发送请求1
    const { orderId } = await createMainOrderApi(mainOrderParams)

    // Step 2: 发送明细
    const detailItems: OrderDetailItem[] = cartStore.cartItems.map((item) => ({
      quantity: item.quantity,
      price: item.price, // 按你要求，这里传单价(或总价，视后端具体实现，通常传单价)
    }))

    // 发送请求2
    await addOrderDetailsApi(orderId, detailItems)

    // 成功处理
    ElMessage.success('下单成功！后厨已接单')
    cartStore.clearCart() // 清空购物车

    // 刷新一下桌台状态 (防止连点)
    const todayStr = getTodayDateStr()
    const orderRes = await getActiveOrders(todayStr)
    dailyOrderStore.setOrderList(orderRes)
  } catch (error) {
    if (error !== 'cancel') {
      console.error(error)
      ElMessage.error('下单失败，请重试')
    }
  } finally {
    submitting.value = false
  }
}
// --- [测试用] 一键清空缓存 ---
const handleClearCache = () => {
  // 1. 调用 Store 的清空方法 (这会自动更新 LocalStorage)
  cartStore.clearCart()
  // 2. 提示反馈
  ElMessage.warning('【测试】缓存已强制清空，请重新选桌')
  // 3. 强制弹出选桌框 (优化体验)
  showTableDialog.value = true
}
</script>

<template>
  <div class="order-create-container" v-loading="loading">
    <div class="top-bar">
      <div class="table-info" @click="showTableDialog = true">
        <span class="label">当前桌号:</span>
        <span v-if="cartStore.currentTableId" class="val highlight">{{
          cartStore.currentTableId
        }}</span>
        <span v-else class="val placeholder">点击选择</span>
      </div>

      <div class="season-info">当前菜单季节: {{ SEASONS[getCurrentSeasonInt()] }}</div>
    </div>

    <div class="content-body">
      <div class="category-sidebar">
        <div
          v-for="(catName, index) in DISH_CATEGORIES"
          :key="index"
          class="cat-item"
          :class="{ active: activeCategory === index }"
          @click="activeCategory = index"
        >
          {{ catName }}
        </div>
      </div>

      <div class="dish-grid-wrapper">
        <div class="dish-grid" v-if="filteredMenu.length > 0">
          <div v-for="dish in filteredMenu" :key="dish.dishId" class="dish-card">
            <div class="img-box">
              <el-image :src="$baseUrl + dish.dishImage" fit="cover" class="dish-img">
                <template #error><div class="img-error">暂无图</div></template>
              </el-image>
              <div class="add-overlay" @click="cartStore.addDishToCart(dish)">
                <el-icon><CirclePlus /></el-icon>
              </div>
            </div>
            <div class="info-box">
              <div class="name">{{ dish.dishName }}</div>
              <div class="price">¥{{ dish.price }}</div>
            </div>
          </div>
        </div>
        <div v-else class="empty-menu">该分类下暂无菜品</div>
      </div>
    </div>

    <div class="cart-bar">
      <div class="cart-left">
        <div class="cart-icon-wrapper">
          <el-icon :size="24"><ShoppingCart /></el-icon>
          <el-badge :value="cartStore.totalCount" class="badge" v-if="cartStore.totalCount > 0" />
        </div>
        <div class="price-total">
          合计: <span class="num">¥{{ cartStore.totalAmount.toFixed(2) }}</span>
        </div>
      </div>
      <div class="cart-right">
        <el-tooltip content="测试专用：强制清空桌号和购物车" placement="top">
          <el-button
            type="danger"
            icon="Delete"
            circle
            plain
            @click="handleClearCache"
            style="margin-right: 8px"
          />
        </el-tooltip>
        <el-popover placement="top" :width="350" trigger="click">
          <template #reference>
            <el-button type="info" plain round class="detail-btn">明细</el-button>
          </template>
          <div class="cart-detail-list">
            <div v-for="item in cartStore.cartItems" :key="item.dishId" class="cart-row">
              <span class="name">{{ item.dishName }}</span>
              <div class="ops">
                <el-icon class="op-btn minus" @click="cartStore.removeDishFromCart(item.dishId)"
                  ><Remove
                /></el-icon>
                <span class="qty">{{ item.quantity }}</span>
                <el-icon class="op-btn plus" @click="cartStore.addDishToCart(item)"
                  ><CirclePlus
                /></el-icon>
              </div>
              <span class="price">¥{{ item.price * item.quantity }}</span>
            </div>
            <div v-if="cartStore.cartItems.length === 0" class="empty-text">购物车是空的</div>
          </div>
        </el-popover>

        <el-button
          type="primary"
          size="large"
          :loading="submitting"
          @click="handleSubmitOrder"
          class="submit-btn"
        >
          确认下单
        </el-button>
      </div>
    </div>

    <el-dialog
      v-model="showTableDialog"
      title="请选择桌号"
      width="600px"
      :close-on-click-modal="false"
    >
      <div class="table-grid">
        <div
          v-for="n in 50"
          :key="n"
          class="table-item"
          :class="{
            occupied: dailyOrderStore.isTableOccupied(n),
            selected: cartStore.currentTableId === n,
          }"
          @click="handleSelectTable(n)"
        >
          {{ n }}
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped>
.order-create-container {
  height: calc(100vh - 80px); /* 减去Layout的Header高度 */
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
  position: relative;
}

/* 顶部栏 */
.top-bar {
  height: 50px;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  z-index: 10;
}
.table-info {
  cursor: pointer;
  display: flex;
  align-items: center;
  font-size: 16px;
}
.table-info .val.placeholder {
  color: #909399;
  font-size: 14px;
  text-decoration: underline;
}
.table-info .val.highlight {
  color: #409eff;
  font-weight: bold;
  font-size: 18px;
  margin-left: 5px;
}
.season-info {
  font-size: 13px;
  color: #909399;
}

/* 主体布局 */
.content-body {
  flex: 1;
  display: flex;
  overflow: hidden; /* 防止撑开页面 */
}

/* 左侧分类 */
.category-sidebar {
  width: 100px;
  background: #fff;
  overflow-y: auto;
  border-right: 1px solid #e4e7ed;
}
.cat-item {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: #606266;
  cursor: pointer;
  border-left: 3px solid transparent;
  transition: all 0.3s;
}
.cat-item.active {
  background: #ecf5ff;
  color: #409eff;
  border-left-color: #409eff;
  font-weight: bold;
}

/* 右侧网格 */
.dish-grid-wrapper {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  padding-bottom: 80px; /* 留出底部购物车高度 */
}
.dish-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 20px;
}
.dish-card {
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  transition: transform 0.2s;
}
.dish-card:hover {
  transform: translateY(-3px);
}
.img-box {
  height: 120px;
  position: relative;
  background: #f0f2f5;
}
.dish-img {
  width: 100%;
  height: 100%;
}
.add-overlay {
  position: absolute;
  right: 5px;
  bottom: 5px;
  background: rgba(255, 255, 255, 0.9);
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #409eff;
  font-size: 20px;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
}
.add-overlay:active {
  transform: scale(0.9);
}
.info-box {
  padding: 10px;
}
.name {
  font-size: 14px;
  color: #333;
  margin-bottom: 5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.price {
  color: #f56c6c;
  font-weight: bold;
}

/* 底部购物车 */
.cart-bar {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 60px;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  color: #fff;
  z-index: 100;
  border-top-left-radius: 12px;
  border-top-right-radius: 12px;
}
.cart-left {
  display: flex;
  align-items: center;
  gap: 15px;
}
.cart-icon-wrapper {
  position: relative;
  margin-top: -20px;
  background: #333;
  padding: 10px;
  border-radius: 50%;
  border: 4px solid #f5f7fa;
}
.badge {
  position: absolute;
  top: -5px;
  right: -5px;
}
.price-total {
  font-size: 16px;
}
.price-total .num {
  font-size: 24px;
  font-weight: bold;
  margin-left: 5px;
}
.cart-right {
  display: flex;
  gap: 10px;
}
.submit-btn {
  width: 120px;
  font-weight: bold;
}

/* 购物车明细弹层 */
.cart-detail-list {
  max-height: 300px;
  overflow-y: auto;
}
.cart-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #eee;
}
.cart-row .name {
  flex: 1;
  font-size: 14px;
}
.cart-row .price {
  width: 60px;
  text-align: right;
  font-weight: bold;
}
.cart-row .ops {
  display: flex;
  align-items: center;
  gap: 8px;
}
.op-btn {
  cursor: pointer;
  font-size: 18px;
}
.op-btn.minus {
  color: #909399;
}
.op-btn.plus {
  color: #409eff;
}

/* 选桌网格 */
.table-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 15px;
  padding: 10px;
}
.table-item {
  height: 50px;
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-weight: bold;
}
.table-item:hover {
  border-color: #409eff;
  color: #409eff;
}
.table-item.selected {
  background: #409eff;
  color: #fff;
  border-color: #409eff;
}
.table-item.occupied {
  background: #f5f7fa;
  color: #c0c4cc;
  cursor: not-allowed;
  border-color: #e4e7ed;
}
</style>
