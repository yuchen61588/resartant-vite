<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import {
  DataLine,
  PieChart,
  DocumentAdd,
  Collection,
  Refresh,
  Timer,
  Files,
} from '@element-plus/icons-vue' // ✨ 换了个图标 Files
import * as echarts from 'echarts'

// API
import {
  getReportListApi,
  generateReportApi,
  getDishFrequencyDetailApi,
  getProfitDetailApi,
  type ReportListDTO,
  type DishFrequencyDTO,
  type DailyProfitDTO,
} from '@/api/admin_report'

// Store
import { useReportStore } from '@/stores/employer/report'

const reportStore = useReportStore()

// --- 0. 顶部看板逻辑 (时间) ---
const currentTime = ref('')
let timeInterval: number

const updateTime = () => {
  const now = new Date()
  currentTime.value = now.toLocaleString('zh-CN', {
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

// --- 状态: 报表生成 ---
const showGenerateDialog = ref(false)
const generateForm = reactive({
  reportType: 0,
  dateRange: [] as string[],
})

// --- 状态: 报表详情 ---
const showDetailDialog = ref(false)
const detailLoading = ref(false)
const currentReportInfo = ref<ReportListDTO | null>(null)

// 数据源
const frequencyData = ref<DishFrequencyDTO[]>([])
const profitData = ref<DailyProfitDTO[]>([])

// 利润报表的分页控制
const profitPage = ref(1)
const profitPageSize = ref(7)

// ECharts DOM
const barChartRef = ref<HTMLElement>()
const pieChartRef = ref<HTMLElement>()

// Chart 实例
let myBarChart: echarts.ECharts | null = null
let myPieChart: echarts.ECharts | null = null

// --- 业务逻辑: 列表加载 ---
const loadReports = async () => {
  reportStore.setLoading(true)
  try {
    const res = await getReportListApi()
    res.sort((a, b) => new Date(b.generatedTime).getTime() - new Date(a.generatedTime).getTime())
    reportStore.setReportList(res)
  } finally {
    reportStore.setLoading(false)
  }
}

// --- 业务逻辑: 生成报表 ---
const handleOpenGenerate = () => {
  generateForm.reportType = 0
  generateForm.dateRange = []
  showGenerateDialog.value = true
}

const handleSubmitGenerate = async () => {
  if (!generateForm.dateRange || generateForm.dateRange.length !== 2) {
    ElMessage.warning('请选择统计时间范围')
    return
  }

  try {
    const params = {
      reportType: generateForm.reportType,
      startTime: generateForm.dateRange[0]!,
      endTime: generateForm.dateRange[1]!,
    }
    await generateReportApi(params)
    ElMessage.success('报表生成成功')
    showGenerateDialog.value = false
    loadReports()
  } catch (error) {
    ElMessage.error('生成失败')
  }
}

// --- 业务逻辑: 查看详情 ---
const handleViewDetail = async (row: ReportListDTO) => {
  currentReportInfo.value = row
  showDetailDialog.value = true
  detailLoading.value = true

  frequencyData.value = []
  profitData.value = []
  profitPage.value = 1

  try {
    if (row.reportType === 1) {
      const res = await getDishFrequencyDetailApi(row.reportId)
      frequencyData.value = res
      await nextTick()
      renderFrequencyCharts()
    } else {
      const res = await getProfitDetailApi(row.reportId)
      profitData.value = res
      await nextTick()
      await nextTick()
      renderProfitChart()
    }
  } catch (e) {
    console.error(e)
    ElMessage.error('获取详情失败')
  } finally {
    detailLoading.value = false
  }
}

// 渲染: 频率报表
const renderFrequencyCharts = () => {
  if (!barChartRef.value || !pieChartRef.value) return
  if (myBarChart) myBarChart.dispose()
  if (myPieChart) myPieChart.dispose()
  // 确保数据不为空
  const data = frequencyData.value.filter((i) => i && i.dishName && i.dishCount !== undefined)
  if (data.length === 0) return
  myBarChart = echarts.init(barChartRef.value)
  myPieChart = echarts.init(pieChartRef.value)

  const names = data.map((i) => i.dishName || '未知菜品') // 增加兜底
  const counts = data.map((i) => i.dishCount)

  myBarChart.setOption({
    title: { text: '热销菜品排行', left: 'center' },
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '15%', bottom: '3%', containLabel: true },
    xAxis: { type: 'value' },
    yAxis: {
      type: 'category',
      data: [...names].reverse(),
    },
    series: [
      {
        type: 'bar',
        data: [...counts].reverse(),
        itemStyle: { color: '#409EFF' },
        label: { show: true, position: 'right' },
      },
    ],
  })

  myPieChart.setOption({
    title: { text: '销量占比', left: 'center' },
    tooltip: { trigger: 'item' },
    legend: { bottom: '0%' },
    series: [
      {
        name: '销量',
        type: 'pie',
        radius: '50%',
        data: frequencyData.value.map((i) => ({ value: i.dish_count, name: i.dish_name })),
        emphasis: {
          itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0, 0, 0, 0.5)' },
        },
      },
    ],
  })
}

// 渲染: 利润报表
const renderProfitChart = () => {
  if (!barChartRef.value) return
  if (myBarChart) myBarChart.dispose()

  myBarChart = echarts.init(barChartRef.value)

  const start = (profitPage.value - 1) * profitPageSize.value
  const end = start + profitPageSize.value
  const pageData = profitData.value.slice(start, end)

  const dates = pageData.map((i) => i.date)
  const profits = pageData.map((i) => i.profit)

  myBarChart.setOption({
    title: { text: '每日利润趋势', left: 'center' },
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category', data: dates },
    yAxis: { type: 'value', name: '金额 (元)' },
    series: [
      {
        data: profits,
        type: 'bar',
        itemStyle: { color: '#67C23A' },
        barWidth: '40%',
        label: { show: true, position: 'top' },
      },
    ],
  })
}

const handleProfitPageChange = (val: number) => {
  profitPage.value = val
  renderProfitChart()
}

// 生命周期
onMounted(() => {
  updateTime()
  timeInterval = setInterval(updateTime, 1000)

  loadReports()
  window.addEventListener('resize', () => {
    myBarChart?.resize()
    myPieChart?.resize()
  })
})

onUnmounted(() => {
  clearInterval(timeInterval)
})
</script>

<template>
  <div class="report-container">
    <div class="dashboard-header">
      <el-card shadow="hover" class="dashboard-card">
        <div class="dashboard-content">
          <div class="dash-section left-section">
            <div class="time-display">
              <el-icon class="mr-2"><Timer /></el-icon> {{ currentTime }}
            </div>
            <div class="status-box">
              <span class="label">报表中心状态：</span>
              <el-tag type="success" effect="dark" class="status-tag">就绪</el-tag>
              <span class="desc-text">所有历史数据已归档</span>
            </div>
          </div>

          <div class="dash-section mid-section">
            <div class="stat-item">
              <div class="stat-icon-bg bg-blue">
                <el-icon><Collection /></el-icon>
              </div>
              <div class="stat-text">
                <div class="stat-num">{{ reportStore.totalReports }}</div>
                <div class="stat-label">累计报表总数</div>
              </div>
            </div>

            <el-divider direction="vertical" class="stat-divider" />

            <div class="stat-item">
              <div class="stat-icon-bg bg-purple">
                <el-icon><Files /></el-icon>
              </div>
              <div class="stat-text">
                <div class="stat-num">8</div>
                <div class="stat-label">本月生成量</div>
              </div>
            </div>
          </div>

          <div class="dash-section right-section">
            <el-button
              type="primary"
              size="large"
              class="gen-btn"
              :icon="DocumentAdd"
              @click="handleOpenGenerate"
            >
              生成新报表
            </el-button>
            <div class="btn-tip">统计范围：利润 / 菜品热度</div>
          </div>
        </div>
      </el-card>
    </div>

    <div class="list-section">
      <el-card shadow="never" class="table-card">
        <template #header>
          <div class="card-header">
            <span class="table-title">📊 报表归档记录</span>
            <el-button circle :icon="Refresh" @click="loadReports" />
          </div>
        </template>

        <el-table
          :data="reportStore.reportList"
          stripe
          style="width: 100%"
          v-loading="reportStore.loading"
        >
          <el-table-column prop="generatedTime" label="生成时间" width="180">
            <template #default="{ row }">
              <span class="font-mono">{{ row.generatedTime }}</span>
            </template>
          </el-table-column>

          <el-table-column label="报表类型" width="150">
            <template #default="{ row }">
              <el-tag v-if="row.reportType === 0" type="success" effect="light">
                <el-icon><DataLine /></el-icon> 利润报表
              </el-tag>
              <el-tag v-else type="primary" effect="light">
                <el-icon><PieChart /></el-icon> 频率报表
              </el-tag>
            </template>
          </el-table-column>

          <el-table-column label="统计周期" min-width="200">
            <template #default="{ row }">
              <span class="date-range"
                >{{ row.startTime }} <span class="to">至</span> {{ row.endTime }}</span
              >
            </template>
          </el-table-column>

          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link @click="handleViewDetail(row)"> 查看详情 </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </div>

    <el-dialog v-model="showGenerateDialog" title="生成报表" width="500px">
      <el-form :model="generateForm" label-width="80px">
        <el-form-item label="报表类型">
          <el-radio-group v-model="generateForm.reportType">
            <el-radio-button :label="0">利润报表</el-radio-button>
            <el-radio-button :label="1">频率报表</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="统计时间">
          <el-date-picker
            v-model="generateForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showGenerateDialog = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitGenerate">确认生成</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="showDetailDialog"
      :title="currentReportInfo?.reportType === 0 ? '利润报表详情' : '菜品点单频率详情'"
      width="800px"
      align-center
      destroy-on-close
    >
      <div v-loading="detailLoading" class="detail-container">
        <div class="detail-meta" v-if="currentReportInfo">
          <span class="meta-item"
            >统计区间: <strong>{{ currentReportInfo.startTime }}</strong> ~
            <strong>{{ currentReportInfo.endTime }}</strong></span
          >
        </div>

        <div v-if="currentReportInfo?.reportType === 1" class="charts-wrapper frequency-charts">
          <div ref="barChartRef" class="chart-box large"></div>
          <div ref="pieChartRef" class="chart-box medium"></div>
        </div>

        <div v-if="currentReportInfo?.reportType === 0" class="charts-wrapper profit-charts">
          <div ref="barChartRef" class="chart-box large"></div>

          <div class="chart-pagination" v-if="profitData.length > 0">
            <el-pagination
              v-model:current-page="profitPage"
              :page-size="profitPageSize"
              layout="prev, pager, next"
              :total="profitData.length"
              background
              small
              @current-change="handleProfitPageChange"
            />
            <span class="page-tip"
              >总共 {{ profitData.length }} 天数据，当前显示第 {{ profitPage }} 页</span
            >
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped>
.report-container {
  padding: 15px;
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #f5f7fa;
  gap: 15px;
}

/* --- 顶部 Dashboard 样式 --- */
.dashboard-header {
  height: 120px;
  flex-shrink: 0;
}
.dashboard-card {
  height: 100%;
  background: linear-gradient(to right, #ffffff, #fcfcfc);
  border: none;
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

/* 左侧：时间 */
.dash-section {
  padding: 0 10px;
}
.left-section {
  width: 30%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  border-right: 1px dashed #e4e7ed;
}
.time-display {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-family: monospace;
}
.mr-2 {
  margin-right: 10px;
}
.status-box {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.label {
  font-size: 13px;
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

/* 中间：统计 */
.mid-section {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 40px;
}
.stat-item {
  display: flex;
  align-items: center;
  gap: 15px;
}
.stat-icon-bg {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: #fff;
}
.bg-blue {
  background: linear-gradient(135deg, #409eff, #79bbff);
  box-shadow: 0 4px 10px rgba(64, 158, 255, 0.3);
}
.bg-purple {
  background: linear-gradient(135deg, #9b59b6, #d2b4de);
  box-shadow: 0 4px 10px rgba(155, 89, 182, 0.3);
}
.stat-text {
  display: flex;
  flex-direction: column;
}
.stat-num {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
  line-height: 1.2;
}
.stat-label {
  font-size: 12px;
  color: #909399;
}
.stat-divider {
  height: 40px;
  border-color: #eee;
}

/* 右侧：按钮 */
.right-section {
  width: 25%;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
}
.gen-btn {
  width: 140px;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.3);
}
.btn-tip {
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
}

/* 列表区域 */
.list-section {
  flex: 1;
  overflow: hidden;
}
.table-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  border: none;
}
:deep(.table-card .el-card__body) {
  flex: 1;
  overflow: hidden;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.table-title {
  font-weight: bold;
  font-size: 15px;
  color: #303133;
}
.font-mono {
  font-family: monospace;
}
.date-range {
  color: #606266;
  font-family: monospace;
}
.to {
  color: #909399;
  margin: 0 5px;
}

/* 弹窗及图表 */
.detail-meta {
  background: #f4f4f5;
  padding: 10px;
  border-radius: 6px;
  margin-bottom: 20px;
  text-align: center;
  color: #606266;
  font-size: 14px;
}
.charts-wrapper {
  display: flex;
  flex-direction: column;
  gap: 30px;
  align-items: center;
}
.chart-box {
  width: 100%;
}
.chart-box.large {
  height: 400px;
}
.chart-box.medium {
  height: 350px;
}
.chart-pagination {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding-top: 15px;
  border-top: 1px dashed #eee;
}
.page-tip {
  font-size: 12px;
  color: #999;
}
</style>
