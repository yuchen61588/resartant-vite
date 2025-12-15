import { createRouter, createWebHistory } from 'vue-router'

import { userUserStore } from '../stores/employee/user'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/login',
    },
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/login/loginView.vue'),
    },
    {
      path: '/employee',
      name: 'Main_ee',
      component: () => import('@/views/layout/employeeLayout.vue'),
      redirect: '/employee/home',
      children: [
        {
          path: 'home',
          name: 'EmployeeHome',
          component: () => import('@/views/employee_home/homeView.vue'),
          meta: { title: '首页' },
        },
        {
          path: 'order/create',
          name: 'OrderCreate',
          // 对应：开台点餐页面
          component: () => import('@/views/order/createOrder.vue'),
          meta: { title: '开台点餐' },
        },
        {
          path: 'order/list',
          name: 'OrderList',
          // 对应：订单状态管理页面（查看状态、结算）
          component: () => import('@/views/order/listManage.vue'),
          meta: { title: '订单管理' },
        },
      ],
    },
    {
      path: '/admin',
      name: 'Main_er',
      component: () => import('@/views/layout/employerLayout.vue'),
      redirect: '/admin/home',
      children: [
        {
          path: 'home',
          name: 'AdminHome',
          component: () => import('@/views/employer_home/homeView.vue'),
          meta: { title: '管理概览' },
        },
        {
          path: 'dish',
          name: 'AdminDish',
          component: () => import('@/views/dish/index.vue'),
          meta: { title: '菜品管理' },
        },
        {
          path: 'report',
          name: 'AdminReport',
          component: () => import('@/views/report/index.vue'),
          meta: { title: '数据报表' },
        },
      ],
    },
  ],
})

//白名单
const whiteList = ['Login', 'NotFound']

//路由守卫,在路由跳转之前进行一些操作
router.beforeEach(
  (to) => {
    const userStore = userUserStore()
    const hastoken = userStore.token
    if (hastoken) {
      //有token，判断他在哪个页面
      //如果在登录页，直接进入首页
      if (to.name === 'Login') {
        if (userStore.userInfo.roles === 1) {
          return { name: 'Main_ee' }
        } else {
          return { name: 'Main_er' }
        }
      }
    } else {
      if (!whiteList.includes(to.name as string)) {
        return { name: 'Login', query: { redirect: to.fullPath } }
      }
    }
  },
  // 在 Vue Router 4 中，return undefined 或不写 return 就是默认放行
)

export default router
