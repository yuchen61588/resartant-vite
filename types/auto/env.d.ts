export {}

declare module 'vue' {
  interface ComponentCustomProperties {
    // 告诉 TS：Vue 组件实例上有一个字符串类型的 $baseUrl
    $baseUrl: string
  }
}
