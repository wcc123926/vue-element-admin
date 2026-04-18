
<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="listQuery.keyword"
        placeholder="搜索用户名/邮箱"
        style="width: 200px;"
        class="filter-item"
        @keyup.enter.native="handleFilter"
        @clear="handleFilter"
        clearable
      />
      <el-select
        v-model="listQuery.status"
        placeholder="状态筛选"
        clearable
        style="width: 110px"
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
        :loading="listLoading"
        @click="handleFilter"
      >
        搜索
      </el-button>
      <el-button
        class="filter-item"
        @click="handleReset"
        :disabled="listLoading"
      >
        重置
      </el-button>
      <el-button
        v-waves
        class="filter-item"
        style="margin-left: 10px;"
        icon="el-icon-plus"
        @click="handleCreate"
        :disabled="listLoading"
      >
        新建用户
      </el-button>

      <template v-if="selectedIds.length > 0">
        <span class="filter-item batch-info">
          已选 <span class="selected-count">{{ selectedIds.length }}</span> 项
        </span>
        <el-button
          v-waves
          type="success"
          size="small"
          icon="el-icon-circle-check"
          @click="handleBatchEnable"
          :disabled="listLoading || confirmLoading"
        >
          批量启用
        </el-button>
        <el-button
          v-waves
          type="warning"
          size="small"
          icon="el-icon-circle-close"
          @click="handleBatchDisable"
          :disabled="listLoading || confirmLoading"
        >
          批量停用
        </el-button>
        <el-button
          size="small"
          @click="clearSelection"
          :disabled="listLoading || confirmLoading"
        >
          取消选择
        </el-button>
      </template>
    </div>

    <el-table
      ref="table"
      v-loading="listLoading"
      :data="list"
      row-key="id"
      border
      fit
      highlight-current-row
      style="width: 100%;"
      @selection-change="handleSelectionChange"
      :empty-text="emptyText"
    >
      <el-table-column
        type="selection"
        width="55"
        align="center"
        :selectable="checkSelectable"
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
        min-width="160"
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
        width="85"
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
        width="155"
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
            :disabled="listLoading || confirmLoading"
          >
            编辑
          </el-button>
          <el-button
            v-if="row.status === 'disabled'"
            type="text"
            size="small"
            class="action-enable"
            @click="handleToggleStatus(row, 'enabled')"
            :disabled="listLoading || confirmLoading"
          >
            启用
          </el-button>
          <el-button
            v-if="row.status === 'enabled'"
            type="text"
            size="small"
            class="action-disable"
            @click="handleToggleStatus(row, 'disabled')"
            :disabled="listLoading || confirmLoading"
          >
            停用
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0 && !listLoading"
      :total="total"
      :page.sync="listQuery.page"
      :limit.sync="listQuery.limit"
      @pagination="handlePagination"
    />

    <el-dialog
      title="操作确认"
      :visible.sync="confirmDialogVisible"
      width="380px"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
    >
      <div class="confirm-content">
        <i class="el-icon-warning confirm-icon"></i>
        <div class="confirm-text">
          <p class="confirm-title">{{ confirmTitle }}</p>
          <p class="confirm-desc" v-if="confirmDesc">{{ confirmDesc }}</p>
        </div>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="cancelConfirm" :disabled="confirmLoading">取消</el-button>
        <el-button
          type="primary"
          :loading="confirmLoading"
          @click="executeAction"
        >
          确定执行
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
  data() {
    return {
      list: [],
      total: 0,
      listLoading: false,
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
      confirmLoading: false,
      confirmTitle: '',
      confirmDesc: '',
      pendingAction: null
    }
  },
  computed: {
    emptyText() {
      if (this.listLoading) {
        return ''
      }
      if (this.listQuery.keyword || this.listQuery.status) {
        return '没有找到符合条件的用户，请调整筛选条件'
      }
      return '暂无用户数据'
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      if (this.listLoading) {
        return
      }
      this.listLoading = true
      return fetchUserList(this.listQuery).then(response => {
        this.list = response.data.items || []
        this.total = response.data.total || 0
        this.listLoading = false
      }).catch(() => {
        this.list = []
        this.total = 0
        this.listLoading = false
        this.$message({
          type: 'error',
          message: '加载用户列表失败，请刷新页面重试'
        })
      })
    },
    handleFilter() {
      if (this.listLoading) {
        return
      }
      this.listQuery.page = 1
      this.clearSelection()
      return this.getList()
    },
    handlePagination(params) {
      if (this.listLoading) {
        return
      }
      const { page, limit } = params
      this.listQuery.page = page
      this.listQuery.limit = limit
      this.clearSelection()
      return this.getList()
    },
    handleReset() {
      if (this.listLoading) {
        return
      }
      this.listQuery = {
        page: 1,
        limit: 20,
        status: undefined,
        keyword: undefined
      }
      this.clearSelection()
      return this.getList()
    },
    handleSelectionChange(selection) {
      this.selectedRows = selection
      this.selectedIds = selection.map(item => item.id)
    },
    clearSelection() {
      if (this.$refs.table) {
        this.$refs.table.clearSelection()
      }
      this.selectedIds = []
      this.selectedRows = []
    },
    checkSelectable() {
      return !this.listLoading && !this.confirmLoading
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
        type: 'info',
        message: '新建用户功能演示'
      })
    },
    handleEdit(row) {
      this.$message({
        type: 'info',
        message: `编辑用户: ${row.username}`
      })
    },
    handleToggleStatus(row, targetStatus) {
      if (this.listLoading || this.confirmLoading) {
        return
      }
      const actionText = targetStatus === 'enabled' ? '启用' : '停用'
      this.confirmTitle = `确定要${actionText}该用户吗？`
      this.confirmDesc = `用户：${row.username}`
      this.pendingAction = {
        type: 'single',
        ids: [row.id],
        targetStatus,
        actionText
      }
      this.confirmDialogVisible = true
    },
    handleBatchEnable() {
      if (this.listLoading || this.confirmLoading) {
        return
      }
      if (this.selectedIds.length === 0) {
        this.$message({
          type: 'warning',
          message: '请先选择要启用的用户'
        })
        return
      }
      this.confirmTitle = '确定要批量启用选中的用户吗？'
      this.confirmDesc = `共选中 ${this.selectedIds.length} 个用户`
      this.pendingAction = {
        type: 'batch',
        ids: [...this.selectedIds],
        targetStatus: 'enabled',
        actionText: '启用'
      }
      this.confirmDialogVisible = true
    },
    handleBatchDisable() {
      if (this.listLoading || this.confirmLoading) {
        return
      }
      if (this.selectedIds.length === 0) {
        this.$message({
          type: 'warning',
          message: '请先选择要停用的用户'
        })
        return
      }
      this.confirmTitle = '确定要批量停用选中的用户吗？'
      this.confirmDesc = `共选中 ${this.selectedIds.length} 个用户`
      this.pendingAction = {
        type: 'batch',
        ids: [...this.selectedIds],
        targetStatus: 'disabled',
        actionText: '停用'
      }
      this.confirmDialogVisible = true
    },
    cancelConfirm() {
      this.confirmDialogVisible = false
      this.pendingAction = null
    },
    executeAction() {
      if (!this.pendingAction || this.confirmLoading) {
        this.confirmDialogVisible = false
        return
      }

      this.confirmLoading = true
      const { ids, targetStatus, actionText } = this.pendingAction

      updateUserStatus({ ids, status: targetStatus }).then(response => {
        this.confirmLoading = false
        this.confirmDialogVisible = false

        const { success, message } = response.data

        if (success) {
          const successCount = ids.length
          const notifyMessage = actionText === '启用' 
            ? `成功启用 ${successCount} 个用户`
            : `成功停用 ${successCount} 个用户`
          
          this.$notify({
            title: '操作成功',
            message: notifyMessage,
            type: 'success',
            duration: 2500
          })

          this.clearSelection()
          this.getList()
        } else {
          this.$notify({
            title: '操作异常',
            message: message || '部分用户操作失败',
            type: 'warning',
            duration: 4000
          })
        }

        this.pendingAction = null
      }).catch(() => {
        this.confirmLoading = false
        this.confirmDialogVisible = false

        this.$notify({
          title: '操作失败',
          message: `${actionText}操作失败，请稍后重试`,
          type: 'error',
          duration: 4000
        })

        this.pendingAction = null
      })
    }
  }
}
</script>

<style scoped>
.batch-info {
  margin-left: 20px;
  padding-left: 20px;
  border-left: 1px solid #dcdfe6;
  color: #606266;
}

.selected-count {
  color: #409EFF;
  font-weight: bold;
  font-size: 16px;
}

.action-enable {
  color: #67C23A;
}

.action-enable:hover:not(.is-disabled) {
  color: #85ce61;
}

.action-disable {
  color: #E6A23C;
}

.action-disable:hover:not(.is-disabled) {
  color: #ebb563;
}

.confirm-content {
  display: flex;
  align-items: flex-start;
  padding: 10px 0;
}

.confirm-icon {
  font-size: 24px;
  color: #E6A23C;
  margin-right: 15px;
  margin-top: 2px;
  flex-shrink: 0;
}

.confirm-text {
  flex: 1;
}

.confirm-title {
  font-size: 15px;
  color: #303133;
  margin: 0 0 8px 0;
  font-weight: 500;
}

.confirm-desc {
  font-size: 13px;
  color: #909399;
  margin: 0;
}
</style>
