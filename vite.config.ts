import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import Icons from 'unplugin-icons/vite'
import IconsResolver from 'unplugin-icons/resolver' // <--- 新增
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),

    // 配置 Element Plus 自动导入
    AutoImport({
      // 2. 全局导入注册
      // 自动按需导入 API
      imports: [
        'vue', // <-- 添加这一行，自动导入 ref, reactive, computed 等
        'vue-router', // <-- 添加这一行，自动导入 useRouter, useRoute 等
        'pinia', // <-- 添加这一行，自动导入 defineStore, storeToRefs 等
      ],
      dts: 'types/auto/auto-imports.d.ts', /// 4. (可选) 生成 `auto-imports.d.ts` 全局声明文件，获得 TS 类型提

      resolvers: [ElementPlusResolver(), IconsResolver({ prefix: 'Icon' })], //前缀
    }),
    Components({
      dts: 'types/auto/components.d.ts',
      resolvers: [
        ElementPlusResolver(),
        IconsResolver({
          enabledCollections: ['ep'], // ep 代表 element-plus
        }),
      ],
    }),
    //必须添加：图标插件实例
    Icons({
      autoInstall: true, // 检测到未安装的图标集时自动安装
    }),
  ],

  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '#': fileURLToPath(new URL('./utils', import.meta.url)),
      '&': fileURLToPath(new URL('./types', import.meta.url)),
    },
    extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue'],
  },
  optimizeDeps: {
    include: [
      'element-plus/es',
      'element-plus/es/components/base/style/css',
      'element-plus/es/components/container/style/css',
      'element-plus/es/components/main/style/css',
      'element-plus/es/components/header/style/css',
      'element-plus/es/components/dropdown/style/css',
      'element-plus/es/components/dropdown-menu/style/css',
      'element-plus/es/components/dropdown-item/style/css',
      'element-plus/es/components/avatar/style/css',
      'element-plus/es/components/aside/style/css',
      'element-plus/es/components/menu/style/css',
      'element-plus/es/components/sub-menu/style/css',
      'element-plus/es/components/menu-item/style/css',
      'element-plus/es/components/icon/style/css',
      'element-plus/es/components/loading/style/css',
      'element-plus/es/components/table/style/css',
      'element-plus/es/components/table-column/style/css',
      'element-plus/es/components/image/style/css',
      'element-plus/es/components/button/style/css',
      'element-plus/es/components/row/style/css',
      'element-plus/es/components/tag/style/css',
      'element-plus/es/components/col/style/css',
      'element-plus/es/components/card/style/css',
      'element-plus/es/components/date-picker/style/css',
      // ★ 把 echarts 也一起带上，彻底杜绝 reload
      'echarts',
      'zrender',
      'zrender/lib/svg/svg',
      'zrender/lib/canvas/canvas',
    ],
  },
  server: {
    proxy: {
      '/api': {
        // 匹配你的接口前缀
        target: 'https://frp-fun.com:49136',
        changeOrigin: true,
        // 关键点在这里：设置为 false 表示不验证 SSL 证书
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ''), // 如果后端不需要/api前缀则保留此行
      },
    },
  },
})
