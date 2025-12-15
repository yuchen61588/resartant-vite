<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, reactive, watch, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { CircleCheck, View, Dish, Refresh, Timer } from '@element-plus/icons-vue'
import * as echarts from 'echarts' // 需安装: npm install echarts

// API
import {
  getDailyOrdersApi,
  getHistoryOrdersApi, // 组件内直接调用
  getOrderDetailApi,
  finishOrderApi,
  type OrderListDTO,
  type OrderDetailItemDTO,
  type HistoryQueryParams,
} from '@/api/employee_list'

// Store
import { useHistoryOrderStore } from '@/stores/employee/order/order_history'

// Constants
import { getBusinessStatus } from '@/constants/business'

// --- 0. 顶部看板逻辑 (时间 + ECharts) ---

// --- 1. 今日订单逻辑 (左侧) ---
const dailyLoading = ref(false)
const allDailyOrders = ref<OrderListDTO[]>([])
const dailyPage = ref(1)
const dailyPageSize = ref(8)

const displayDailyOrders = computed(() => {
  const start = (dailyPage.value - 1) * dailyPageSize.value
  const end = start + dailyPageSize.value
  return allDailyOrders.value.slice(start, end)
})

const currentTime = ref('')
let timeInterval: number
const chartRef = ref<HTMLElement>() // 图表容器 DOM
let myChart: echarts.ECharts | null = null

// 更新时间
const updateTime = () => {
  const now = new Date()
  currentTime.value = now.toLocaleString('zh-CN', {
    hour12: false,
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

// 计算当前排队(进行中)数量
const pendingCount = computed(() => {
  return allDailyOrders.value.filter((i) => i.status === 1).length
})

// 计算当前繁忙状态对象
const currentStatus = computed(() => {
  return getBusinessStatus(pendingCount.value)
})

// 初始化/更新图表
const initOrUpdateChart = () => {
  if (!chartRef.value) return

  // 如果没初始化过，就 init
  if (!myChart) {
    myChart = echarts.init(chartRef.value)
  }

  // 仪表盘配置
  const option = {
    series: [
      {
        type: 'gauge',
        startAngle: 180,
        endAngle: 0,
        min: 0,
        max: 30, // 假设30单是满负荷
        splitNumber: 6,
        radius: '120%', // 原来是 100%，放大到 120%
        center: ['50%', '75%'], // 原来是 70%，稍微往下移一点，因为半圆变大了
        itemStyle: {
          color: currentStatus.value.color, // 指针颜色跟随状态
        },
        progress: {
          show: true,
          width: 10,
        },
        pointer: {
          show: true,
          length: '60%',
          width: 5,
        },
        axisLine: {
          lineStyle: {
            width: 10,
            color: [
              [0.2, '#67C23A'], // 空闲绿色
              [0.5, '#409EFF'], // 正常蓝色
              [0.7, '#E6A23C'], // 繁忙橙色
              [1, '#F56C6C'], // 爆单红色
            ],
          },
        },
        axisTick: { show: false },
        splitLine: { length: 5, lineStyle: { width: 1, color: '#999' } },
        axisLabel: { distance: 15, color: '#999', fontSize: 10 },
        title: { show: false },
        detail: {
          valueAnimation: true,
          fontSize: 20,
          offsetCenter: [0, '30%'],
          formatter: '{value} 单',
          color: '#333',
          fontWeight: 'bold',
        },
        data: [
          {
            value: pendingCount.value,
            name: '待处理',
          },
        ],
      },
    ],
  }
  myChart.setOption(option)
}

// 监听数据变化，刷新图表
watch(pendingCount, () => {
  // nextTick 确保数据更新后 DOM 准备好再渲染
  nextTick(() => {
    initOrUpdateChart()
  })
})

const getTodayDateStr = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const loadDailyOrders = async () => {
  dailyLoading.value = true
  try {
    const todayStr = getTodayDateStr()
    const res = await getDailyOrdersApi(todayStr)
    allDailyOrders.value = res.sort(
      (a, b) => new Date(b.orderTime).getTime() - new Date(a.orderTime).getTime(),
    )
  } finally {
    dailyLoading.value = false
  }
}

const getYesterdayStr = () => {
  const date = new Date()
  date.setTime(date.getTime() - 24 * 60 * 60 * 1000)
  return date.toISOString().split('T')[0]
}

// --- 2. 历史订单逻辑 (右侧) ---
const historyStore = useHistoryOrderStore()
const historyDate = ref(getYesterdayStr())

const disabledDate = (time: Date) => {
  return time.getTime() > Date.now() - 8.64e7
}

const loadHistoryOrders = async (page = 1) => {
  if (!historyDate.value) return
  historyStore.setLoading(true)
  historyStore.setQueryCondition(historyDate.value, page)

  try {
    const params: HistoryQueryParams = {
      dataStr: historyDate.value,
      pageNo: page,
      pageSize: historyStore.pageSize,
    }
    const res = await getHistoryOrdersApi(params)
    historyStore.setData(res.list, res.total)
  } catch (error) {
    console.error('获取历史订单失败', error)
    ElMessage.error('获取历史数据失败')
  } finally {
    historyStore.setLoading(false)
  }
}

const handleDateChange = () => {
  loadHistoryOrders(1)
}

// --- 3. 详情弹窗逻辑 ---
const showDetailDialog = ref(false)
const detailLoading = ref(false)
const currentDetail = reactive({
  orderId: '',
  tableNumber: 0,
  serialNumber: 0,
  totalAmount: 0,
  list: [] as OrderDetailItemDTO[],
})

const handleViewDetail = async (order: OrderListDTO) => {
  showDetailDialog.value = true
  detailLoading.value = true
  currentDetail.orderId = order.orderId
  currentDetail.tableNumber = order.tableNumber
  currentDetail.serialNumber = order.serialNumber
  currentDetail.totalAmount = order.totalAmount
  currentDetail.list = []

  try {
    const res = await getOrderDetailApi(order.orderId)
    currentDetail.list = res
  } finally {
    detailLoading.value = false
  }
}

// --- 4. 完成订单逻辑 ---
const handleFinishOrder = (order: OrderListDTO, type: 'daily' | 'history') => {
  ElMessageBox.confirm(`确认将 [流水号:${order.serialNumber}] 设为已完成吗？`, '操作确认', {
    confirmButtonText: '确定完成',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      await finishOrderApi(order.orderId, '2')
      ElMessage.success('操作成功')
      if (type === 'daily') {
        loadDailyOrders()
      } else {
        loadHistoryOrders(historyStore.currentPage)
      }
    } catch (e) {
      console.error(e)
    }
  })
}

// --- 生命周期 ---
onMounted(() => {
  updateTime()
  timeInterval = setInterval(updateTime, 1000)

  loadDailyOrders().then(() => {
    // 数据加载完后初始化图表
    initOrUpdateChart()
  })

  loadHistoryOrders(1)

  // 窗口缩放时自适应图表
  window.addEventListener('resize', () => myChart?.resize())
})

onUnmounted(() => {
  clearInterval(timeInterval)
  window.removeEventListener('resize', () => myChart?.resize())
  myChart?.dispose()
})
</script>

<template>
  <div class="list-manage-container">
    <div class="dashboard-header">
      <el-card shadow="hover" class="dashboard-card">
        <div class="dashboard-content">
          <div class="dash-section left-section">
            <div class="time-display">
              <el-icon class="mr-2"><Timer /></el-icon> {{ currentTime }}
            </div>
            <div class="status-box">
              <span class="label">当前运营状态：</span>
              <el-tag :color="currentStatus.color" effect="dark" class="status-tag">
                {{ currentStatus.label }}
              </el-tag>
              <span class="desc-text">{{ currentStatus.desc }}</span>
            </div>
          </div>

          <div class="dash-section mid-section">
            <div class="stat-item">
              <div class="stat-num">{{ allDailyOrders.length }}</div>
              <div class="stat-label">今日总单</div>
            </div>
            <el-divider direction="vertical" class="stat-divider" />
            <div class="stat-item">
              <div class="stat-num highlight">{{ pendingCount }}</div>
              <div class="stat-label">待处理</div>
            </div>
            <el-divider direction="vertical" class="stat-divider" />
            <div class="stat-item">
              <div class="stat-num text-success">{{ allDailyOrders.length - pendingCount }}</div>
              <div class="stat-label">已完成</div>
            </div>
          </div>

          <div class="dash-section right-section">
            <div class="chart-title">后厨压力指数</div>
            <div ref="chartRef" class="chart-box"></div>
          </div>
        </div>
      </el-card>
    </div>

    <div class="lists-body">
      <el-row :gutter="20" class="main-row">
        <el-col :span="12" class="col-panel">
          <el-card shadow="never" class="panel-card daily-card">
            <template #header>
              <div class="card-header">
                <div class="header-left">
                  <span class="title">📅 今日实况</span>
                  <el-tag size="small" type="danger" effect="plain" class="ml-2"> 进行中 </el-tag>
                </div>
                <el-button circle :icon="Refresh" size="small" @click="loadDailyOrders" />
              </div>
            </template>

            <div class="table-wrapper" v-loading="dailyLoading">
              <el-table :data="displayDailyOrders" style="width: 100%" height="100%" stripe>
                <el-table-column width="50" align="center">
                  <template #default="{ row }">
                    <div class="status-dot" :class="row.status === 1 ? 'active' : 'done'"></div>
                  </template>
                </el-table-column>

                <el-table-column prop="serialNumber" label="流水" width="60" align="center">
                  <template #default="{ row }">#{{ row.serialNumber }}</template>
                </el-table-column>

                <el-table-column prop="tableNumber" label="桌号" width="60" align="center">
                  <template #default="{ row }">
                    <span class="table-badge">{{ row.tableNumber }}</span>
                  </template>
                </el-table-column>

                <el-table-column
                  prop="orderTime"
                  label="时间"
                  min-width="150"
                  show-overflow-tooltip
                >
                  <template #default="{ row }">
                    <span class="time-font">{{ row.orderTime.split(' ')[1] }}</span>
                  </template>
                </el-table-column>

                <el-table-column label="操作" width="130" align="right">
                  <template #default="{ row }">
                    <el-button
                      type="primary"
                      link
                      size="small"
                      :icon="View"
                      @click="handleViewDetail(row)"
                      >详情</el-button
                    >
                    <el-button
                      v-if="row.status === 1"
                      type="success"
                      link
                      size="small"
                      :icon="CircleCheck"
                      @click="handleFinishOrder(row, 'daily')"
                      >完成</el-button
                    >
                  </template>
                </el-table-column>
              </el-table>
            </div>

            <div class="pagination-box">
              <el-pagination
                v-model:current-page="dailyPage"
                :page-size="dailyPageSize"
                layout="prev, pager, next"
                :total="allDailyOrders.length"
                small
                background
              />
            </div>
          </el-card>
        </el-col>

        <el-col :span="12" class="col-panel">
          <el-card shadow="never" class="panel-card history-card">
            <template #header>
              <div class="card-header">
                <span class="title">📜 历史归档</span>
                <el-date-picker
                  v-model="historyDate"
                  type="date"
                  placeholder="选择日期"
                  format="YYYY-MM-DD"
                  value-format="YYYY-MM-DD"
                  size="small"
                  style="width: 140px"
                  :clearable="false"
                  @change="handleDateChange"
                  :disabled-date="disabledDate"
                />
              </div>
            </template>

            <div class="table-wrapper" v-loading="historyStore.loading">
              <el-table :data="historyStore.historyList" style="width: 100%" height="100%" stripe>
                <el-table-column prop="serialNumber" label="流水" width="60" align="center" />
                <el-table-column prop="tableNumber" label="桌号" width="60" align="center" />

                <el-table-column prop="totalAmount" label="金额" width="90" align="right">
                  <template #default="{ row }">
                    <span style="font-weight: bold; color: #606266">¥{{ row.totalAmount }}</span>
                  </template>
                </el-table-column>

                <el-table-column
                  prop="orderTime"
                  label="时间"
                  min-width="150"
                  show-overflow-tooltip
                >
                  <template #default="{ row }">
                    <span class="time-font">{{ row.orderTime.split(' ')[1] }}</span>
                  </template>
                </el-table-column>

                <el-table-column label="状态" width="80" align="center">
                  <template #default="{ row }">
                    <el-tag v-if="row.status === 2" type="info" size="small" effect="plain"
                      >已完成</el-tag
                    >
                    <el-tag v-else-if="row.status === 1" type="warning" size="small" effect="plain"
                      >进行中</el-tag
                    >
                    <el-tag v-else type="info" size="small">取消</el-tag>
                  </template>
                </el-table-column>

                <el-table-column label="操作" width="120" align="right">
                  <template #default="{ row }">
                    <el-button
                      type="primary"
                      link
                      size="small"
                      :icon="View"
                      @click="handleViewDetail(row)"
                      >详情</el-button
                    >
                    <el-button
                      v-if="row.status === 1"
                      type="success"
                      link
                      size="small"
                      :icon="CircleCheck"
                      @click="handleFinishOrder(row, 'history')"
                      >补结</el-button
                    >
                  </template>
                </el-table-column>
              </el-table>
            </div>

            <div class="pagination-box">
              <el-pagination
                v-model:current-page="historyStore.currentPage"
                v-model:page-size="historyStore.pageSize"
                layout="total, prev, pager, next"
                :total="historyStore.total"
                small
                background
                @current-change="(val) => loadHistoryOrders(val)"
              />
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <el-dialog
      v-model="showDetailDialog"
      title="订单详情"
      width="480px"
      destroy-on-close
      align-center
      class="custom-detail-dialog"
    >
      <div class="detail-container" v-loading="detailLoading">
        <div class="detail-header">
          <div class="dh-row">
            <span class="dh-label">订单号</span>
            <span class="dh-val font-mono">{{ currentDetail.orderId }}</span>
          </div>
          <div class="dh-row mt-2">
            <span class="dh-label">桌号/流水</span>
            <span class="dh-val highlight"
              >{{ currentDetail.tableNumber }}号桌 / #{{ currentDetail.serialNumber }}</span
            >
          </div>
        </div>

        <div class="dish-list-title">菜品明细</div>

        <div class="dish-scroll-list">
          <div v-for="(item, idx) in currentDetail.list" :key="idx" class="dish-item">
            <div class="di-left">
              <el-icon class="di-icon"><Dish /></el-icon>
              <div class="di-name">{{ item.dishName }}</div>
            </div>
            <div class="di-right">
              <span class="di-qty">x{{ item.quantity }}</span>
              <span class="di-price">¥{{ item.price }}</span>
            </div>
          </div>
        </div>

        <div class="detail-footer">
          <div class="df-text">订单总计</div>
          <div class="df-price">¥{{ currentDetail.totalAmount.toFixed(2) }}</div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped>
/* 核心布局调整：改为上下结构 */
.list-manage-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  gap: 15px;
}

/* 顶部看板样式 */
.dashboard-header {
  height: 180px; /* 固定高度 */
  flex-shrink: 0;
}
.dashboard-card {
  height: 100%;
  background: linear-gradient(to right, #ffffff, #f9fafc);
}
:deep(.dashboard-card .el-card__body) {
  height: 100%;
  padding: 0 20px;
}
.dashboard-content {
  display: flex;
  height: 100%;
  align-items: center;
}

/* 看板-左侧 */
.dash-section {
  padding: 10px;
}
.left-section {
  width: 30%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  border-right: 1px dashed #e4e7ed;
}
.time-display {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}
.mr-2 {
  margin-right: 8px;
}

.status-box {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.label {
  font-size: 14px;
  color: #909399;
}
.status-tag {
  border: none;
  font-weight: bold;
}
.desc-text {
  font-size: 12px;
  color: #999;
}

/* 看板-中间 */
.mid-section {
  width: 40%;
  display: flex;
  justify-content: center;
  align-items: center;
}
.stat-item {
  text-align: center;
  padding: 0 30px;
}
.stat-num {
  font-size: 32px;
  font-weight: bold;
  color: #303133;
  line-height: 1.2;
}
.stat-num.highlight {
  color: #f56c6c;
}
.stat-num.text-success {
  color: #67c23a;
}
.stat-label {
  font-size: 13px;
  color: #909399;
  margin-top: 5px;
}
.stat-divider {
  height: 50px;
}

/* 看板-右侧 */
.right-section {
  width: 30%;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
}
.chart-title {
  position: absolute;
  top: 5px;
  left: 10px;
  font-size: 12px;
  color: #909399;
  font-weight: bold;
}
.chart-box {
  width: 100%;
  height: 160px; /* 控制图表高度 */
}

/* 下方列表区域 - 撑满剩余空间 */
.lists-body {
  flex: 1;
  overflow: hidden;
}

/* 以下复用之前的样式 */
.main-row {
  height: 100%;
}
.col-panel {
  height: 100%;
}

.panel-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  border: none;
}
.daily-card {
  border-right: 1px solid #e4e7ed;
}
.history-card {
  background-color: #fafafa;
}

:deep(.panel-card .el-card__body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
}
:deep(.panel-card .el-card__header) {
  padding: 12px 15px;
  background: #fff;
  border-bottom: 1px solid #ebeef5;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-left {
  display: flex;
  align-items: center;
}
.title {
  font-weight: bold;
  font-size: 15px;
  color: #303133;
}

.table-wrapper {
  flex: 1;
  overflow: hidden;
}
.time-font {
  font-family: monospace;
  font-size: 12px;
  color: #909399;
}
.table-badge {
  background: #f0f2f5;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: bold;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin: 0 auto;
}
.status-dot.active {
  background-color: #f56c6c;
  box-shadow: 0 0 0 2px rgba(245, 108, 108, 0.2);
}
.status-dot.done {
  background-color: #c0c4cc;
}

.pagination-box {
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border-top: 1px solid #ebeef5;
}

/* 详情弹窗 CSS (保持不变) */
.detail-header {
  background: #f5f7fa;
  padding: 15px;
  border-radius: 6px;
  margin-bottom: 15px;
}
.dh-row {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
}
.mt-2 {
  margin-top: 8px;
}
.dh-label {
  color: #606266;
}
.dh-val {
  color: #303133;
  font-weight: 500;
}
.font-mono {
  font-family: monospace;
}
.highlight {
  color: #409eff;
  font-weight: bold;
}
.dish-list-title {
  font-size: 13px;
  color: #909399;
  margin-bottom: 8px;
  padding-left: 5px;
  border-left: 3px solid #409eff;
}
.dish-scroll-list {
  max-height: 280px;
  overflow-y: auto;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 0 10px;
}
.dish-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px dashed #eee;
}
.dish-item:last-child {
  border-bottom: none;
}
.di-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.di-icon {
  color: #e6a23c;
}
.di-name {
  font-size: 14px;
  color: #333;
}
.di-right {
  font-family: monospace;
}
.di-qty {
  margin-right: 15px;
  font-weight: bold;
  color: #333;
}
.di-price {
  color: #606266;
}
.detail-footer {
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid #ebeef5;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.df-text {
  font-size: 14px;
  color: #606266;
}
.df-price {
  font-size: 20px;
  font-weight: bold;
  color: #f56c6c;
}
</style>
