//定义用户类型
import { defineStore } from 'pinia'
import { ref } from 'vue'
import 'pinia-plugin-persistedstate'
interface UserInfo {
  userId?: string
  username?: string
  avatar?: string
  roles?: number // 权限角色 1为员工 2为管理员
}

export const userUserStore = defineStore(
  'user',
  () => {
    const token = ref<string>('')
    const userInfo = ref<UserInfo>({})

    // ES6+type 相当于funcion 相当于action动作
    const setToken = (val: string) => {
      token.value = val
    }
    //与下面相同
    // function setToken(val: string): void {
    //   // : void 表示函数没有返回值
    //   token.value = val
    // }
    //设置用户信息
    const setUserInfo = (val: UserInfo) => {
      userInfo.value = val
    }
    //登出
    const logout = () => {
      token.value = ''
      userInfo.value = {}

      localStorage.clear()
    }
    return {
      token,
      userInfo,
      setToken,
      setUserInfo,
      logout,
    }
  },
  {
    // ---------------------------------
    // Persistence (持久化配置)
    // ---------------------------------
    // 必须安装并配置了 pinia-plugin-persistedstate 插件
    persist: {
      // 仅持久化 token，刷新页面不丢失登录状态
      // userInfo 可以选择持久化，也可以选择每次刷新重新调接口获取(更安全)

      storage: localStorage, // 默认就是 localStorage，写出来更清晰
      pick: ['token', 'userInfo'],
    },
  },
)
