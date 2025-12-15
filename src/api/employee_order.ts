import request from '#/request'

// --- 类型定义 ---

// 1. 菜单 DTO (后端返回的指定季节的完整菜单)
export interface MenuDishDTO {
  dishId: string
  dishName: string
  dishImage: string
  price: number
  category: number // Integer
}

// 2. 订单 DTO
export interface OrderDTO {
  orderId: string
  orderTime: string
  tableNumber: number
  serialNumber: number
  status: number // 1-进行中, 2-已完成
  totalAmount: number
}

// ==========================================
// 2. 提交订单相关 DTO (核心修改：两步走)
// ==========================================

// --- 第一步：创建主订单参数 ---
export interface CreateMainOrderParams {
  tableNumber: number // 桌号
  totalAmount: number // 总金额 (前端计算好发给后端)
  orderTime: string // 下单时间 "YYYY-MM-DD HH:mm:ss"
}

// --- 第一步：返回结果 ---
export interface CreateMainOrderResult {
  orderId: string // 后端生成的主键
  serialNumber: number // 后端生成的流水号
}

// --- 第二步：订单明细项 ---
export interface OrderDetailItem {
  quantity: number // 数量
  price: number // 下单时售价 (根据你的描述，这里传总售价或单价，看后端具体约定，通常传单价，但按你要求传售价)
}

/**
 * 获取特定季节的菜单
 */

export function getMenuBySeasonApi(seasonInt: number): Promise<MenuDishDTO[]> {
  console.log('请求季节参数：', seasonInt)
  return request({ url: '/api/menu/list', method: 'get', params: { season: seasonInt } })
}

/**请求每天的订单，保证实时性 */
export function getActiveOrders(dateStr: string): Promise<OrderDTO[]> {
  console.log('请求日期：', dateStr)
  return request({ url: '/api/orders/daily', method: 'get', params: { dataStr: dateStr } })
}

/**
 * 第一步：创建主订单
 * 输入：桌号、总金额、时间
 * 输出：orderId, serialNumber
 */
export function createMainOrderApi(data: CreateMainOrderParams): Promise<CreateMainOrderResult> {
  return request({
    url: '/api/orders/add', // 假设的路径
    method: 'post',
    data,
  })
}

/**
 * 第二步：批量添加订单明细
 * 输入：明细数组 (包含 orderId, dishId, quantity, priceAtOrder)
 * 输出：String (Message)
 */
export function addOrderDetailsApi(orderId: string, data: OrderDetailItem[]): Promise<unknown> {
  return request({
    url: `/api/orders/${orderId}/details`, // 假设的路径
    method: 'post',
    data,
  })
}
