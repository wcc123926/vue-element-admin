
import request from '@/utils/request'

export function fetchUserList(query) {
  return request({
    url: '/vue-element-admin/user-list/list',
    method: 'get',
    params: query
  })
}

export function updateUserStatus(data) {
  return request({
    url: '/vue-element-admin/user-list/update-status',
    method: 'post',
    data
  })
}
