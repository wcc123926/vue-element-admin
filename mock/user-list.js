
const Mock = require('mockjs')

const List = []
const count = 100

const statusOptions = ['enabled', 'disabled']
const roleOptions = ['admin', 'editor', 'viewer']

for (let i = 0; i < count; i++) {
  List.push(Mock.mock({
    id: '@increment',
    username: '@first',
    email: '@email',
    phone: /^1[34578]\d{9}$/,
    role: function() {
      return roleOptions[Math.floor(Math.random() * roleOptions.length)]
    },
    status: function() {
      return statusOptions[Math.floor(Math.random() * statusOptions.length)]
    },
    createTime: '@datetime',
    lastLoginTime: '@datetime'
  }))
}

module.exports = [
  {
    url: '/vue-element-admin/user-list/list',
    type: 'get',
    response: config => {
      const { status, keyword, page = 1, limit = 20, sort } = config.query

      let mockList = List.filter(item => {
        if (status && item.status !== status) return false
        if (keyword) {
          const keywordLower = keyword.toLowerCase()
          if (item.username.toLowerCase().indexOf(keywordLower) < 0 && 
              item.email.toLowerCase().indexOf(keywordLower) < 0) {
            return false
          }
        }
        return true
      })

      if (sort === '-id') {
        mockList = mockList.reverse()
      }

      const pageList = mockList.filter((item, index) => index < limit * page && index >= limit * (page - 1))

      return {
        code: 20000,
        data: {
          total: mockList.length,
          items: pageList
        }
      }
    }
  },

  {
    url: '/vue-element-admin/user-list/update-status',
    type: 'post',
    response: config => {
      const { ids, status } = config.body
      
      if (!ids || !status) {
        return {
          code: 60204,
          message: '参数错误'
        }
      }

      const idList = Array.isArray(ids) ? ids : [ids]
      
      let successCount = 0
      idList.forEach(id => {
        const user = List.find(item => item.id === +id)
        if (user) {
          user.status = status
          successCount++
        }
      })

      if (successCount === idList.length) {
        return {
          code: 20000,
          data: {
            success: true,
            message: `成功更新 ${successCount} 个用户状态`
          }
        }
      } else {
        return {
          code: 20000,
          data: {
            success: false,
            message: `部分更新失败，成功 ${successCount} 个，失败 ${idList.length - successCount} 个`
          }
        }
      }
    }
  }
]
