import React, { useState, useEffect } from "react";
import axios from "axios";
import { getAuthHeader } from "../utils/auth";
import LoaderComponent from "./LoaderComponent";

const PayrollDashboard = () => {
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    pendingLeaves: 0,
    pendingPayroll: 0, 
    totalSalaryBudget: 0
  });
  const [loading, setLoading] = useState(true);
  const [recentActivities, setRecentActivities] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const headers = getAuthHeader();
      
      // Fetch dashboard statistics
      const [employeesRes, attendanceRes, leavesRes] = await Promise.all([
        axios.get(`${import.meta.env.VITE_API_URL}/employees`, { headers }),
        axios.get(`${import.meta.env.VITE_API_URL}/attendance/today`, { headers }),
        axios.get(`${import.meta.env.VITE_API_URL}/leaves/pending`, { headers })
      ]);

      const employees = employeesRes.data || [];
      const todayAttendance = attendanceRes.data || [];
      const pendingLeaves = leavesRes.data || [];

      // Calculate statistics
      const totalSalary = employees.reduce((sum, emp) => sum + (emp.salary || 0), 0);
      const presentCount = todayAttendance.filter(att => att.status === 'Present').length;

      setStats({
        totalEmployees: employees.length,
        presentToday: presentCount,
        pendingLeaves: pendingLeaves.length,
        pendingPayroll: employees.filter(emp => emp.payrollStatus === 'pending').length,
        totalSalaryBudget: totalSalary
      });

      // Mock recent activities
      setRecentActivities([
        { id: 1, type: 'attendance', message: 'Daily attendance marked for 25 employees', time: '2 hours ago' },
        { id: 2, type: 'leave', message: 'Leave request approved for John Doe', time: '4 hours ago' },
        { id: 3, type: 'payroll', message: 'Payroll processed for March 2024', time: '1 day ago' },
        { id: 4, type: 'employee', message: 'New employee Sarah Wilson added', time: '2 days ago' }
      ]);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon, color, subtitle }) => (
    <div className={`bg-white rounded-lg shadow-md p-6 border-l-4 ${color}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`text-3xl ${color.replace('border-l-', 'text-')}`}>
          {icon}
        </div>
      </div>
    </div>
  );

  const ActivityItem = ({ activity }) => {
    const getActivityIcon = (type) => {
      switch (type) {
        case 'attendance': return '📊';
        case 'leave': return '📅';
        case 'payroll': return '💰';
        case 'employee': return '👤';
        default: return '📋';
      }
    };

    return (
      <div className="flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg">
        <span className="text-2xl">{getActivityIcon(activity.type)}</span>
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-900">{activity.message}</p>
          <p className="text-xs text-gray-500">{activity.time}</p>
        </div>
      </div>
    );
  };

  if (loading) {
    return <LoaderComponent text="Loading dashboard..." variant="inline" />;
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Payroll Dashboard</h1>
        <p className="text-gray-600 mt-2">Overview of your organization's payroll system</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Employees"
          value={stats.totalEmployees}
          icon="👥"
          color="border-l-blue-500"
          subtitle="Active workforce"
        />
        <StatCard
          title="Present Today"
          value={`${stats.presentToday}/${stats.totalEmployees}`}
          icon="✅"
          color="border-l-green-500"
          subtitle={`${Math.round((stats.presentToday / stats.totalEmployees) * 100)}% attendance`}
        />
        <StatCard
          title="Pending Leaves"
          value={stats.pendingLeaves}
          icon="📋"
          color="border-l-yellow-500"
          subtitle="Awaiting approval"
        />
        <StatCard
          title="Monthly Budget"
          value={`₹${stats.totalSalaryBudget.toLocaleString()}`}
          icon="💰"
          color="border-l-purple-500"
          subtitle="Total salary budget"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <button className="w-full flex items-center space-x-3 p-3 text-left hover:bg-blue-50 rounded-lg border border-gray-200">
              <span className="text-2xl">📊</span>
              <div>
                <p className="font-medium">Mark Attendance</p>
                <p className="text-sm text-gray-500">Record daily attendance</p>
              </div>
            </button>
            <button className="w-full flex items-center space-x-3 p-3 text-left hover:bg-green-50 rounded-lg border border-gray-200">
              <span className="text-2xl">💰</span>
              <div>
                <p className="font-medium">Process Payroll</p>
                <p className="text-sm text-gray-500">Generate salary slips</p>
              </div>
            </button>
            <button className="w-full flex items-center space-x-3 p-3 text-left hover:bg-yellow-50 rounded-lg border border-gray-200">
              <span className="text-2xl">📋</span>
              <div>
                <p className="font-medium">Approve Leaves</p>
                <p className="text-sm text-gray-500">Review pending requests</p>
              </div>
            </button>
            <button className="w-full flex items-center space-x-3 p-3 text-left hover:bg-purple-50 rounded-lg border border-gray-200">
              <span className="text-2xl">📈</span>
              <div>
                <p className="font-medium">View Reports</p>
                <p className="text-sm text-gray-500">Analytics & insights</p>
              </div>
            </button>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activities</h3>
          <div className="space-y-2">
            {recentActivities.map(activity => (
              <ActivityItem key={activity.id} activity={activity} />
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-200">
            <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              View All Activities →
            </button>
          </div>
        </div>
      </div>

      {/* Additional Metrics */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Attendance Trends</h3>
          <div className="text-center py-8 text-gray-500">
            <p>📊 Attendance chart will be implemented here</p>
            <p className="text-sm mt-2">Weekly/Monthly attendance visualization</p>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Leave Summary</h3>
          <div className="text-center py-8 text-gray-500">
            <p>📅 Leave analytics will be implemented here</p>
            <p className="text-sm mt-2">Leave patterns and utilization</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PayrollDashboard;
