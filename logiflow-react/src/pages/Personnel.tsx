import React, { useState, useEffect } from 'react';
import AOS from 'aos';

interface Employee {
  id: string;
  name: string;
  initials: string;
  department: string;
  role: string;
  status: string;
  performance: number;
  email: string;
  joinDate: string;
}

interface Department {
  name: string;
  employees: number;
  growth: string;
  color: string;
}

interface NewHire {
  name: string;
  role: string;
  department: string;
  startDate: string;
  avatar: string;
}

export const Personnel: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [newHires, setNewHires] = useState<NewHire[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: string } | null>(null);
  const [showAddEmployee, setShowAddEmployee] = useState(false);
  const [empId, setEmpId] = useState('EMP-' + Math.floor(Math.random() * 900 + 100));
  const [empPassword, setEmpPassword] = useState('Logi*' + Math.random().toString(36).slice(2, 7));
  const [submittingEmployee, setSubmittingEmployee] = useState(false);

  const regenerateEmpPassword = () => {
    setEmpPassword('Logi*' + Math.random().toString(36).slice(2, 7));
    setEmpId('EMP-' + Math.floor(Math.random() * 900 + 100));
    showNotification('Credentials regenerated!', 'info');
  };

  useEffect(() => {
    AOS.init({
      duration: 800,
      once: true,
      offset: 100
    });

    loadUsers();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadUsers = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/admin/users');
      const data = await res.json();
      const users = data.data || [];
      setEmployees(users.map((u: any) => ({
        id: u._id || u.id,
        name: `${u.firstName} ${u.lastName}`,
        initials: `${u.firstName?.[0] || ''}${u.lastName?.[0] || ''}`.toUpperCase(),
        department: u.role === 'driver' ? 'Operations' : u.role === 'admin' ? 'Management' : u.role === 'manager' ? 'Logistics' : 'Customer Service',
        role: u.role.charAt(0).toUpperCase() + u.role.slice(1),
        status: u.status === 'suspended' ? 'Inactive' : 'Active',
        performance: 4.5 + Math.random() * 0.5,
        email: u.email,
        joinDate: u.createdAt?.substring(0, 10) || 'N/A',
      })));

      const roleGroups = { Operations: 0, Logistics: 0, 'Customer Service': 0, Management: 0 };
      users.forEach((u: any) => {
        if (u.role === 'driver') roleGroups.Operations++;
        else if (u.role === 'manager') roleGroups.Logistics++;
        else if (u.role === 'admin') roleGroups.Management++;
        else roleGroups['Customer Service']++;
      });
      setDepartments([
        { name: 'Operations (Drivers)', employees: roleGroups.Operations, growth: `${roleGroups.Operations} total`, color: 'blue' },
        { name: 'Logistics (Managers)', employees: roleGroups.Logistics, growth: `${roleGroups.Logistics} total`, color: 'green' },
        { name: 'Customers', employees: roleGroups['Customer Service'], growth: `${roleGroups['Customer Service']} total`, color: 'purple' },
        { name: 'Management (Admins)', employees: roleGroups.Management, growth: `${roleGroups.Management} total`, color: 'orange' },
      ]);
      setNewHires(users.slice(-3).reverse().map((u: any) => ({
        name: `${u.firstName} ${u.lastName}`, role: u.role, department: u.role === 'driver' ? 'Operations' : 'Other',
        startDate: u.createdAt?.substring(0, 10) || 'N/A', avatar: `${u.firstName?.[0] || ''}${u.lastName?.[0] || ''}`.toUpperCase(),
      })));
    } catch (e) { console.error(e); }
  };

  const filteredEmployees = employees.filter(employee =>
    employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    employee.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
    employee.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const showNotification = (message: string, type: string = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleViewEmployee = (employee: Employee) => {
    setSelectedEmployee(employee);
    setShowModal(true);
  };

  const handleDeleteEmployee = async (employee: Employee) => {
    if (!window.confirm(`Are you sure you want to delete ${employee.name}? This action cannot be undone.`)) return;
    try {
      const res = await fetch(`http://localhost:5000/api/admin/users/${employee.id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        showNotification(`${employee.name} has been deleted successfully.`, 'success');
        loadUsers();
      } else {
        showNotification('Error: ' + data.message, 'error');
      }
    } catch (err) {
      showNotification('Server error while deleting user.', 'error');
    }
  };

  const getStatusColor = (status: string) => {
    const statusColors: { [key: string]: string } = {
      'Active': 'text-green-600 bg-green-100',
      'On Leave': 'text-orange-600 bg-orange-100',
      'Inactive': 'text-slate-600 bg-slate-100'
    };
    return statusColors[status] || 'text-slate-600 bg-slate-100';
  };

  const getDepartmentColor = (color: string) => {
    const colors: { [key: string]: string } = {
      blue: 'bg-blue-500',
      green: 'bg-green-500',
      purple: 'bg-purple-500',
      orange: 'bg-orange-500'
    };
    return colors[color] || 'bg-slate-500';
  };

  const getInitialsColor = (index: number) => {
    const colors = [
      'from-blue-500 to-blue-600',
      'from-green-500 to-green-600',
      'from-orange-500 to-orange-600',
      'from-purple-500 to-purple-600'
    ];
    return colors[index % colors.length];
  };

  return (
    <main className="pt-24 pb-12 bg-slate-50">
      <div className="container mx-auto px-6">
        {/* Header */}
        <div className="mb-8" data-aos="fade-down">
          <h1 className="text-4xl font-bold text-navy mb-2">Personnel Management</h1>
          <p className="text-slate-600 text-lg">Manage your team and track employee performance</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { title: 'Total Users', value: employees.length.toString(), icon: '👥', bg: 'bg-blue-50' },
            { title: 'Active Staff', value: employees.filter(e => e.status === 'Active').length.toString(), icon: '✅', bg: 'bg-green-50' },
            { title: 'Drivers', value: employees.filter(e => e.role === 'Driver').length.toString(), icon: '🚛', bg: 'bg-purple-50' },
            { title: 'Recent Hires', value: newHires.length.toString(), icon: '🆕', bg: 'bg-orange-50' },
          ].map((s, i) => (
            <div key={i} className={`${s.bg} rounded-2xl p-6 border border-slate-100`} data-aos="fade-up" data-aos-delay={i * 100}>
              <div className="text-2xl mb-2">{s.icon}</div>
              <div className="text-3xl font-bold text-navy mb-1">{s.value}</div>
              <div className="text-sm text-slate-600">{s.title}</div>
            </div>
          ))}
        </div>

        {/* Department Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-200" data-aos="fade-up" data-aos-delay="400">
            <h3 className="text-xl font-bold text-navy mb-6">Department Overview</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {departments.map((dept, index) => (
                <div key={index} className="bg-slate-50 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-navy">{dept.name}</h4>
                    <span className="text-xs font-medium text-green-600 bg-green-100 px-2 py-1 rounded-full">
                      {dept.growth}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-2xl font-bold text-navy">{dept.employees}</div>
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 ${getDepartmentColor(dept.color)} rounded-full`}></div>
                      <span className="text-sm text-slate-600">employees</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Employee Directory */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200" data-aos="fade-up" data-aos-delay="600">
          <div className="p-6 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-navy">Employee Directory</h3>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Search employees..."
                  className="px-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-electric"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <button onClick={() => setShowAddEmployee(true)} className="bg-electric text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2 text-sm font-bold">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
                  </svg>
                  Add Employee
                </button>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Employee</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Department</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Performance</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {filteredEmployees.map((employee, index) => (
                  <tr key={index} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className={`w-8 h-8 bg-gradient-to-br ${getInitialsColor(index)} rounded-full flex items-center justify-center text-white text-sm font-semibold`}>
                          {employee.initials}
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-navy">{employee.name}</div>
                          <div className="text-xs text-slate-500">{employee.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{employee.department}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{employee.role}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(employee.status)}`}>
                        {employee.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="text-sm text-slate-600 mr-2">{employee.performance}</div>
                        <div className="w-16 bg-slate-200 rounded-full h-2">
                          <div
                            className="bg-green-500 h-2 rounded-full"
                            style={{ width: `${(employee.performance / 5) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleViewEmployee(employee)}
                        className="text-electric hover:text-blue-600 mr-3"
                      >
                        View
                      </button>
                      <button
                        onClick={() => handleDeleteEmployee(employee)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Employee Details Modal */}
      {showModal && selectedEmployee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4">
            <h3 className="text-2xl font-bold text-navy mb-4">Employee Details</h3>
            <div className="space-y-3">
              <div><strong>Name:</strong> {selectedEmployee.name}</div>
              <div><strong>ID:</strong> {selectedEmployee.id}</div>
              <div><strong>Department:</strong> {selectedEmployee.department}</div>
              <div><strong>Role:</strong> {selectedEmployee.role}</div>
              <div><strong>Status:</strong> {selectedEmployee.status}</div>
              <div><strong>Performance:</strong> {selectedEmployee.performance}/5.0</div>
              <div><strong>Email:</strong> {selectedEmployee.email}</div>
              <div><strong>Join Date:</strong> {selectedEmployee.joinDate}</div>
            </div>
            <button
              onClick={() => setShowModal(false)}
              className="mt-6 w-full bg-electric text-white py-3 rounded-xl hover:bg-blue-600 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Create Employee Modal */}
      {showAddEmployee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-electric px-6 py-5 text-white">
              <h3 className="text-xl font-black">Create Employee Account</h3>
              <p className="text-blue-100 text-sm mt-1">Generate credentials for new staff</p>
            </div>
            <form onSubmit={async (e) => {
              e.preventDefault();
              setSubmittingEmployee(true);
              const form = e.target as HTMLFormElement;
              const fName = (form.elements.namedItem('fname') as HTMLInputElement).value;
              const lName = (form.elements.namedItem('lname') as HTMLInputElement).value;
              const email = (form.elements.namedItem('email') as HTMLInputElement).value;
              const phone = (form.elements.namedItem('phone') as HTMLInputElement).value;
              const role = (form.elements.namedItem('role') as HTMLSelectElement).value;
              try {
                const res = await fetch('http://localhost:5000/api/auth/register', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ firstName: fName, lastName: lName, email, phone, password: empPassword, role })
                });
                const data = await res.json();
                if (data.success) {
                  showNotification(`${role.charAt(0).toUpperCase() + role.slice(1)} account created successfully!`, 'success');
                  form.reset();
                  regenerateEmpPassword();
                  setShowAddEmployee(false);
                  loadUsers();
                } else {
                  showNotification('Error: ' + data.message, 'error');
                }
              } catch { showNotification('Server error', 'error'); }
              setSubmittingEmployee(false);
            }} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">First Name</label>
                  <input name="fname" type="text" required className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">Last Name</label>
                  <input name="lname" type="text" required className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">Email</label>
                  <input name="email" type="email" required className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">Phone</label>
                  <input name="phone" type="tel" required className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-navy mb-1">Employee Role</label>
                <select name="role" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm">
                  <option value="manager">Logistics Manager</option>
                  <option value="driver">Driver / Operator</option>
                  <option value="admin">System Admin</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">Generated ID</label>
                  <input type="text" readOnly value={empId} className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-sm font-mono text-slate-600" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">Generated Password</label>
                  <div className="relative">
                    <input type="text" readOnly value={empPassword} className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-sm font-mono text-slate-600" />
                    <button type="button" onClick={regenerateEmpPassword} className="absolute inset-y-0 right-0 px-3 flex items-center text-electric text-xs font-bold">↻</button>
                  </div>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddEmployee(false)} className="flex-1 py-3 border border-slate-200 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={submittingEmployee} className="flex-1 py-3 bg-electric text-white rounded-xl font-bold text-sm hover:bg-blue-700 disabled:opacity-50">
                  {submittingEmployee ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 px-6 py-4 rounded-xl shadow-lg z-50 ${
          notification.type === 'success' ? 'bg-green-500' : 
          notification.type === 'error' ? 'bg-red-500' : 'bg-blue-500'
        } text-white`}>
          <div className="flex items-center gap-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <div className="font-medium">{notification.message}</div>
          </div>
        </div>
      )}
    </main>
  );
};
