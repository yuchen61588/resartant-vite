import request from '#/request'

//登录请求字段
export interface LoginParams {
  username: string //用户名
  password: string //密码
}

//注册请求字段
export interface ResisterParams {
  username: string // 用户名
  password: string // 密码
  email: string //电子邮箱
  avatar?: string //图像路径URL
  role: number //权限角色 1为员工 2为管理员
}

//重置密码请求字段
export interface ResetPasswordParams {
  username: string //用户名
  oldPassword: string //旧密码
  newPassword: string //新密码
}

//登录返回接口字段
export interface LoginResult {
  userId: string //用户ID
  username: string //用户名
  avatar: string //头像URL
  role: number //权限角色，1为员工 2为管理员
  token: string //登录成功后返回的token
}

/**
 * 登录
 * 返回值类型直接为 LoginResult，因为拦截器已经过滤了 code 和 message
 */
export function loginApi(data: LoginParams): Promise<LoginResult> {
  return request({ url: '/api/user/login', method: 'post', data })
}

/**
 * 注册
 * 通常注册成功后没有特定数据返回，或者只返回 null，所以泛型第二个参数给 any 或 void 均可
 */
export function registerApi(data: ResisterParams): Promise<unknown> {
  return request({ url: '/api/user/register', method: 'post', data })
}

/**
 * 修改密码
 * @param data
 */

export function resetPasswordApi(data: ResetPasswordParams): Promise<unknown> {
  return request({ url: '/api/user/reset-password', method: 'post', data })
}

/**
 * 头像上传
 * 返回 string (URL)
 */
export function uploadAvatarApi(file: File): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: '/api/user/avatar',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
}
