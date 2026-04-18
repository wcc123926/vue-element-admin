
<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="listQuery.keyword"
        placeholder="请输入用户名或邮箱"
        style="width: 200px;"
        class="filter-item"
        @keyup.enter.native="handleFilter"
      />
      <el-select
        v-model="listQuery.status"
        placeholder="状态筛选"
        clearable
        style="width: 120px"
        class="filter-item"
      >
        <el-option
          v-for="item in statusOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
      <el-button
        class="filter-item"
        type="primary"
        icon="el-icon-search"
        @click="handleFilter"
      >
        搜索
      </el-button>
      <el-button
        class="filter-item"
        style="margin-left: 10px;"
        type="primary"
        icon="el-icon-edit"
        @click="handleCreate"
      >
        添加用户
      </el-button>
      
      <div class="batch-operation" v-if="selectedIds.length > 0">
        <el-button
          type="success"
          icon="el-icon-check"
          @click="handleBatchEnable"
        >
          批量启用 ({{ selectedIds.length }})
        </el-button>
        <el-button
          type="warning"
          icon="el-icon-close"
          @click="handleBatchDisable"
        >
          批量停用 ({{ selectedIds.length }})
        </el-button>
      </div>
    </div>

    <el-table
      :key="tableKey"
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
        width="55"
        align="center"
      />
      <el-table-column
        label="ID"
        prop="id"
        align="center"
        width="80"
      >
        <template slot-scope="{row}">
          <span>{{ row.id }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="用户名"
        min-width="120px"
      >
        <template slot-scope="{row}">
          <span>{{ row.username }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="邮箱"
        min-width="180px"
      >
        <template slot-scope="{row}">
          <span>{{ row.email }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="手机号"
        width="130px"
        align="center"
      >
        <template slot-scope="{row}">
          <span>{{ row.phone }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="角色"
        width="100px"
        align="center"
      >
        <template slot-scope="{row}">
          <el-tag :type="getRoleTagType(row.role)">
            {{ getRoleLabel(row.role) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column
        label="状态"
        width="100px"
        align="center"
      >
        <template slot-scope="{row}">
          <el-tag :type="getStatusTagType(row.status)">
            {{ getStatusLabel(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        width="160px"
        align="center"
      >
        <template slot-scope="{row}">
          <span>{{ row.createTime }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="最后登录"
        width="160px"
        align="center"
      >
        <template slot-scope="{row}">
          <span>{{ row.lastLoginTime }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="操作"
        align="center"
        width="200"
        class-name="small-padding fixed-width"
      >
        <template slot-scope="{row}">
          <el-button
            type="primary"
            size="mini"
            @click="handleEdit(row)"
          >
            编辑
          </el-button>
          <el-button
            v-if="row.status === 'disabled'"
            size="mini"
            type="success"
            @click="handleToggleStatus(row, 'enabled')"
          >
            启用
          </el-button>
          <el-button
            v-if="row.status === 'enabled'"
            size="mini"
            type="warning"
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
      title="确认操作"
      :visible.sync="confirmDialogVisible"
      width="400px"
    >
      <div style="padding: 20px;">
        <i class="el-icon-warning" style="font-size: 48px; color: #E6A23C; display: block; text-align: center; margin: 0 auto 20px;"></i>
        <p style="text-align: center; font-size: 16px; margin-bottom: 10px;">{{ confirmMessage }}</p>
        <p style="text-align: center; color: #909399;">共选中 {{ selectedIds.length }} 个用户</p>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="confirmDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="confirmLoading"
          @click="handleConfirmAction"
        >
          确认
        </el-button>
      </div>
    </el-dialog>

    <el-dialog
      title="操作结果"
      :visible.sync="resultDialogVisible"
      width="400px"
    >
      <div style="padding: 20px;">
        <i 
          :class="resultSuccess ? 'el-icon-success' : 'el-icon-error'" 
          :style="{ fontSize: '48px', color: resultSuccess ? '#67C23A' : '#F56C6C', display: 'block', textAlign: 'center', margin: '0 auto 20px' }"
        ></i>
        <p style="text-align: center; font-size: 16px;">{{ resultMessage }}</p>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="resultDialogVisible = false">确定</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { fetchUserList, updateUserStatus } from '@/api/user-list'
import Pagination from '@/components/Pagination'

export default {
  name: 'UserList',
  components: { Pagination },
  filters: {},
  data() {
    return {
      tableKey: 0,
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
      pendingAction: null,
      resultDialogVisible: false,
      resultSuccess: false,
      resultMessage: ''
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
      this.getList()
    },
    handleSelectionChange(selection) {
      this.selectedRows = selection
      this.selectedIds = selection.map(item => item.id)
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
        message: '添加用户功能演示',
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
      this.confirmMessage = '确定要批量启用选中的用户吗？'
      this.pendingAction = {
        type: 'batch',
        ids: [...this.selectedIds],
        targetStatus: 'enabled'
      }
      this.confirmDialogVisible = true
    },
    handleBatchDisable() {
      this.confirmMessage = '确定要批量停用选中的用户吗？'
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

      updateUserStatus({ ids, status: targetStatus }).then(response => {
        this.confirmLoading = false
        this.confirmDialogVisible = false

        const { success, message } = response.data
        this.resultSuccess = success
        this.resultMessage = message
        this.resultDialogVisible = true

        if (success) {
          this.selectedIds = []
          this.selectedRows = []
          this.getList()
        }
      }).catch(() => {
        this.confirmLoading = false
        this.confirmDialogVisible = false

        this.resultSuccess = false
        this.resultMessage = '操作失败，请稍后重试'
        this.resultDialogVisible = true
      })
    }
  }
}
</script>

<style scoped>
.batch-operation {
  display: inline-block;
  margin-left: 20px;
  padding-left: 20px;
  border-left: 1px solid #dcdfe6;
}
</style>
