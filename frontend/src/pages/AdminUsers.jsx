import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import Layout from '../components/Layout'
import { 
  Users, UserPlus, Search, Filter, 
  MoreVertical, Shield, Trash2, CheckCircle, XCircle 
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function AdminUsers() {
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  const { data: users, isLoading, error } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => api.get('/admin/users')
  })

  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, role }) => api.put(`/admin/users/${id}/role`, { role }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries(['admin-users'])
      toast.success(`User role updated to ${variables.role}`)
    },
    onError: (err) => {
      toast.error(err?.response?.data?.detail || 'Failed to update role')
    }
  })

  const deleteUserMutation = useMutation({
    mutationFn: async (id) => api.delete(`/admin/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-users'])
      toast.success('User has been removed from the system.')
    }
  })

  const filteredUsers = users?.filter(u => {
    const matchesSearch = u.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          u.email?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesRole = roleFilter === 'all' || u.role === roleFilter
    return matchesSearch && matchesRole
  })

  return (
    <Layout>
      <div className="space-y-6">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
            <p className="text-slate-500">Manage system access, roles, and user permissions.</p>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20">
            <UserPlus size={20} />
            Add New User
          </button>
        </header>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by name or email..." 
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-slate-400" />
            <select 
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">All Roles</option>
              <option value="admin">Admin</option>
              <option value="hr">HR Manager</option>
              <option value="candidate">Candidate</option>
              <option value="employee">Employee</option>
            </select>
          </div>
        </div>

        {/* User Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">User</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Role</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  [1, 2, 3].map(i => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan="4" className="px-6 py-8"><div className="h-4 bg-slate-100 rounded w-full"></div></td>
                    </tr>
                  ))
                ) : error ? (
                  <tr>
                    <td colSpan="4" className="px-6 py-12 text-center">
                      <Users size={48} className="mx-auto text-red-200 mb-4" />
                      <p className="text-red-500 font-medium mb-2">Unable to load user list</p>
                      <p className="text-slate-400 text-sm mb-4">We could not retrieve the user directory. Please check your connection and try again.</p>
                      <button onClick={() => queryClient.invalidateQueries(['admin-users'])} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors">
                        Retry Loading
                      </button>
                    </td>
                  </tr>
                ) : filteredUsers?.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold font-outfit">
                          {user.full_name?.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{user.full_name}</p>
                          <p className="text-sm text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <select 
                        value={user.role}
                        onChange={(e) => {
                          const newRole = e.target.value;
                          if (newRole === user.role) return;
                          if (!confirm(`Change ${user.full_name}'s role from "${user.role}" to "${newRole}"? This will immediately affect their access.`)) return;
                          updateRoleMutation.mutate({ id: user.id, role: newRole })
                        }}
                        className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider outline-none border-none cursor-pointer ${
                          user.role === 'admin' ? 'bg-indigo-50 text-indigo-600' :
                          user.role === 'hr' ? 'bg-pink-50 text-pink-600' :
                          'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <option value="admin">Admin</option>
                        <option value="hr">HR</option>
                        <option value="candidate">Candidate</option>
                        <option value="employee">Employee</option>
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <span className="flex items-center gap-1.5 text-sm text-emerald-600 font-medium">
                        <CheckCircle size={14} /> Active
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => { if(confirm(`Remove ${user.full_name} from the system? This action cannot be undone and the user will lose all access.`)) deleteUserMutation.mutate(user.id) }} 
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          aria-label={`Delete user ${user.full_name}`}
                          title="Delete user"
                        >
                          <Trash2 size={18} />
                        </button>
                        <button 
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          aria-label={`More options for ${user.full_name}`}
                          title="More options"
                        >
                          <MoreVertical size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!isLoading && filteredUsers?.length === 0 && (
            <div className="p-12 text-center">
              <Users size={48} className="mx-auto text-slate-200 mb-4" />
              <p className="text-slate-500 font-medium">No users match your search.</p>
              <p className="text-slate-400 text-sm mt-1">Try adjusting your search terms or filters.</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
