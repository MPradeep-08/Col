import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import api from '../services/api'

export default function EmployeeOrgChart() {
  const [orgData, setOrgData] = useState({
    ceo: { name: 'Harvey Specter', role: 'CTO', id: 1, children: [
      { name: 'Mike Ross', role: 'Backend Lead', id: 2, children: [
        { name: 'Alice Cooper', role: 'Senior Developer', id: 3, children: [] },
        { name: 'Bob Wilson', role: 'Developer', id: 4, children: [] }
      ]},
      { name: 'Sarah HR', role: 'HR Manager', id: 5, children: [
        { name: 'Jane Smith', role: 'UI Designer', id: 6, children: [] },
        { name: 'Charlie Day', role: 'HR Intern', id: 7, children: [] }
      ]}
    ]}
  })

  const navLinks = [
    { to: '/employee/dashboard', label: 'Dashboard', icon: '⊞' },
    { to: '/employee/leave', label: 'Leave Requests', icon: '🏖️' },
    { to: '/employee/payslip', label: 'My Payslips', icon: '💸' },
    { to: '/employee/org-chart', label: 'Org Chart', icon: '🌳' },
  ]

  const OrgNode = ({ node }) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ 
        background: 'white', border: '1.5px solid #1E40AF', borderRadius: '12px', 
        padding: '16px 24px', textAlign: 'center', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
        width: '200px', margin: '20px'
      }}>
        <div style={{ width: '40px', height: '40px', background: '#F1F5F9', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', fontSize: '18px', fontWeight: '700', color: '#1E40AF' }}>
          {node.name[0]}
        </div>
        <div style={{ fontSize: '14px', fontWeight: '700', color: '#0F172A', marginBottom: '4px' }}>{node.name}</div>
        <div style={{ fontSize: '11px', fontWeight: '600', color: '#64748B', textTransform: 'uppercase' }}>{node.role}</div>
      </div>
      
      {node.children && node.children.length > 0 && (
        <div style={{ display: 'flex', position: 'relative', marginTop: '10px' }}>
          {/* Vertical line from parent */}
          <div style={{ position: 'absolute', top: '-10px', left: '50%', width: '1.5px', height: '10px', background: '#94A3B8' }}></div>
          
          {/* Horizontal line connecting children */}
          <div style={{ 
            position: 'absolute', top: '0', left: `${100 / node.children.length / 2}%`, 
            right: `${100 / node.children.length / 2}%`, height: '1.5px', background: '#94A3B8' 
          }}></div>

          {node.children.map((child, i) => (
            <div key={child.id} style={{ position: 'relative' }}>
              {/* Vertical line to child */}
              <div style={{ position: 'absolute', top: '0', left: '50%', width: '1.5px', height: '10px', background: '#94A3B8' }}></div>
              <OrgNode node={child} />
            </div>
          ))}
        </div>
      )}
    </div>
  )

  return (
    <Layout title="Company Hierarchy" navLinks={navLinks}>
      <div style={{ 
        background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', 
        padding: '40px', minHeight: '600px', display: 'flex', justifyContent: 'center', overflow: 'auto' 
      }}>
        <OrgNode node={orgData.ceo} />
      </div>
    </Layout>
  )
}
