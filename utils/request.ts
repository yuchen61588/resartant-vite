import axios, { type InternalAxiosRequestConfig, type AxiosResponse } from 'axios'
import { ElMessage } from 'element-plus'
import { userUserStore } from '@/stores/employee/user'

//创建

//创建axios示例
const service = axios.create({
  baseURL: 'http://frp-fun.com:49136',
  timeout: 100000,
  headers: {
    // 明确告诉后端，我发的是 JSON
    'Content-Type': 'application/json; charset=utf-8',
  },
})

//请求拦截器
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    //1. 获取用户 Token
    const userStore = userUserStore()
    if (userStore.token) {
      const rawToken = userStore.token.replace(/^"|"$/g, '')
      // 发送处理干净的 token
      config.headers!['token'] = rawToken
    }
    console.log('请求配置：', config)
    return config
  },
  (error) => {
    let msg = error.message || '请求出错，请稍后重试'

    // 翻译常见的 Axios 错误
    if (msg === 'Network Error') {
      msg = '网络连接失败，请检查网络或跨域配置'
    } else if (msg.includes('timeout')) {
      msg = '请求超时，请稍后重试'
    }

    ElMessage.error(msg)
    return Promise.reject(error) //报错
  },
)

//响应拦截器
service.interceptors.response.use(
  (response: AxiosResponse) => {
    const res = response.data as Api.Result<unknown> //这个是整个的响应数据的data部分 加上这个断言可以获得智能提示，
    if (res.status === 'success') {
      if (res.code === 200) {
        // 2.1 成功

        ElMessage.success(res.info || '操作成功')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return res.data as any // 直接返回数据部分
      } else if (res.code === 401) {
        //强制登出，token过期
        const userStore = userUserStore()
        userStore.logout()
        ElMessage.error('登录状态已过期，请重新登录') // 【修改点】主动提示
        //强制回到登录页
        return Promise.reject(new Error('登录状态已过期，请重新登录'))
      } else {
        return Promise.reject(new Error(res.info || '请求出错，请稍后重试'))
      }
    } else {
      console.log('响应数据异常：', res)
      const errorMsg = res.info || '请求出错，请稍后重试'
      ElMessage.error(errorMsg) // 【关键修改点】在这里加弹窗！
      return Promise.reject(new Error(errorMsg)) // 抛出错误打断后续逻辑
    }
    // 2. 根据业务需求，定制化处理响应
  },
  (error) => {
    // 3. 全局错误信息提示
    ElMessage.error(error.message || '请求出错，请稍后重试')
    return Promise.reject(error)
  },
)

export default service //暴露axios实例 ,不需要加花括号，想怎么叫就怎么叫
