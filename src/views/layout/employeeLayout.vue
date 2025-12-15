<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { userUserStore } from '@/stores/employee/user'
import { Fold, Expand, Food, List, Timer, Document, Dish } from '@element-plus/icons-vue'
import { ElMessageBox, ElMessage } from 'element-plus'

const userStore = userUserStore()
const router = useRouter()
const route = useRoute()

// --- 侧边栏伸缩 ---
const isCollapse = ref(false)
const toggleSidebar = () => {
  isCollapse.value = !isCollapse.value
}

// --- 实时时间 ---
const currentTime = ref('')
let timer: number | undefined

const updateTime = () => {
  const now = new Date()
  currentTime.value = now.toLocaleString()
}

onMounted(() => {
  updateTime()
  timer = setInterval(updateTime, 1000)
})

onUnmounted(() => {
  clearInterval(timer)
})

// --- 退出登录 ---
const handleLogout = () => {
  ElMessageBox.confirm('确定要退出工作台吗?', '下班提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => {
    userStore.logout()
    router.push('/login')
    ElMessage.success('已安全退出')
  })
}
</script>

<template>
  <el-container class="layout-container">
    <el-aside :width="isCollapse ? '64px' : '200px'" class="aside-menu">
      <div class="logo-box">
        <span v-if="!isCollapse" class="logo-text">福禄寿·员工端</span>
        <span v-else class="logo-text">福</span>
      </div>

      <el-menu
        :default-active="route.path"
        class="el-menu-vertical"
        :collapse="isCollapse"
        background-color="#2b2d30"
        text-color="#bfcbd9"
        active-text-color="#409EFF"
        router
      >
        <el-menu-item index="/employee/home">
          <el-icon><List /></el-icon>
          <template #title>工作台首页</template>
        </el-menu-item>

        <el-sub-menu index="/employee/order">
          <template #title>
            <el-icon><Food /></el-icon>
            <span>点餐业务</span>
          </template>

          <el-menu-item index="/employee/order/create">
            <el-icon><Dish /></el-icon>
            <span>开台点餐</span>
          </el-menu-item>

          <el-menu-item index="/employee/order/list">
            <el-icon><Document /></el-icon>
            <span>订单管理</span>
          </el-menu-item>
        </el-sub-menu>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header-bar">
        <div class="header-left">
          <el-icon class="collapse-btn" @click="toggleSidebar">
            <Expand v-if="isCollapse" />
            <Fold v-else />
          </el-icon>
          <span class="page-title">前台服务系统</span>
        </div>

        <div class="header-right">
          <div class="time-box">
            <el-icon><Timer /></el-icon>
            <span class="time-text">{{ currentTime }}</span>
          </div>

          <el-dropdown trigger="click">
            <div class="user-info">
              <el-avatar
                :size="32"
                :src="
                  userStore.userInfo?.avatar
                    ? $baseUrl + userStore.userInfo.avatar
                    : 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'
                "
              />
              <span class="username">{{ userStore.userInfo.username || '员工' }}</span>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleLogout" icon="SwitchButton"
                  >退出登录</el-dropdown-item
                >
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main-body">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
/* 样式保持不变，复用上一个代码块的 CSS */
.layout-container {
  height: 100vh;
  width: 100vw;
}
.aside-menu {
  background-color: #2b2d30;
  transition: width 0.3s;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
}
.logo-box {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #1f2124;
  color: #fff;
  font-weight: bold;
  font-size: 18px;
  white-space: nowrap;
}
.el-menu-vertical {
  border-right: none;
  flex: 1;
}
.header-bar {
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 15px;
}
.collapse-btn {
  font-size: 24px;
  cursor: pointer;
  color: #606266;
}
.page-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 25px;
}
.time-box {
  display: flex;
  align-items: center;
  color: #606266;
  font-size: 14px;
  background: #f5f7fa;
  padding: 6px 12px;
  border-radius: 15px;
}
.time-text {
  margin-left: 8px;
  font-family: monospace;
}
.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  outline: none;
}
.username {
  font-size: 14px;
  color: #333;
}
.main-body {
  background-color: #f2f3f5;
  padding: 20px;
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
