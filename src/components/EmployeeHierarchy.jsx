import React, { useState, useEffect } from "react";
import axios from "axios";
import { getAuthHeader } from "../utils/auth";
import LoaderComponent from "./LoaderComponent";

const EmployeeHierarchy = () => {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    department: '',
    designation: '',
    reportingManager: '',
    role: 'employee', // employee, manager, hr, admin
    grade: '',
    joiningDate: '',
    employmentType: 'full-time' // full-time, part-time, contract, intern
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = getAuthHeader();
      const [employeesRes, departmentsRes] = await Promise.all([
        axios.get(`${import.meta.env.VITE_API_URL}/employees`, { headers }),
        axios.get(`${import.meta.env.VITE_API_URL}/departments`, { headers }).catch(() => ({ data: [] }))
      ]);

      setEmployees(employeesRes.data || []);
      setDepartments(departmentsRes.data || [
        { _id: '1', name: 'Human Resources', code: 'HR' },
        { _id: '2', name: 'Information Technology', code: 'IT' },
        { _id: '3', name: 'Finance & Accounts', code: 'FIN' },
        { _id: '4', name: 'Operations', code: 'OPS' },
        { _id: '5', name: 'Sales & Marketing', code: 'SAL' }
      ]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateHierarchy = async () => {
    if (!selectedEmployee) return;

    try {
      const headers = getAuthHeader();
      await axios.put(
        `${import.meta.env.VITE_API_URL}/employees/${selectedEmployee._id}/hierarchy`,
        formData,
        { headers }
      );
      
      alert('Employee hierarchy updated successfully!');
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error('Error updating hierarchy:', error);
      alert('Failed to update employee hierarchy');
    }
  };

  const openModal = (employee) => {
    setSelectedEmployee(employee);
    setFormData({
      department: employee.department || '',
      designation: employee.designation || '',
      reportingManager: employee.reportingManager || '',
      role: employee.role || 'employee',
      grade: employee.grade || '',
      joiningDate: employee.joiningDate ? employee.joiningDate.split('T')[0] : '',
      employmentType: employee.employmentType || 'full-time'
    });
    setIsModalOpen(true);
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin': return 'bg-red-100 text-red-800';
      case 'hr': return 'bg-purple-100 text-purple-800';
      case 'manager': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getEmploymentTypeColor = (type) => {
    switch (type) {
      case 'full-time': return 'bg-green-100 text-green-800';
      case 'part-time': return 'bg-yellow-100 text-yellow-800';
      case 'contract': return 'bg-orange-100 text-orange-800';
      case 'intern': return 'bg-pink-100 text-pink-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const groupedEmployees = employees.reduce((acc, emp) => {
    const dept = emp.department || 'Unassigned';
    if (!acc[dept]) acc[dept] = [];
    acc[dept].push(emp);
    return acc;
  }, {});

  if (loading) {
    return <LoaderComponent text="Loading employee hierarchy..." variant="inline" />;
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Employee Hierarchy</h1>
        <p className="text-gray-600 mt-2">Manage organizational structure and reporting relationships</p>
      </div>

      {/* Department-wise Employee Cards */}
      <div className="space-y-8">
        {Object.entries(groupedEmployees).map(([department, deptEmployees]) => (
          <div key={department} className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
              <h2 className="text-xl font-bold text-white">{department}</h2>
              <p className="text-blue-100">{deptEmployees.length} employees</p>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {deptEmployees.map(employee => (
                  <div key={employee._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">
                          {employee.firstName} {employee.lastName}
                        </h3>
                        <p className="text-sm text-gray-600">{employee.code}</p>
                      </div>
                      <button
                        onClick={() => openModal(employee)}
                        className="text-blue-600 hover:text-blue-800 text-sm"
                      >
                        Edit
                      </button>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">Designation:</span>
                        <span className="text-sm font-medium">{employee.designation || 'Not set'}</span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">Role:</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleColor(employee.role)}`}>
                          {employee.role || 'employee'}
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">Type:</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getEmploymentTypeColor(employee.employmentType)}`}>
                          {employee.employmentType || 'full-time'}
                        </span>
                      </div>
                      
                      {employee.reportingManager && (
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">Reports to:</span>
                          <span className="text-sm">{employee.reportingManagerName || 'Manager'}</span>
                        </div>
                      )}
                      
                      {employee.grade && (
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">Grade:</span>
                          <span className="text-sm font-medium">{employee.grade}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Hierarchy Update Modal */}
      {isModalOpen && selectedEmployee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                Update Hierarchy - {selectedEmployee.firstName} {selectedEmployee.lastName}
              </h3>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({...formData, department: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Department</option>
                    {departments.map(dept => (
                      <option key={dept._id} value={dept.name}>{dept.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Designation</label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => setFormData({...formData, designation: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Software Engineer"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({...formData, role: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="employee">Employee</option>
                    <option value="manager">Manager</option>
                    <option value="hr">HR</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Employment Type</label>
                  <select
                    value={formData.employmentType}
                    onChange={(e) => setFormData({...formData, employmentType: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="full-time">Full Time</option>
                    <option value="part-time">Part Time</option>
                    <option value="contract">Contract</option>
                    <option value="intern">Intern</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reporting Manager</label>
                  <select
                    value={formData.reportingManager}
                    onChange={(e) => setFormData({...formData, reportingManager: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Manager</option>
                    {employees
                      .filter(emp => emp._id !== selectedEmployee._id && (emp.role === 'manager' || emp.role === 'admin'))
                      .map(manager => (
                        <option key={manager._id} value={manager._id}>
                          {manager.firstName} {manager.lastName} - {manager.designation}
                        </option>
                      ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Grade</label>
                  <input
                    type="text"
                    value={formData.grade}
                    onChange={(e) => setFormData({...formData, grade: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., L1, L2, Senior, Junior"
                  />
                </div>
                
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={formData.joiningDate}
                    onChange={(e) => setFormData({...formData, joiningDate: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateHierarchy}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Update Hierarchy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeHierarchy;
