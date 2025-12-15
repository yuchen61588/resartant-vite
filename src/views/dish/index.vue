<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox, type UploadFile } from 'element-plus'
import { Plus, Edit, Delete, Setting, Coin, InfoFilled } from '@element-plus/icons-vue'

// API
import {
  getDishListApi,
  addDishApi,
  updateDishApi,
  deleteDishBatchApi,
  updateDishStatusApi,
  uploadDishImageApi,
  getSeasonCostListApi,
  addSeasonCostApi,
  updateSeasonCostApi,
  deleteSeasonCostApi,
  type DishInfoDTO,
  type DishSeasonCostDTO,
} from '@/api/admin_dish'

// Store
import { useAdminDishStore } from '@/stores/employer/dish'

// Constants
import { DISH_CATEGORIES, SEASONS } from '@/constants/dish'

const dishStore = useAdminDishStore()

// --- 状态定义 ---
const loading = ref(false)
const activeCategory = ref(0)
const isBatchMode = ref(false)
const selectedDishIds = ref<string[]>([])

// --- 弹窗状态: 菜品编辑/新增 ---
const showDishDialog = ref(false)
const dialogMode = ref<'add' | 'edit'>('add')
const dishForm = reactive({
  dishId: '',
  dishName: '',
  dishImage: '',
  price: 0,
  category: 0,
  status: 0,
  rawFile: null as File | null,
  previewUrl: '',
})

// --- 弹窗状态: 季节成本 ---
const showSeasonDialog = ref(false)
const currentDishId = ref('')
const currentDishStatus = ref(0)
const seasonList = ref<DishSeasonCostDTO[]>([])
const seasonLoading = ref(false)

// 季节成本小弹窗 (新增/编辑)
const showSeasonFormDialog = ref(false)
const seasonFormMode = ref<'add' | 'edit'>('add')
const seasonForm = reactive({
  season: 1,
  seasonCost: 0,
})

// --- 业务逻辑: 菜品列表 ---

const loadDishes = async () => {
  loading.value = true
  try {
    const res = await getDishListApi()
    dishStore.setDishList(res)
  } finally {
    loading.value = false
  }
}

const filteredDishes = computed(() => {
  return dishStore.dishList.filter((d) => d.category === activeCategory.value)
})

// --- 业务逻辑: 菜品新增/编辑 ---

const handleAddDish = () => {
  dialogMode.value = 'add'
  dishForm.dishId = ''
  dishForm.dishName = ''
  dishForm.dishImage = ''
  dishForm.price = 0
  dishForm.category = activeCategory.value
  dishForm.status = 0
  dishForm.rawFile = null
  dishForm.previewUrl = ''
  showDishDialog.value = true
}

const handleEditDish = (dish: DishInfoDTO) => {
  dialogMode.value = 'edit'
  dishForm.dishId = dish.dishId
  dishForm.dishName = dish.dishName
  dishForm.dishImage = dish.dishImage
  dishForm.price = dish.price
  dishForm.category = dish.category
  dishForm.status = dish.status
  dishForm.rawFile = null
  dishForm.previewUrl = dish.dishImage
  showDishDialog.value = true
}

const handleImageChange = (file: UploadFile) => {
  if (file.raw) {
    dishForm.rawFile = file.raw
    dishForm.previewUrl = URL.createObjectURL(file.raw)
  }
}

const handleSubmitDish = async () => {
  if (!dishForm.dishName || !dishForm.price) {
    ElMessage.warning('请填写完整信息')
    return
  }
  if (dialogMode.value === 'add' && !dishForm.rawFile) {
    ElMessage.warning('请上传菜品图片')
    return
  }

  try {
    let finalImageUrl = dishForm.dishImage

    if (dishForm.rawFile) {
      finalImageUrl = await uploadDishImageApi(dishForm.rawFile)
    }

    const params = {
      dishId: dishForm.dishId,
      dishName: dishForm.dishName,
      dishImage: finalImageUrl,
      price: dishForm.price,
      category: dishForm.category,
      status: dishForm.status,
    }

    if (dialogMode.value === 'add') {
      await addDishApi({ ...params, status: 0 })
      ElMessage.success('菜品添加成功')
    } else {
      await updateDishApi(params)
      ElMessage.success('菜品修改成功')
    }

    showDishDialog.value = false
    loadDishes()
  } catch (error) {
    console.error(error)
    ElMessage.error('操作失败')
  }
}

// --- 业务逻辑: 批量删除 ---
const toggleBatchMode = () => {
  isBatchMode.value = !isBatchMode.value
  selectedDishIds.value = []
}

const handleBatchDelete = async () => {
  if (selectedDishIds.value.length === 0) return

  ElMessageBox.confirm(`确定删除选中的 ${selectedDishIds.value.length} 个菜品吗？`, '警告', {
    type: 'warning',
  }).then(async () => {
    try {
      const idsStr = selectedDishIds.value.join(',')
      await deleteDishBatchApi(idsStr)
      ElMessage.success('批量删除成功')
      isBatchMode.value = false
      selectedDishIds.value = []
      loadDishes()
    } catch (e) {
      // ignore
    }
  })
}

// --- 业务逻辑: 状态切换 ---
const handleToggleStatus = async (dish: DishInfoDTO) => {
  const targetStatus = dish.status === 1 ? 0 : 1
  try {
    await updateDishStatusApi(targetStatus, dish.dishId)
    ElMessage.success(targetStatus === 1 ? '已上架' : '已下架')
    loadDishes()
  } catch (error: any) {
    ElMessage.error(error.message || '操作失败')
  }
}

// --- 业务逻辑: 季节成本管理 ---

const handleManageSeason = async (dish: DishInfoDTO) => {
  currentDishId.value = dish.dishId
  currentDishStatus.value = dish.status // ✨ 记录状态：0禁用，1启用
  showSeasonDialog.value = true
  await loadSeasonCosts()
}

const loadSeasonCosts = async () => {
  seasonLoading.value = true
  try {
    seasonList.value = await getSeasonCostListApi(currentDishId.value)
  } finally {
    seasonLoading.value = false
  }
}

// 计算可选季节
const availableSeasons = computed(() => {
  const allSeasons = [1, 2, 3, 4]

  if (seasonFormMode.value === 'edit') {
    return allSeasons
  }

  const existSeasons = seasonList.value.map((s) => s.season)
  return allSeasons.filter((s) => !existSeasons.includes(s))
})

const handleAddSeason = () => {
  const allSeasons = [1, 2, 3, 4]
  const existSeasons = seasonList.value.map((s) => s.season)
  const available = allSeasons.filter((s) => !existSeasons.includes(s))

  if (available.length === 0) {
    ElMessage.warning('所有季节成本均已配置完毕')
    return
  }

  seasonFormMode.value = 'add'
  // ✨ Fix: 使用非空断言，因为上面判断了 length > 0
  seasonForm.season = available[0]!
  seasonForm.seasonCost = 0
  showSeasonFormDialog.value = true
}

const handleEditSeason = (row: DishSeasonCostDTO) => {
  seasonFormMode.value = 'edit'
  seasonForm.season = row.season
  seasonForm.seasonCost = row.seasonCost
  showSeasonFormDialog.value = true
}

const handleSubmitSeason = async () => {
  if (seasonForm.seasonCost <= 0) {
    ElMessage.warning('成本必须大于0')
    return
  }

  try {
    const params = {
      dishId: currentDishId.value,
      season: seasonForm.season,
      seasonCost: seasonForm.seasonCost,
    }

    if (seasonFormMode.value === 'add') {
      await addSeasonCostApi(params)
    } else {
      await updateSeasonCostApi(params)
    }

    ElMessage.success('保存成功')
    showSeasonFormDialog.value = false
    loadSeasonCosts()
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

const handleDeleteSeason = async (row: DishSeasonCostDTO) => {
  try {
    await deleteSeasonCostApi({ dishId: row.dishId, season: row.season })
    ElMessage.success('删除成功')
    loadSeasonCosts()
  } catch (error) {
    ElMessage.error('删除失败')
  }
}

onMounted(() => {
  loadDishes()
})
</script>

<template>
  <div class="dish-manage-container">
    <div class="operation-bar">
      <div class="left-ops">
        <el-button type="primary" :icon="Plus" @click="handleAddDish">新增菜品</el-button>
        <el-button
          :type="isBatchMode ? 'danger' : 'default'"
          :icon="Delete"
          @click="toggleBatchMode"
        >
          {{ isBatchMode ? '取消批量' : '批量删除' }}
        </el-button>

        <transition name="el-fade-in-linear">
          <div v-if="isBatchMode && selectedDishIds.length > 0" class="batch-tip">
            已选 {{ selectedDishIds.length }} 项
            <el-button type="danger" size="small" link @click="handleBatchDelete"
              >确认删除</el-button
            >
          </div>
        </transition>
      </div>
    </div>

    <div class="content-wrapper">
      <div class="category-sider">
        <div
          v-for="(cat, idx) in DISH_CATEGORIES"
          :key="idx"
          class="cat-item"
          :class="{ active: activeCategory === idx }"
          @click="activeCategory = idx"
        >
          {{ cat }}
        </div>
      </div>

      <div class="dish-grid-area" v-loading="loading">
        <div v-if="filteredDishes.length > 0" class="dish-grid">
          <div
            v-for="dish in filteredDishes"
            :key="dish.dishId"
            class="dish-card-wrapper"
            :class="{ disabled: dish.status === 0 }"
          >
            <el-card shadow="hover" :body-style="{ padding: '0px' }" class="dish-card">
              <div v-if="isBatchMode" class="batch-overlay" @click.stop>
                <el-checkbox
                  v-model="selectedDishIds"
                  :label="dish.dishId"
                  size="large"
                  class="batch-checkbox"
                />
              </div>

              <div class="img-box">
                <el-image :src="$baseUrl + dish.dishImage" fit="cover" class="dish-img">
                  <template #error><div class="img-error">无图</div></template>
                </el-image>
                <div class="status-badge" :class="dish.status === 1 ? 'on' : 'off'">
                  {{ dish.status === 1 ? '上架中' : '已下架' }}
                </div>
              </div>

              <div class="info-box">
                <div class="d-name" :title="dish.dishName">{{ dish.dishName }}</div>
                <div class="d-price">¥{{ dish.price }}</div>

                <div class="ops-row">
                  <el-button-group>
                    <el-button size="small" :icon="Edit" @click="handleEditDish(dish)"
                      >编辑</el-button
                    >
                    <el-button size="small" :icon="Coin" @click="handleManageSeason(dish)"
                      >成本</el-button
                    >
                    <el-button
                      size="small"
                      :type="dish.status === 1 ? 'danger' : 'success'"
                      plain
                      @click="handleToggleStatus(dish)"
                    >
                      {{ dish.status === 1 ? '禁' : '启' }}
                    </el-button>
                  </el-button-group>
                </div>
              </div>
            </el-card>
          </div>
        </div>
        <el-empty v-else description="该分类下暂无菜品" />
      </div>
    </div>

    <el-dialog
      v-model="showDishDialog"
      :title="dialogMode === 'add' ? '新增菜品' : '编辑菜品'"
      width="500px"
      destroy-on-close
    >
      <el-form label-width="80px" :model="dishForm">
        <el-form-item label="菜品名称" required>
          <el-input v-model="dishForm.dishName" placeholder="请输入菜名" />
        </el-form-item>
        <el-form-item label="所属分类" required>
          <el-select v-model="dishForm.category">
            <el-option v-for="(cat, idx) in DISH_CATEGORIES" :key="idx" :label="cat" :value="idx" />
          </el-select>
        </el-form-item>
        <el-form-item label="标准售价" required>
          <el-input-number v-model="dishForm.price" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="菜品图片" required>
          <div class="upload-area">
            <el-upload
              class="avatar-uploader"
              action="#"
              :show-file-list="false"
              :auto-upload="false"
              :on-change="handleImageChange"
            >
              <img v-if="dishForm.previewUrl" :src="dishForm.previewUrl" class="avatar" />
              <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
            </el-upload>
            <div class="upload-tip">支持 JPG/PNG，建议 600x600</div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showDishDialog = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitDish">提交</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showSeasonDialog" title="季节成本配置" width="600px" align-center>
      <div class="season-manage-body">
        <div class="mb-2 flex justify-between items-center">
          <el-button
            type="primary"
            size="small"
            :icon="Plus"
            @click="handleAddSeason"
            :disabled="currentDishStatus === 1"
          >
            新增季节成本
          </el-button>

          <span v-if="currentDishStatus === 1" class="text-warning text-xs flex items-center">
            <el-icon><InfoFilled /></el-icon> 该菜品已启用，需下架后才可修改成本
          </span>
          <span v-else class="text-gray-400 text-xs flex items-center">
            <el-icon><Setting /></el-icon> 提示: 启用菜品前需至少配置一个成本
          </span>
        </div>

        <el-table :data="seasonList" v-loading="seasonLoading" border stripe>
          <el-table-column label="季节" align="center">
            <template #default="{ row }">
              <el-tag>{{ SEASONS[row.season] }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="成本价" prop="seasonCost" align="center">
            <template #default="{ row }">¥{{ row.seasonCost }}</template>
          </el-table-column>
          <el-table-column label="操作" align="center" width="150">
            <template #default="{ row }">
              <el-button
                size="small"
                type="primary"
                link
                @click="handleEditSeason(row)"
                :disabled="currentDishStatus === 1"
                >编辑</el-button
              >
              <el-button
                size="small"
                type="danger"
                link
                @click="handleDeleteSeason(row)"
                :disabled="currentDishStatus === 1"
                >删除</el-button
              >
            </template>
          </el-table-column>
        </el-table>
      </div>

      <el-dialog
        v-model="showSeasonFormDialog"
        :title="seasonFormMode === 'add' ? '新增成本' : '修改成本'"
        width="300px"
        append-to-body
        align-center
      >
        <el-form label-position="top">
          <el-form-item label="季节">
            <el-select
              v-model="seasonForm.season"
              :disabled="seasonFormMode === 'edit'"
              placeholder="请选择"
              style="width: 100%"
            >
              <el-option v-for="s in availableSeasons" :key="s" :label="SEASONS[s]" :value="s" />
            </el-select>
          </el-form-item>
          <el-form-item label="成本价">
            <el-input-number
              v-model="seasonForm.seasonCost"
              :min="0.01"
              :precision="2"
              style="width: 100%"
            />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button size="small" @click="showSeasonFormDialog = false">取消</el-button>
          <el-button size="small" type="primary" @click="handleSubmitSeason">保存</el-button>
        </template>
      </el-dialog>
    </el-dialog>
  </div>
</template>

<style scoped>
/* 样式与之前保持完全一致 */
.dish-manage-container {
  height: 100%;
  display: flex;
  flex-direction: column;
}

/* 顶部操作栏 */
.operation-bar {
  height: 50px;
  background: #fff;
  display: flex;
  align-items: center;
  padding: 0 20px;
  border-bottom: 1px solid #e4e7ed;
}
.left-ops {
  display: flex;
  align-items: center;
  gap: 15px;
}
.batch-tip {
  font-size: 13px;
  color: #606266;
  background: #fef0f0;
  padding: 2px 10px;
  border-radius: 4px;
}

/* 内容区 */
.content-wrapper {
  flex: 1;
  display: flex;
  overflow: hidden;
  background: #f5f7fa;
  padding: 20px;
  gap: 20px;
}

/* 左侧分类 */
.category-sider {
  width: 120px;
  background: #fff;
  border-radius: 4px;
  overflow: hidden;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}
.cat-item {
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #606266;
  font-size: 14px;
  border-left: 3px solid transparent;
  transition: all 0.2s;
}
.cat-item:hover {
  background: #f5f7fa;
}
.cat-item.active {
  background: #ecf5ff;
  color: #409eff;
  border-left-color: #409eff;
  font-weight: bold;
}

/* 右侧网格 */
.dish-grid-area {
  flex: 1;
  overflow-y: auto;
}
.dish-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

.dish-card-wrapper {
  transition: opacity 0.3s;
}
.dish-card-wrapper.disabled {
  filter: grayscale(100%);
  opacity: 0.8;
}

.dish-card {
  position: relative;
}

/* 批量选择遮罩 */
.batch-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.3);
  z-index: 10;
  display: flex;
  justify-content: flex-end;
  padding: 10px;
}
.batch-checkbox {
  transform: scale(1.2);
}

/* 图片区域 */
.img-box {
  height: 140px;
  position: relative;
  background: #f0f2f5;
}
.dish-img {
  width: 100%;
  height: 100%;
}
.status-badge {
  position: absolute;
  top: 5px;
  right: 5px;
  font-size: 12px;
  padding: 2px 6px;
  border-radius: 4px;
  color: #fff;
}
.status-badge.on {
  background: #67c23a;
}
.status-badge.off {
  background: #909399;
}

/* 信息区域 */
.info-box {
  padding: 10px;
}
.d-name {
  font-size: 15px;
  font-weight: bold;
  margin-bottom: 5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.d-price {
  color: #f56c6c;
  font-weight: bold;
  margin-bottom: 10px;
}
.ops-row {
  display: flex;
  justify-content: center;
}

/* 辅助样式 */
.mb-2 {
  margin-bottom: 8px;
}
.flex {
  display: flex;
}
.justify-between {
  justify-content: space-between;
}
.items-center {
  align-items: center;
}
.text-gray-400 {
  color: #909399;
}
.text-warning {
  color: #e6a23c;
} /* 橙色警告 */
.text-xs {
  font-size: 12px;
}

/* 弹窗上传样式 */
.upload-area {
  text-align: center;
}
.avatar-uploader .el-upload {
  border: 1px dashed #d9d9d9;
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
}
.avatar-uploader .el-upload:hover {
  border-color: #409eff;
}
.avatar-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  width: 120px;
  height: 120px;
  text-align: center;
  line-height: 120px;
}
.avatar {
  width: 120px;
  height: 120px;
  display: block;
}
.upload-tip {
  font-size: 12px;
  color: #999;
  margin-top: 5px;
}
</style>
