import request from '#/request'

export interface ReportListDTO {
  reportId: string
  reportType: number // 0: 利润报表, 1: 菜品频率报表
  generatedTime: string // 生成时间
  startTime: string // 统计开始时间
  endTime: string // 统计结束时间
}

// 2. 生成报表参数
export interface GenerateReportParams {
  reportType: number
  startTime: string
  endTime: string
}

// 3. 详情 - 菜品频率数据c
export interface DishFrequencyDTO {
  dishName: string
  dishCount: number
}

// 4. 详情 - 每日利润数据
export interface DailyProfitDTO {
  date: string
  profit: number
}

// ==========================================
// 接口实现
// ==========================================
let MOCK_REPORT_LIST: ReportListDTO[] = [
  {
    reportId: 'R1001',
    reportType: 1,
    generatedTime: '2025-12-14 10:00:00',
    startTime: '2025-11-01',
    endTime: '2025-11-30',
  },
  {
    reportId: 'R1002',
    reportType: 0,
    generatedTime: '2025-12-13 10:05:00',
    startTime: '2025-10-01',
    endTime: '2025-10-31',
  },
  {
    reportId: 'R1003',
    reportType: 0,
    generatedTime: '2025-12-12 11:30:00',
    startTime: '2025-12-01',
    endTime: '2025-12-11',
  },
]

// 模拟菜品频率数据 (Type 1)
const MOCK_DISH_FREQ: DishFrequencyDTO[] = [
  { dishName: '宫保鸡丁', dishCount: 120 },
  { dishName: '麻婆豆腐', dishCount: 98 },
  { dishName: '酸菜鱼', dishCount: 85 },
  { dish_name: '回锅肉', dish_count: 76 },
  { dish_name: '鱼香肉丝', dish_count: 65 },
  { dish_name: '清炒时蔬', dish_count: 45 },
  { dish_name: '雪花啤酒', dish_count: 350 }, // 饮品
]

// 模拟利润数据 (Type 0) - 生成 30 天的数据
const MOCK_PROFIT_DATA: DailyProfitDTO[] = Array.from({ length: 30 }).map((_, i) => ({
  date: `2025-11-${String(i + 1).padStart(2, '0')}`,
  profit: Math.floor(Math.random() * 5000) + 2000, // 2000~7000 随机利润
}))
/**获取报表 */

export function getReportListApi(): Promise<ReportListDTO[]> {
  // return request({ url: '/api/report/list', method: 'get' })
  return Promise.resolve([...MOCK_REPORT_LIST])
}

/**获得利润表表详细信息 */
export function getProfitDetailApi(reportId: string): Promise<DailyProfitDTO[]> {
  // return request({ url: `/api/report/daily-profit/${reportId}`, method: 'get' })
}
/**获得菜品频率表详细信息 */
export function getDishFrequencyDetailApi(reportId: string): Promise<DishFrequencyDTO[]> {
  // return request({ url: `/api/report/dish-frequency/${reportId}`, method: 'get' })
  return Promise.resolve(MOCK_DISH_FREQ.sort((a, b) => b.dish_count - a.dish_count))
}
/**新建报表 */
export function generateReportApi(data: GenerateReportParams): Promise<unknown> {
  // return request({ url: '/api/report/generate', method: 'post', data })
  // 模拟后端生成过程
  const newReport: ReportListDTO = {
    reportId: `R${Date.now()}`,
    reportType: data.reportType,
    generatedTime: new Date().toLocaleString().replace(/\//g, '-'),
    startTime: data.startTime,
    endTime: data.endTime,
  }
  MOCK_REPORT_LIST.unshift(newReport)
  return Promise.resolve('success')
}
