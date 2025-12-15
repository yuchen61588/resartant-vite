import request from '#/request'

//[DishInfo] 菜色信息表 + [DishSeasonCost] 菜色季节成本表
export interface DishInfoDTO {
  dishId: string // 菜色编号 (PK, char(8))
  dishName: string // 菜色名称 (char(20))
  dishImage: string // 菜色图片URL (char(255))
  Price: number // 售价 (DECIMAL(10,2))
  Category: number // 类别 0表示热菜、1表示凉菜、2表示饮品、3表示甜点
}

// 活跃订单概览 (订单管理模块预览)
export interface HomeOrderDTO {
  orderId: string // string, 必需
  orderTime: string // string, 必需
  tableNumber: number // integer, 必需
  serialNumber: number // integer, 必需
  status: number // integer, 必需 (1-进行中, 2-已完成)
  totalAmount: number // number, 必需
}
// --- 1. MOCK 数据 (特意构造了重复ID和多季节数据) ---

/**
 *获取所有菜品,没有参数传递
 */

export function getRecommendDishes(seasonInt: number): Promise<DishInfoDTO[]> {
  console.log('请求季节参数：', seasonInt)
  return request({ url: '/api/menu/recommend', method: 'get', params: { season: seasonInt } })

  // console.warn('使用模拟数据')
  // return Promise.resolve(MOCK_RECOMMENDS)
}
/**
 * 获取指定日期的订单列表
 * 场景：首页预览、开台页判断占用
 * @param dateStr 前端发送的日期，格式 "YYYY-MM-DD"
 */
export function getActiveOrders(dateStr: string): Promise<HomeOrderDTO[]> {
  console.log('请求日期：', dateStr)
  return request({ url: '/api/orders/daily', method: 'get', params: { dataStr: dateStr } })

  //console.warn('使用模拟数据')
  //return Promise.resolve(MOCK_HOME_ORDERS)
}
