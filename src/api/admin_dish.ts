import request from '#/request'

// --- 类型定义 ---

export interface DishInfoDTO {
  dishId: string
  dishName: string
  dishImage: string
  price: number
  category: number // 0-热菜, 1-凉菜, 2-饮品, 3-甜点
  status: number // 1-启用, 0-禁用
}

export interface DishSeasonCostDTO {
  dishId: string
  season: number // 1-春, 2-夏, 3-秋, 4-冬
  seasonCost: number
}

// 季节成本列表 (前端展示用)
export interface SeasonCostParams {
  dishId: string
  season: number
  seasonCost: number
}

// ==========================================
// 1. 菜品基础管理 API
// ==========================================

/**
 * 获取所有菜品
 */
export function getDishListApi(): Promise<DishInfoDTO[]> {
  return request({ url: '/api/dish/list', method: 'get' })
}

/**
 * 上传菜品图片
 */
export function uploadDishImageApi(file: File): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: '/api/dish/image',
    method: 'post',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

/**
 * 新增菜品
 * status 默认为 0
 */
export function addDishApi(data: {
  dishName: string
  dishImage: string
  price: number
  category: number
  status: number
}): Promise<unknown> {
  return request({ url: '/api/dish/add', method: 'post', data })
}

/**
 * 编辑菜品
 * 全量传参，status 传原值
 */
export function updateDishApi(data: DishInfoDTO): Promise<unknown> {
  return request({ url: '/api/dish/edit', method: 'post', data })
}

/**
 * 批量删除菜品
 * @param dishIds 逗号分隔的字符串 "id1,id2"
 */
export function deleteDishBatchApi(dishIds: string): Promise<unknown> {
  return request({ url: '/api/dish/delete', method: 'post', params: { dishIds: dishIds } })
}

/**
 * 修改菜品状态
 * @param status 0 或 1
 * @param dishId
 */
export function updateDishStatusApi(status: number, dishId: string): Promise<unknown> {
  return request({ url: `/api/dish/status/${status}`, method: 'post', params: { dishId: dishId } })
}

/**
 * 新增季节成本
 */
export function addSeasonCostApi(data: SeasonCostParams): Promise<unknown> {
  return request({ url: '/api/season/add', method: 'post', data })
}

/**
 * 编辑季节成本
 */
export function updateSeasonCostApi(data: SeasonCostParams): Promise<unknown> {
  return request({ url: '/api/season/edit', method: 'post', data })
}

// ==========================================
// 2. 季节成本管理 API
// ==========================================

/**
 * 获取某菜品的季节成本列表
 */
export function getSeasonCostListApi(dishId: string): Promise<DishSeasonCostDTO[]> {
  return request({ url: `/api/season/${dishId}/list`, method: 'get' })
}

/**
 * 删除季节成本
 */
export function deleteSeasonCostApi(data: { dishId: string; season: number }): Promise<unknown> {
  return request({ url: '/api/season/delete', method: 'post', data })
}
