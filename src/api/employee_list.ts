import request from '#/request'

export interface OrderListDTO {
  orderId: string
  orderTime: string // string, 必需 // "YYYY-MM-DD HH:mm:ss"
  tableNumber: number
  serialNumber: number // integer, 必需
  status: number // 1-进行中, 2-已完成
  totalAmount: number
}

export interface HistoryQueryParams {
  dataStr: string // "YYYY-MM-DD"
  pageNo: number
  pageSize: number
}

export interface HistoryResult {
  list: OrderListDTO[]
  total: number
}

export interface OrderDetailItemDTO {
  dishId: string
  dishName: string
  quantity: number
  price: number
}

/**
 * 1. 获取今日所有订单
 */
export function getDailyOrdersApi(dataStr: string): Promise<OrderListDTO[]> {
  真实请求: return request({
    url: '/api/orders/daily',
    method: 'get',
    params: { dataStr: dataStr },
  })
}

/**
 * 2. 获取历史订单 (服务端分页)
 */

export function getHistoryOrdersApi(params: HistoryQueryParams): Promise<HistoryResult> {
  console.log('请求历史订单参数:', params)
  return request({ url: '/api/orders/history', method: 'post', data: params })
}

/**
 * 3. 获取订单详情
 */
export function getOrderDetailApi(orderId: string): Promise<OrderDetailItemDTO[]> {
  console.log('请求订单详情ID:', orderId)
  // 真实请求:
  return request({ url: `/api/orders/${orderId}/details`, method: 'get' })
}

/**
 * 4. 标记订单完成
 * @param orderId
 */
export function finishOrderApi(orderId: string, status: number): Promise<unknown> {
  return request({
    url: `/api/orders/${orderId}/status`,
    method: 'post',
    params: { status: status },
  })
}
