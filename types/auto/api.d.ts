//忽略any检查
export {}
declare global {
  namespace Api {
    // 1. 基础响应结构 (最常用的外壳)
    // 后端通常返回: { code: 200, message: "成功", data: { ... } }
    // T 默认为 any，表示 data 里的具体数据类型
    interface Result<T = unknown> {
      code: number // 状态码，例如 200 成功，401 未登录
      data: T // 具体业务数据
      info: string // 提示信息
      status?: string // 可选：有些后端会多返回一个 boolean 标识
    } // 2. 分页响应结构 (做列表页非常重要)
    // 后端分页通常返回: { code: 200, data: { records: [], total: 100, current: 1, size: 10 } }

    interface PageResult<T = unknown> {
      list: T[] // 数据列表 (有的后端字段叫 records 或 rows)
      total: number // 总条数 (用于 ElementPlus 分页组件)
      pageNum?: number // 当前页码 (可选)
      pageSize?: number // 每页条数 (可选)
    } // 3. 分页查询参数 (前端传给后端的通用参数)

    interface PageParam {
      pageNum: number // 第几页
      pageSize: number // 每页多少条
      keyword?: string // 搜索关键字 (可选)
      [key: string]: unknown // 允许添加其他动态查询参数
    }
  } // <-- 闭合 namespace Api
} // <-- 闭合 declare global
