/**
 * 获取 YYYY-MM-DD 格式的日期字符串
 * @param date 可选，不传默认获取当天
 */
export function getYYYYMMDD(date: Date = new Date()): string {
  const year = date.getFullYear()
  // getMonth() 返回 0-11，所以需要 +1；padStart(2, '0') 用于补齐前导零
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}
