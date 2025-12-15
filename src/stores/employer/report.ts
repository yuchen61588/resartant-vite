import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { ReportDTO } from '@/api/employer_report'

export const useReportStore = defineStore('employerReport', () => {
  // --- State (数据容器) ---
  const reportList = ref<ReportDTO[]>([])
  const loading = ref(false)

  const setReportList = (list: ReportDTO[]) => {
    reportList.value = list
  }
  const setLoading = (val: boolean) => {
    loading.value = val
  }
  const totalReports = computed(() => reportList.value.length)

  return {
    reportList,
    loading,
    totalReports,
    setReportList,
    setLoading,
  }
})
