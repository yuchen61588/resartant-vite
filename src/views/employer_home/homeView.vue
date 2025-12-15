<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { userUserStore } from '@/stores/employee/user'

import { userorderStore } from '@/stores/employee/order/order_daily'

// 引入本页面的 API
import { getRecommendDishes, getActiveOrders } from '@/api/employee_home'

// 引入图标
import { Bowl, Medal, Coffee, ArrowRight, Dish, Money } from '@element-plus/icons-vue'
import type { DishInfoDTO } from '@/api/employee_home'
const router = useRouter()
const userStore = userUserStore()
const orderStore = userorderStore()
const recommendList = ref<DishInfoDTO[]>([])

const loading = ref(false)

// --- 辅助函数：获取 YYYY-MM-DD 格式日期 ---
const getTodayDateStr = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getcurrentSeason = () => {
  const month = new Date().getMonth() + 1
  if (month >= 3 && month <= 5) return 1 // 春
  if (month >= 6 && month <= 8) return 2 // 夏
  if (month >= 9 && month <= 11) return 3 // 秋
  return 4 // 冬
}
const season = getcurrentSeason()
// --- 1. 生命周期：挂载即请求 (数据生产者) ---
onMounted(async () => {
  loading.value = true

  try {
    const season = getcurrentSeason()
    const todayStr = getTodayDateStr()
    // 并行请求：获取全量菜单 + 活跃订单
    const [dishRes, orderRes] = await Promise.all([
      getRecommendDishes(season),
      getActiveOrders(todayStr),
    ])

    // 2. 订单存入 OrderStore (作为容器，实时刷新)
    orderStore.setOrderList(orderRes)
    recommendList.value = dishRes
  } finally {
    loading.value = false
  }
})

// --- 2. 业务展示逻辑 (Vue Computed) ---

// 逻辑A: 推荐菜展示 (后端直接返回，但是需要改一下季节字段)

const displayRecommends = computed(() => recommendList.value)
// 逻辑B: 订单预览展示 (排序 + 截取前5个)
const displayOrders = computed(() => {
  // 1. 浅拷贝，避免修改 Store 原始数据
  const rawData = [...orderStore.orderList]

  // 2. 排序：优先"进行中"(Status=1)，其次按时间倒序
  rawData.sort((a, b) => {
    // 状态权重：1(进行中) > 其他
    if (a.status === 1 && b.status !== 1) return -1
    if (a.status !== 1 && b.status === 1) return 1

    // 时间权重：新 > 旧 (假设 OrderTime 是标准格式字符串)
    const timeA = new Date(a.orderTime).getTime()
    const timeB = new Date(b.orderTime).getTime()
    return timeB - timeA
  })

  // 3. 截取前 5 个
  return rawData.slice(0, 5)
})

// --- 3. 静态数据 (品牌与通知) ---
const features = [
  {
    title: '旬味·不时不食',
    description: '坚持“春生夏长，秋收冬藏”的选材理念，每季更换时令菜单。',
    icon: Bowl,
  },
  {
    title: '传承·福禄匠心',
    description: '三十年金牌主厨坐镇，独家秘制“福禄松鼠鱼”与宫廷养生汤。',
    icon: Medal,
  },
  { title: '雅致·国风美学', description: '新中式装潢风格，搭配管家式贴心服务。', icon: Coffee },
]
const notices = [
  { id: 1, title: '冬季时令菜单已上线，请熟记新品话术', date: '2025-12-01', level: 'urgent' },
  { id: 2, title: '关于规范佩戴工牌与仪容仪表的通知', date: '2025-11-28', level: 'normal' },
  { id: 3, title: '周末晚市高峰期排班调整', date: '2025-11-25', level: 'normal' },
  { id: 4, title: '前厅严禁在收银台处理私人事务', date: '2025-11-10', level: 'urgent' },
]

// --- 4. 跳转 ---
const goToOrderCreate = () => router.push('/employee/order/create')
const goToOrderList = () => router.push('/employee/order/list')
</script>

<template>
  <div class="employee-home" v-loading="loading">
    <el-row :gutter="20" class="top-section">
      <el-col :span="16">
        <el-card shadow="never" class="feature-card h-full">
          <template #header>
            <div class="card-header">
              <span class="header-title">福禄寿·品牌文化</span>
              <span class="header-subtitle">CULTURE & FEATURES</span>
            </div>
          </template>
          <div class="feature-content">
            <div class="feature-banner">
              <h3>你好，{{ userStore.userInfo.username || '伙伴' }}！今天也要元气满满哦 🌟</h3>
              <p>当前主推：冬季滋补系列。向客人推荐时，请重点介绍我们的野生菌汤底。</p>
            </div>
            <div class="feature-grid">
              <div v-for="(item, index) in features" :key="index" class="feature-item">
                <div class="icon-box">
                  <el-icon :size="26"><component :is="item.icon" /></el-icon>
                </div>
                <div class="text-box">
                  <h4>{{ item.title }}</h4>
                  <p>{{ item.description }}</p>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="never" class="notice-card h-full">
          <template #header>
            <div class="card-header notice-header">
              <span class="header-title">🔔 每日必读</span>
              <el-tag size="small" type="danger" effect="plain">最新公告</el-tag>
            </div>
          </template>
          <ul class="notice-list">
            <li v-for="item in notices" :key="item.id" class="notice-item">
              <div class="notice-top">
                <el-tag
                  v-if="item.level === 'urgent'"
                  size="small"
                  type="danger"
                  effect="dark"
                  class="notice-tag"
                  >重要</el-tag
                >
                <span class="notice-title text-ellipsis">{{ item.title }}</span>
              </div>
              <span class="notice-date">{{ item.date }}</span>
            </li>
          </ul>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="bottom-section">
      <el-col :span="12">
        <el-card shadow="hover" class="service-card order-service">
          <template #header>
            <div class="service-header-row">
              <div class="title-group">
                <h3>
                  <el-icon><Dish /></el-icon> 今日力荐
                </h3>
                <span class="sub-text">开台时重点推荐</span>
              </div>
              <el-button type="primary" size="default" @click="goToOrderCreate">
                去开台 <el-icon class="el-icon--right"><ArrowRight /></el-icon>
              </el-button>
            </div>
          </template>

          <div class="recommend-container">
            <div v-for="dish in displayRecommends" :key="dish.dishId" class="dish-card">
              <div class="dish-img-box">
                <el-image
                  :src="$baseUrl + dish.dishImage"
                  fit="cover"
                  class="dish-img"
                  loading="lazy"
                >
                  <template #error><div class="img-error">暂无图</div></template>
                </el-image>
                <div class="dish-season-tag" v-if="season">
                  {{ ['春', '夏', '秋', '冬'][season - 1] }}季
                </div>
              </div>
              <div class="dish-info">
                <div class="dish-name" :title="dish.dishName">{{ dish.dishName }}</div>
                <div class="dish-price">¥{{ dish.price }}</div>
              </div>
            </div>

            <div v-if="displayRecommends.length === 0" class="empty-data">暂无推荐数据</div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card shadow="hover" class="service-card manage-service">
          <template #header>
            <div class="service-header-row">
              <div class="title-group">
                <h3>
                  <el-icon><Money /></el-icon> 实时订单
                </h3>
                <span class="sub-text">待处理: {{ orderStore.pendingCount }} 单</span>
              </div>
              <el-button type="success" plain size="default" @click="goToOrderList">
                订单管理 <el-icon class="el-icon--right"><ArrowRight /></el-icon>
              </el-button>
            </div>
          </template>

          <div class="order-list-container">
            <el-table
              :data="displayOrders"
              style="width: 100%"
              size="small"
              :border="false"
              :header-cell-style="{ background: '#f5f7fa', color: '#606266' }"
            >
              <el-table-column label="状态" width="80" align="center">
                <template #default="{ row }">
                  <el-tag v-if="row.status === 1" type="danger" size="small" effect="dark"
                    >进行中</el-tag
                  >
                  <el-tag v-else-if="row.status === 2" type="success" size="small" effect="plain"
                    >已完成</el-tag
                  >
                  <el-tag v-else type="info" size="small">取消</el-tag>
                </template>
              </el-table-column>

              <el-table-column prop="tableNumber" label="桌号" width="60" align="center">
                <template #default="{ row }">
                  <span class="table-badge">{{ row.tableNumber }}</span>
                </template>
              </el-table-column>

              <el-table-column
                prop="orderId"
                label="订单号"
                min-width="140"
                show-overflow-tooltip
              />
              <el-table-column prop="orderTime" label="时间" width="90" show-overflow-tooltip>
                <template #default="{ row }">
                  {{ row.orderTime ? row.orderTime.split(' ')[1] : '--' }}
                </template>
              </el-table-column>

              <el-table-column prop="totalAmount" label="金额" align="right" width="80">
                <template #default="{ row }">
                  <span class="price-text">¥{{ row.totalAmount }}</span>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
/* 保持统一的 B端 紫色/白色 卡片风格 */

.employee-home {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.h-full {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.top-section {
  height: 48%;
}
.bottom-section {
  height: 52%;
}

/* 卡片基础 */
:deep(.el-card__body) {
  padding: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
:deep(.el-card__header) {
  padding: 15px 20px;
  border-bottom: 1px solid #ebeef5;
}
.card-header,
.service-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.header-title {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}
.header-subtitle {
  font-size: 12px;
  color: #909399;
  margin-left: 8px;
}

/* 标题组 */
.title-group {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.title-group h3 {
  margin: 0;
  font-size: 18px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.sub-text {
  font-size: 12px;
  color: #909399;
}

/* 特色 Banner & Grid */
.feature-content {
  padding: 20px;
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}
.feature-banner {
  background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%);
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 15px;
}
.feature-banner h3 {
  margin: 0 0 5px 0;
  font-size: 15px;
}
.feature-banner p {
  margin: 0;
  font-size: 12px;
  opacity: 0.9;
}
.feature-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}
.feature-item {
  background: #fffbf0;
  border: 1px solid #faecd8;
  padding: 10px;
  border-radius: 6px;
}
.icon-box {
  color: #d48806;
  margin-bottom: 5px;
}
.text-box h4 {
  margin: 0;
  font-size: 14px;
  font-weight: bold;
  color: #4e3a24;
}
.text-box p {
  margin: 5px 0 0 0;
  font-size: 12px;
  color: #8c6f56;
  line-height: 1.3;
}

/* 通知列表 */
.notice-list {
  padding: 0 20px;
  margin: 0;
  list-style: none;
  overflow-y: auto;
  flex: 1;
}
.notice-item {
  border-bottom: 1px dashed #ebeef5;
  padding: 12px 0;
}
.notice-top {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}
.notice-title {
  font-size: 13px;
  color: #606266;
}
.notice-date {
  font-size: 12px;
  color: #999;
}

/* 推荐菜卡片 */
.order-service {
  border-left: 4px solid #f56c6c;
}
.recommend-container {
  display: flex;
  padding: 20px;
  gap: 15px;
  justify-content: space-between;
  height: 100%;
}
.dish-card {
  flex: 1;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  transition: transform 0.3s;
  cursor: pointer;
  max-width: 32%;
}
.dish-card:hover {
  transform: translateY(-5px);
}
.dish-img-box {
  position: relative;
  height: 120px;
  width: 100%;
}
.dish-img {
  width: 100%;
  height: 100%;
}
.img-error {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  background: #f5f7fa;
  color: #ccc;
  font-size: 12px;
}
.dish-season-tag {
  position: absolute;
  top: 0;
  left: 0;
  background: #f56c6c;
  color: #fff;
  font-size: 12px;
  padding: 2px 6px;
  border-bottom-right-radius: 6px;
}
.dish-info {
  padding: 10px;
  text-align: center;
}
.dish-name {
  font-weight: bold;
  font-size: 14px;
  color: #333;
  margin-bottom: 5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dish-price {
  color: #f56c6c;
  font-weight: bold;
}
.empty-data {
  width: 100%;
  text-align: center;
  color: #999;
  padding-top: 50px;
}

/* 订单预览卡片 */
.manage-service {
  border-left: 4px solid #67c23a;
}
.order-list-container {
  padding: 10px 20px;
  flex: 1;
  overflow: hidden;
}
.table-badge {
  background: #409eff;
  color: #fff;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
}
.price-text {
  color: #f56c6c;
  font-weight: bold;
}
</style>
