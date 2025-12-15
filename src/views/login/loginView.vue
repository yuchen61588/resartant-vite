<script setup lang="ts">
// 自动导入已配置 (ref, reactive 等无需手动引入)
import { User, Lock, Plus, Check, Key, Iphone } from '@element-plus/icons-vue'
import type { FormInstance, UploadFile } from 'element-plus'
import { ElMessage } from 'element-plus'
import { userUserStore } from '@/stores/employee/user'
// 注意：这里导入了您提供的接口名称 ResisterParams (虽然它是 Register 的笔误，但我保持与您代码一致)
import { loginApi, registerApi, resetPasswordApi, uploadAvatarApi } from '@/api/auth'
import type { LoginParams, ResisterParams, ResetPasswordParams } from '@/api/auth'

// ---------------------- 基础状态 ----------------------
const router = useRouter() // 路由实例
const route = useRoute() // 当前路由信息
const userStore = userUserStore()
const loading = ref(false)
const rememberMe = ref(false)

// 模式: 'login' | 'register' | 'reset'
const currentMode = ref<'login' | 'register' | 'reset'>('login') //只允许这三种字面量

// ---------------------- 切换模式 ----------------------
const switchMode = (mode: 'login' | 'register' | 'reset') => {
  currentMode.value = mode
  // 清空校验状态
  loginFormRef.value?.resetFields() //把表单内所有表单项的“值”和“校验状态”一次性恢复到初始值，并清空校验提示
  registerFormRef.value?.resetFields()
  resetFormRef.value?.resetFields() //存在没有挂载的情况
}

// ---------------------- 通用验证规则 ----------------------
// 1. 密码长度控制
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const validatePassLength = (rule: any, value: string, callback: any) => {
  if (value.length < 6 || value.length > 20) {
    callback(new Error('密码长度需在 6 到 20 位之间'))
  } else {
    callback()
  }
}

// 2. 确认密码一致性
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const validateConfirmPass = (form: any) => (rule: any, value: string, callback: any) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== form.password && value !== form.newPassword) {
    callback(new Error('两次输入密码不一致!'))
  } else {
    callback()
  }
}

// ---------------------- 1. 登录逻辑 ----------------------
const loginFormRef = ref<FormInstance>()
const loginForm = reactive<LoginParams>({ username: '', password: '' })
const loginRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { validator: validatePassLength, trigger: 'blur' },
  ],
}

const handleLogin = async () => {
  if (!loginFormRef.value) return
  await loginFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        //调用登录 API
        // const res = await loginApi(loginForm)

        const res = {
          userId: '1',
          username: loginForm.username,
          avatar: '',
          role: 2, // 假设登录的是普通员工
          token: 'mock-token-123456',
        }

        ElMessage.success('登录成功')
        // 存储 Token 和 用户信息
        userStore.setToken(res.token)
        userStore.setUserInfo({
          userId: res.userId,
          username: res.username,
          avatar: res.avatar,
          roles: res.role,
        })

        // 跳转
        if (userStore.userInfo.roles === 1) {
          const redirect = (route.query.redirect as string) || '/employee'
          router.push(redirect)
        }
        // 路由守卫 如果地址栏没有 redirect 参数（空、undefined），就默认跳 /（首页）
        else {
          const redirect = (route.query.redirect as string) || '/admin'
          router.push(redirect)
        } //路由守卫 如果地址栏没有 redirect 参数（空、undefined），就默认跳 /（首页）
      } finally {
        loading.value = false
      }
    }
  })
}

// ---------------------- 2. 注册逻辑 ----------------------
const registerFormRef = ref<FormInstance>()

// 邮箱后缀选项
const emailSuffixOptions = [
  { label: '@qq.com', value: '@qq.com' },
  { label: '@163.com', value: '@163.com' },
  { label: '@gmail.com', value: '@gmail.com' },
]

// 注册表单数据
const registerForm = reactive({
  username: '',
  password: '',
  confirmPassword: '',
  emailPrefix: '', // 邮箱前缀
  emailSuffix: '@qq.com', // 默认后缀
  avatarUrl: '', // 本地预览用 URL
  avatarFile: null as File | null, // 实际文件对象
  role: 1, // 默认注册为普通员工
})

const registerRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { validator: validatePassLength, trigger: 'blur' },
  ],
  confirmPassword: [{ validator: validateConfirmPass(registerForm), trigger: 'blur' }],
  emailPrefix: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_.-]+$/, message: '格式不正确', trigger: 'blur' },
  ],
}

// 头像选择处理
const handleAvatarChange = (uploadFile: UploadFile) => {
  const rawFile = uploadFile.raw!
  if (rawFile.type !== 'image/jpeg' && rawFile.type !== 'image/png') {
    ElMessage.error('头像必须是 JPG 或 PNG 格式!')
    return
  } else if (rawFile.size / 1024 / 1024 > 2) {
    ElMessage.error('头像大小不能超过 2MB!')
    return
  }
  // 生成本地预览链接
  registerForm.avatarUrl = URL.createObjectURL(rawFile)
  registerForm.avatarFile = rawFile
}

const handleRegister = async () => {
  if (!registerFormRef.value) return
  await registerFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        let finalAvatarUrl = ''

        // 1. 如果选择了头像，先上传头像获取 URL
        if (registerForm.avatarFile) {
          try {
            // 调用 uploadAvatarApi
            finalAvatarUrl = await uploadAvatarApi(registerForm.avatarFile)
          } catch (error) {
            ElMessage.error('头像上传失败')
            loading.value = false
            return
          }
        }

        // 2. 拼接邮箱
        const fullEmail = `${registerForm.emailPrefix}${registerForm.emailSuffix}`

        // 3. 构建 API 请求参数
        const params: ResisterParams = {
          username: registerForm.username,
          password: registerForm.password,
          email: fullEmail,
          avatar: finalAvatarUrl || undefined, // 如果没有上传头像则不传该字段
          role: registerForm.role,
        }

        await registerApi(params)

        ElMessage.success('注册成功，请登录')
        switchMode('login')
      } finally {
        loading.value = false
      }
    }
  })
}

// ---------------------- 3. 修改密码逻辑 ----------------------
const resetFormRef = ref<FormInstance>()
const resetForm = reactive<ResetPasswordParams & { confirmNewPassword: string }>({
  username: '',
  oldPassword: '',
  newPassword: '',
  confirmNewPassword: '',
})

const resetRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  oldPassword: [
    { required: true, message: '请输入旧密码', trigger: 'blur' },
    { validator: validatePassLength, trigger: 'blur' },
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { validator: validatePassLength, trigger: 'blur' },
  ],
  confirmNewPassword: [{ validator: validateConfirmPass(resetForm), trigger: 'blur' }],
}

const handleReset = async () => {
  if (!resetFormRef.value) return
  await resetFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        await resetPasswordApi({
          username: resetForm.username,
          oldPassword: resetForm.oldPassword,
          newPassword: resetForm.newPassword,
        })

        ElMessage.success('密码修改成功，请重新登录')
        switchMode('login')
      } finally {
        loading.value = false
      }
    }
  })
}
</script>

<template>
  <div class="login-container">
    <div class="bg-layer"></div>
    <div class="system-branding slide-down">
      <div class="logo-text">福禄寿</div>
      <h1 class="system-title">智慧点餐系统</h1>
      <p class="system-en">FULUSHOU SMART RESTAURANT SYSTEM</p>
    </div>
    <div class="auth-card" :class="{ 'is-wide': currentMode === 'register' }">
      <div v-if="currentMode === 'login'" class="form-wrapper slide-in">
        <div class="header">
          <h2 class="title">Welcome Back</h2>
          <p class="subtitle">登录您的账户</p>
        </div>

        <el-form
          ref="loginFormRef"
          :model="loginForm"
          :rules="loginRules"
          size="large"
          class="auth-form"
        >
          <el-form-item prop="username">
            <el-input v-model="loginForm.username" placeholder="请输入用户名" :prefix-icon="User" />
          </el-form-item>
          <el-form-item prop="password">
            <el-input
              v-model="loginForm.password"
              type="password"
              placeholder="请输入密码"
              :prefix-icon="Lock"
              show-password
              @keyup.enter="handleLogin"
            />
          </el-form-item>

          <div class="action-row">
            <el-checkbox v-model="rememberMe">记住我</el-checkbox>
            <el-link type="primary" :underline="false" @click="switchMode('reset')"
              >修改密码?</el-link
            >
          </div>

          <el-button type="primary" class="submit-btn" :loading="loading" @click="handleLogin">
            登 录
          </el-button>

          <div class="footer-row">
            <span>还没有账号?</span>
            <el-link type="primary" :underline="false" @click="switchMode('register')"
              >立即注册</el-link
            ><!--类似于原生a-->
          </div>
        </el-form>
      </div>

      <div v-else-if="currentMode === 'register'" class="register-wrapper slide-in">
        <div class="left-panel">
          <div class="avatar-box">
            <p class="avatar-tip">设置头像</p>
            <el-upload
              class="avatar-uploader"
              action="#"
              :show-file-list="false"
              :auto-upload="false"
              :on-change="handleAvatarChange"
            >
              <img v-if="registerForm.avatarUrl" :src="registerForm.avatarUrl" class="avatar" />
              <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
            </el-upload>
            <p class="avatar-subtip">支持 jpg/png, Max 2MB</p>
          </div>
          <div class="role-selection">
            <p class="role-tip">选择注册身份</p>
            <el-radio-group v-model="registerForm.role" class="role-group">
              <el-radio-button value="1">员工端</el-radio-button>
              <el-radio-button value="2">管理端</el-radio-button>
            </el-radio-group>
          </div>
        </div>

        <div class="right-panel">
          <div class="header">
            <h2 class="title">Create Account</h2>
          </div>

          <el-form
            ref="registerFormRef"
            :model="registerForm"
            :rules="registerRules"
            size="large"
            class="auth-form"
          >
            <el-form-item prop="username">
              <el-input v-model="registerForm.username" placeholder="用户名" :prefix-icon="User" />
            </el-form-item>

            <el-form-item prop="password">
              <el-input
                v-model="registerForm.password"
                type="password"
                placeholder="密码 (6-20位)"
                :prefix-icon="Lock"
                show-password
              />
            </el-form-item>

            <el-form-item prop="confirmPassword">
              <el-input
                v-model="registerForm.confirmPassword"
                type="password"
                placeholder="确认密码"
                :prefix-icon="Check"
                show-password
              />
            </el-form-item>

            <el-form-item prop="emailPrefix">
              <el-input
                v-model="registerForm.emailPrefix"
                placeholder="邮箱/手机号"
                :prefix-icon="Iphone"
              >
                <template #append>
                  <el-select v-model="registerForm.emailSuffix" style="width: 110px">
                    <el-option
                      v-for="item in emailSuffixOptions"
                      :key="item.value"
                      :label="item.label"
                      :value="item.value"
                    />
                  </el-select>
                </template>
              </el-input>
            </el-form-item>

            <el-button type="success" class="submit-btn" :loading="loading" @click="handleRegister">
              注册并登录
            </el-button>

            <div class="footer-row">
              <span>已有账号?</span>
              <el-link type="primary" :underline="false" @click="switchMode('login')"
                >去登录</el-link
              >
            </div>
          </el-form>
        </div>
      </div>

      <div v-else class="form-wrapper slide-in">
        <div class="header">
          <h2 class="title">Reset Password</h2>
        </div>

        <el-form
          ref="resetFormRef"
          :model="resetForm"
          :rules="resetRules"
          size="large"
          class="auth-form"
        >
          <el-form-item prop="username">
            <el-input v-model="resetForm.username" placeholder="请输入用户名" :prefix-icon="User" />
          </el-form-item>

          <el-form-item prop="oldPassword">
            <el-input
              v-model="resetForm.oldPassword"
              type="password"
              placeholder="旧密码"
              :prefix-icon="Key"
              show-password
            />
          </el-form-item>

          <el-form-item prop="newPassword">
            <el-input
              v-model="resetForm.newPassword"
              type="password"
              placeholder="新密码 (6-20位)"
              :prefix-icon="Lock"
              show-password
            />
          </el-form-item>

          <el-form-item prop="confirmNewPassword">
            <el-input
              v-model="resetForm.confirmNewPassword"
              type="password"
              placeholder="确认新密码"
              :prefix-icon="Check"
              show-password
            />
          </el-form-item>

          <el-button type="warning" class="submit-btn" :loading="loading" @click="handleReset">
            确认修改
          </el-button>

          <div class="footer-row">
            <el-link :underline="false" @click="switchMode('login')">返回登录</el-link>
          </div>
        </el-form>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 容器背景 */
.login-container {
  height: 100vh;
  width: 100vw;
  display: flex;
  /* ✨ 核心修改：改为列布局，让标题在卡片上面 */
  flex-direction: column;
  justify-content: center;
  align-items: center;
  position: relative;
  background-color: #f0f2f5;
  overflow: hidden;
}

.bg-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  z-index: 0;
}

/* 核心卡片动画与布局 */
.auth-card {
  position: relative;
  z-index: 1;
  background: rgba(255, 255, 255, 0.96);
  border-radius: 16px;
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.2);

  /* 默认宽度 (Login/Reset) */
  width: 420px;
  min-height: 520px;

  /* 平滑过渡动画 */
  transition: all 0.4s cubic-bezier(0.68, -0.55, 0.27, 1.55);

  overflow: hidden;
  display: flex;
}

/* 注册模式变宽 */
.auth-card.is-wide {
  width: 840px;
}

/* 通用单栏表单容器 */
.form-wrapper {
  width: 100%;
  padding: 40px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

/* 注册页双栏容器 */
.register-wrapper {
  width: 100%;
  display: flex;
  height: 100%;
}

/* 左侧头像区 */
.left-panel {
  width: 40%;
  background: #f8f9fa;
  display: flex;
  align-items: center;
  justify-content: center;
  border-right: 1px solid #eee;
  flex-direction: column;
}

/* 右侧表单区 */
.right-panel {
  width: 60%;
  padding: 30px 40px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.header {
  text-align: center;
  margin-bottom: 30px;
}
.title {
  font-size: 26px;
  color: #333;
  margin-bottom: 5px;
}
.subtitle {
  color: #999;
  font-size: 14px;
}

/* 头像上传样式 */
.avatar-box {
  text-align: center;
}
.avatar-tip {
  margin-bottom: 15px;
  color: #666;
  font-weight: 500;
}
.avatar-subtip {
  margin-top: 10px;
  font-size: 12px;
  color: #aaa;
}
.avatar-uploader .el-upload {
  border: 2px dashed #dcdfe6;
  border-radius: 50%;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: 0.3s;
}
.avatar-uploader .el-upload:hover {
  border-color: #409eff;
}
.avatar-uploader-icon {
  font-size: 32px;
  color: #8c939d;
  width: 130px;
  height: 130px;
  line-height: 130px;
  text-align: center;
}
.avatar {
  width: 130px;
  height: 130px;
  display: block;
  object-fit: cover;
}

/* 底部操作行 */
.action-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.submit-btn {
  width: 100%;
  padding: 20px 0;
  letter-spacing: 2px;
}
.footer-row {
  margin-top: 20px;
  text-align: center;
  font-size: 14px;
  color: #666;
  display: flex;
  justify-content: center;
  gap: 5px;
}

/* 淡入动画 */
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
.slide-in {
  animation: fadeIn 0.5s ease-out forwards;
}

/* 覆盖 Element 样式 */
:deep(.el-input-group__append) {
  background-color: #fff;
  padding: 0 10px;
}
:deep(.el-select .el-input__wrapper) {
  box-shadow: none !important;
}
/* ✨ 新增：系统标题样式 ✨ */
.system-branding {
  text-align: center;
  margin-bottom: 40px; /* 让标题和卡片拉开距离 */
  z-index: 2; /* 确保在背景之上 */
  color: #fff;
}
.logo-text {
  font-size: 35px;
  letter-spacing: 4px;
  font-weight: 400;
  opacity: 0.9;
  margin-bottom: 5px;
}

.system-title {
  font-size: 50px;
  font-weight: bold;
  letter-spacing: 2px;
  margin: 0;
  /* 给文字加一点阴影，防止背景色太浅看不清 */
  text-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
}

.system-en {
  font-size: 12px;
  letter-spacing: 5px;
  opacity: 0.7;
  margin-top: 5px;
}
/* ✨ 新增：角色选择样式 */
.role-selection {
  margin-top: 30px; /* 和头像区拉开距离 */
  text-align: center;
  width: 100%;
  padding: 0 20px;
}

.role-tip {
  margin-bottom: 10px;
  color: #666;
  font-size: 14px;
  font-weight: 500;
}
/* 覆盖 Element Radio Button 样式，让它看起来更圆润现代 */
:deep(.el-radio-group) {
  display: flex;
  justify-content: center;
  width: 100%;
}

:deep(.el-radio-button__inner) {
  width: 100px; /* 按钮宽度 */
  border-radius: 20px 0 0 20px !important;
  border: 1px solid #dcdfe6;
  box-shadow: none !important;
}
:deep(.el-radio-button:last-child .el-radio-button__inner) {
  border-radius: 0 20px 20px 0 !important;
}
/* 选中时的颜色适配你的紫色主题 */
:deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  background-color: #409eff; /* ✨ 改回蓝色 */
  border-color: #409eff; /* ✨ 改回蓝色 */
  box-shadow: -1px 0 0 0 #409eff; /* ✨ 改回蓝色 */
  color: #fff;
}
</style>
