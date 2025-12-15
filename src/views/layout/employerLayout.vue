<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { userUserStore } from '@/stores/employee/user'
import {
  Fold,
  Expand,
  Dish, // 对应菜品
  DataLine, // 对应报表
  Odometer, // 对应仪表盘
  Timer,
} from '@element-plus/icons-vue'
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
  ElMessageBox.confirm('确定要退出管理系统吗?', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(() => {
    userStore.logout()
    router.push('/login')
    ElMessage.success('已退出登录')
  })
}
</script>

<template>
  <el-container class="layout-container">
    <el-aside :width="isCollapse ? '64px' : '220px'" class="aside-menu">
      <div class="logo-box">
        <span v-if="!isCollapse" class="logo-text">福禄寿·后台管理</span>
        <span v-else class="logo-text">管</span>
      </div>

      <el-menu
        :default-active="route.path"
        class="el-menu-vertical"
        :collapse="isCollapse"
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409EFF"
        router
      >
        <el-menu-item index="/admin/home">
          <el-icon><Odometer /></el-icon>
          <template #title>管理概览</template>
        </el-menu-item>

        <el-menu-item index="/admin/dish">
          <el-icon><Dish /></el-icon>
          <template #title>菜色管理</template>
        </el-menu-item>

        <el-menu-item index="/admin/report">
          <el-icon><DataLine /></el-icon>
          <template #title>数据报表</template>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header-bar">
        <div class="header-left">
          <el-icon class="collapse-btn" @click="toggleSidebar">
            <Expand v-if="isCollapse" />
            <Fold v-else />
          </el-icon>
          <span class="page-title">后台管理中心</span>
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
                    : 'https://cube.elemecdn.com/9/c2/f0ee8a3c7c9638a54940382568c9dpng.png'
                "
              />
              <span class="username">{{ userStore.userInfo.username || '管理员' }}</span>
              <el-tag size="small" effect="dark" type="danger" style="margin-left: 5px"
                >Admin</el-tag
              >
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
.layout-container {
  height: 100vh;
  width: 100vw;
}

.aside-menu {
  background-color: #304156; /* 比员工端略深 */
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
  background-color: #263445;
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
  border-bottom: 1px solid #dcdfe6;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08); /* 增加一点阴影体现层级 */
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
  font-weight: 600;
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
  background: #f0f2f5;
  padding: 6px 12px;
  border-radius: 4px; /* 方一点，体现商务感 */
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
  font-weight: 500;
}

.main-body {
  background-color: #eef0f3;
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
