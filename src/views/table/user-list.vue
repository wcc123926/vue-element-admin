
<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="listQuery.keyword"
        placeholder="用户名/邮箱"
        style="width: 180px;"
        class="filter-item"
        @keyup.enter.native="handleFilter"
      />
      <el-select
        v-model="listQuery.status"
        placeholder="状态"
        clearable
        style="width: 100px"
        class="filter-item"
        @change="handleFilter"
      >
        <el-option
          v-for="item in statusOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
      <el-button
        v-waves
        class="filter-item"
        type="primary"
        icon="el-icon-search"
        @click="handleFilter"
      >
        搜索
      </el-button>
      <el-button
        class="filter-item"
        @click="handleReset"
      >
        重置
      </el-button>
      <el-button
        v-waves
        class="filter-item"
        style="margin-left: 10px;"
        type="primary"
        icon="el-icon-edit"
        @click="handleCreate"
      >
        新建
      </el-button>

      <template v-if="selectedIds.length > 0">
        <span class="filter-item" style="margin-left: 20px; padding-left: 20px; border-left: 1px solid #dcdfe6;">
          已选 <span style="color: #409EFF; font-weight: bold;">{{ selectedIds.length }}</span> 项
        </span>
        <el-button
          v-waves
          type="success"
          size="small"
          icon="el-icon-check"
          @click="handleBatchEnable"
        >
          批量启用
        </el-button>
        <el-button
          v-waves
          type="warning"
          size="small"
          icon="el-icon-close"
          @click="handleBatchDisable"
        >
          批量停用
        </el-button>
        <el-button
          size="small"
          @click="clearSelection"
        >
          取消选择
        </el-button>
      </template>
    </div>

    <el-table
      ref="table"
      v-loading="listLoading"
      :data="list"
      border
      fit
      highlight-current-row
      style="width: 100%;"
      @selection-change="handleSelectionChange"
    >
      <el-table-column
        type="selection"
        width="50"
        align="center"
      />
      <el-table-column
        label="ID"
        prop="id"
        align="center"
        width="70"
      />
      <el-table-column
        label="用户名"
        min-width="100"
      >
        <template slot-scope="{row}">
          <span>{{ row.username }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="邮箱"
        min-width="150"
      >
        <template slot-scope="{row}">
          <span>{{ row.email }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="角色"
        width="90"
        align="center"
      >
        <template slot-scope="{row}">
          <el-tag :type="getRoleTagType(row.role)" size="mini">
            {{ getRoleLabel(row.role) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column
        label="状态"
        width="80"
        align="center"
      >
        <template slot-scope="{row}">
          <el-tag :type="getStatusTagType(row.status)" size="mini">
            {{ getStatusLabel(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        width="150"
        align="center"
      >
        <template slot-scope="{row}">
          <span>{{ row.createTime }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="操作"
        align="center"
        width="160"
        class-name="small-padding fixed-width"
      >
        <template slot-scope="{row}">
          <el-button
            type="text"
            size="small"
            @click="handleEdit(row)"
          >
            编辑
          </el-button>
          <el-button
            v-if="row.status === 'disabled'"
            type="text"
            size="small"
            class="enable-btn"
            @click="handleToggleStatus(row, 'enabled')"
          >
            启用
          </el-button>
          <el-button
            v-if="row.status === 'enabled'"
            type="text"
            size="small"
            class="disable-btn"
            @click="handleToggleStatus(row, 'disabled')"
          >
            停用
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total>0"
      :total="total"
      :page.sync="listQuery.page"
      :limit.sync="listQuery.limit"
      @pagination="getList"
    />

    <el-dialog
      title="提示"
      :visible.sync="confirmDialogVisible"
      width="360px"
      :close-on-click-modal="false"
    >
      <div style="padding: 10px 0;">
        <i class="el-icon-warning" style="font-size: 20px; color: #E6A23C; margin-right: 10px; vertical-align: middle;"></i>
        <span style="vertical-align: middle;">{{ confirmMessage }}</span>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="confirmDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="confirmLoading"
          @click="handleConfirmAction"
        >
          确定
        </el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { fetchUserList, updateUserStatus } from '@/api/user-list'
import waves from '@/directive/waves'
import Pagination from '@/components/Pagination'

export default {
  name: 'UserList',
  components: { Pagination },
  directives: { waves },
  filters: {},
  data() {
    return {
      list: null,
      total: 0,
      listLoading: true,
      listQuery: {
        page: 1,
        limit: 20,
        status: undefined,
        keyword: undefined
      },
      statusOptions: [
        { label: '启用', value: 'enabled' },
        { label: '停用', value: 'disabled' }
      ],
      roleOptions: [
        { label: '管理员', value: 'admin' },
        { label: '编辑', value: 'editor' },
        { label: '查看者', value: 'viewer' }
      ],
      selectedIds: [],
      selectedRows: [],
      confirmDialogVisible: false,
      confirmMessage: '',
      confirmLoading: false,
      pendingAction: null
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.listLoading = true
      fetchUserList(this.listQuery).then(response => {
        this.list = response.data.items
        this.total = response.data.total

        setTimeout(() => {
          this.listLoading = false
        }, 500)
      })
    },
    handleFilter() {
      this.listQuery.page = 1
      this.clearSelection()
      this.getList()
    },
    handleReset() {
      this.listQuery = {
        page: 1,
        limit: 20,
        status: undefined,
        keyword: undefined
      }
      this.clearSelection()
      this.getList()
    },
    handleSelectionChange(selection) {
      this.selectedRows = selection
      this.selectedIds = selection.map(item => item.id)
    },
    handleRowClick(row) {
      this.$refs.table.toggleRowSelection(row)
    },
    clearSelection() {
      this.$refs.table && this.$refs.table.clearSelection()
    },
    getRoleTagType(role) {
      const typeMap = {
        admin: 'danger',
        editor: 'primary',
        viewer: 'info'
      }
      return typeMap[role] || 'info'
    },
    getRoleLabel(role) {
      const labelMap = {
        admin: '管理员',
        editor: '编辑',
        viewer: '查看者'
      }
      return labelMap[role] || role
    },
    getStatusTagType(status) {
      return status === 'enabled' ? 'success' : 'danger'
    },
    getStatusLabel(status) {
      return status === 'enabled' ? '启用' : '停用'
    },
    handleCreate() {
      this.$message({
        message: '新建用户功能演示',
        type: 'info'
      })
    },
    handleEdit(row) {
      this.$message({
        message: `编辑用户: ${row.username}`,
        type: 'info'
      })
    },
    handleToggleStatus(row, targetStatus) {
      const actionText = targetStatus === 'enabled' ? '启用' : '停用'
      this.confirmMessage = `确定要${actionText}用户 "${row.username}" 吗？`
      this.pendingAction = {
        type: 'single',
        id: row.id,
        targetStatus
      }
      this.confirmDialogVisible = true
    },
    handleBatchEnable() {
      this.confirmMessage = `确定要批量启用选中的 ${this.selectedIds.length} 个用户吗？`
      this.pendingAction = {
        type: 'batch',
        ids: [...this.selectedIds],
        targetStatus: 'enabled'
      }
      this.confirmDialogVisible = true
    },
    handleBatchDisable() {
      this.confirmMessage = `确定要批量停用选中的 ${this.selectedIds.length} 个用户吗？`
      this.pendingAction = {
        type: 'batch',
        ids: [...this.selectedIds],
        targetStatus: 'disabled'
      }
      this.confirmDialogVisible = true
    },
    handleConfirmAction() {
      if (!this.pendingAction) return

      this.confirmLoading = true
      const { type, targetStatus } = this.pendingAction
      const ids = type === 'batch' ? this.pendingAction.ids : [this.pendingAction.id]
      const actionText = targetStatus === 'enabled' ? '启用' : '停用'

      updateUserStatus({ ids, status: targetStatus }).then(response => {
        this.confirmLoading = false
        this.confirmDialogVisible = false

        const { success, message } = response.data

        if (success) {
          this.$notify({
            title: '成功',
            message: message,
            type: 'success',
            duration: 2000
          })
          this.clearSelection()
          this.getList()
        } else {
          this.$notify({
            title: '警告',
            message: message,
            type: 'warning',
            duration: 3000
          })
        }
      }).catch(() => {
        this.confirmLoading = false
        this.confirmDialogVisible = false

        this.$notify({
          title: '错误',
          message: '操作失败，请稍后重试',
          type: 'error',
          duration: 3000
        })
      })
    }
  }
}
</script>

<style scoped>
.enable-btn {
  color: #67C23A;
}

.disable-btn {
  color: #E6A23C;
}
</style>
