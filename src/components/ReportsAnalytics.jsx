import React, { useState, useEffect } from "react";
import axios from "axios";
import { getAuthHeader } from "../utils/auth";
import LoaderComponent from "./LoaderComponent";

const ReportsAnalytics = () => {
  const [reportType, setReportType] = useState('attendance');
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState([]);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const headers = getAuthHeader();
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/employees`, { headers });
      setEmployees(res.data || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const generateReport = async () => {
    try {
      setLoading(true);
      const headers = getAuthHeader();
      
      // Mock report generation - replace with actual API calls
      let mockData;
      
      switch (reportType) {
        case 'attendance':
          mockData = {
            summary: {
              totalEmployees: employees.length,
              averageAttendance: 92.5,
              totalWorkingDays: 22,
              totalPresentDays: employees.length * 20
            },
            employeeData: employees.map(emp => ({
              ...emp,
              presentDays: Math.floor(Math.random() * 3) + 20,
              absentDays: Math.floor(Math.random() * 3),
              halfDays: Math.floor(Math.random() * 2),
              attendancePercentage: Math.floor(Math.random() * 10) + 90
            }))
          };
          break;
          
        case 'payroll':
          mockData = {
            summary: {
              totalSalaryPaid: employees.reduce((sum, emp) => sum + (emp.basicSalary || 25000), 0),
              averageSalary: employees.length ? employees.reduce((sum, emp) => sum + (emp.basicSalary || 25000), 0) / employees.length : 0,
              totalDeductions: employees.length * 3500,
              netPayroll: employees.reduce((sum, emp) => sum + (emp.basicSalary || 25000), 0) - (employees.length * 3500)
            },
            employeeData: employees.map(emp => ({
              ...emp,
              grossSalary: emp.basicSalary || 25000,
              deductions: 3500,
              netSalary: (emp.basicSalary || 25000) - 3500,
              overtimePay: Math.floor(Math.random() * 2000)
            }))
          };
          break;
          
        case 'leaves':
          mockData = {
            summary: {
              totalLeavesTaken: employees.length * 2,
              pendingLeaves: Math.floor(employees.length * 0.3),
              approvedLeaves: employees.length * 2,
              rejectedLeaves: Math.floor(employees.length * 0.1)
            },
            employeeData: employees.map(emp => ({
              ...emp,
              totalLeaves: Math.floor(Math.random() * 5) + 1,
              sickLeaves: Math.floor(Math.random() * 2),
              casualLeaves: Math.floor(Math.random() * 3),
              annualLeaves: Math.floor(Math.random() * 4)
            }))
          };
          break;
          
        default:
          mockData = {};
      }
      
      setReportData(mockData);
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const exportReport = (format) => {
    if (!reportData) return;
    
    if (format === 'csv') {
      const csvContent = convertToCSV(reportData.employeeData);
      downloadFile(csvContent, `${reportType}_report.csv`, 'text/csv');
    } else if (format === 'pdf') {
      alert('PDF export functionality will be implemented with a PDF library');
    }
  };

  const convertToCSV = (data) => {
    if (!data || data.length === 0) return '';
    
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(row => Object.values(row).join(','));
    return [headers, ...rows].join('\n');
  };

  const downloadFile = (content, fileName, contentType) => {
    const blob = new Blob([content], { type: contentType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  const AttendanceReport = ({ data }) => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-blue-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-blue-600">Total Employees</h3>
          <p className="text-2xl font-bold text-blue-900">{data.summary.totalEmployees}</p>
        </div>
        <div className="bg-green-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-green-600">Average Attendance</h3>
          <p className="text-2xl font-bold text-green-900">{data.summary.averageAttendance}%</p>
        </div>
        <div className="bg-yellow-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-yellow-600">Working Days</h3>
          <p className="text-2xl font-bold text-yellow-900">{data.summary.totalWorkingDays}</p>
        </div>
        <div className="bg-purple-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-purple-600">Total Present Days</h3>
          <p className="text-2xl font-bold text-purple-900">{data.summary.totalPresentDays}</p>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-300">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 border text-left">Employee</th>
              <th className="px-4 py-2 border text-left">Code</th>
              <th className="px-4 py-2 border text-center">Present Days</th>
              <th className="px-4 py-2 border text-center">Absent Days</th>
              <th className="px-4 py-2 border text-center">Half Days</th>
              <th className="px-4 py-2 border text-center">Attendance %</th>
            </tr>
          </thead>
          <tbody>
            {data.employeeData.map(emp => (
              <tr key={emp._id} className="hover:bg-gray-50">
                <td className="px-4 py-2 border">{emp.firstName} {emp.lastName}</td>
                <td className="px-4 py-2 border">{emp.code}</td>
                <td className="px-4 py-2 border text-center">{emp.presentDays}</td>
                <td className="px-4 py-2 border text-center">{emp.absentDays}</td>
                <td className="px-4 py-2 border text-center">{emp.halfDays}</td>
                <td className="px-4 py-2 border text-center">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    emp.attendancePercentage >= 95 ? 'bg-green-100 text-green-800' :
                    emp.attendancePercentage >= 90 ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {emp.attendancePercentage}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const PayrollReport = ({ data }) => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-green-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-green-600">Total Salary Paid</h3>
          <p className="text-2xl font-bold text-green-900">₹{data.summary.totalSalaryPaid.toLocaleString()}</p>
        </div>
        <div className="bg-blue-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-blue-600">Average Salary</h3>
          <p className="text-2xl font-bold text-blue-900">₹{Math.round(data.summary.averageSalary).toLocaleString()}</p>
        </div>
        <div className="bg-red-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-red-600">Total Deductions</h3>
          <p className="text-2xl font-bold text-red-900">₹{data.summary.totalDeductions.toLocaleString()}</p>
        </div>
        <div className="bg-purple-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-purple-600">Net Payroll</h3>
          <p className="text-2xl font-bold text-purple-900">₹{data.summary.netPayroll.toLocaleString()}</p>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-300">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 border text-left">Employee</th>
              <th className="px-4 py-2 border text-left">Code</th>
              <th className="px-4 py-2 border text-right">Gross Salary</th>
              <th className="px-4 py-2 border text-right">Deductions</th>
              <th className="px-4 py-2 border text-right">Overtime Pay</th>
              <th className="px-4 py-2 border text-right">Net Salary</th>
            </tr>
          </thead>
          <tbody>
            {data.employeeData.map(emp => (
              <tr key={emp._id} className="hover:bg-gray-50">
                <td className="px-4 py-2 border">{emp.firstName} {emp.lastName}</td>
                <td className="px-4 py-2 border">{emp.code}</td>
                <td className="px-4 py-2 border text-right">₹{emp.grossSalary.toLocaleString()}</td>
                <td className="px-4 py-2 border text-right">₹{emp.deductions.toLocaleString()}</td>
                <td className="px-4 py-2 border text-right">₹{emp.overtimePay.toLocaleString()}</td>
                <td className="px-4 py-2 border text-right font-medium">₹{emp.netSalary.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const LeaveReport = ({ data }) => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-blue-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-blue-600">Total Leaves Taken</h3>
          <p className="text-2xl font-bold text-blue-900">{data.summary.totalLeavesTaken}</p>
        </div>
        <div className="bg-yellow-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-yellow-600">Pending Leaves</h3>
          <p className="text-2xl font-bold text-yellow-900">{data.summary.pendingLeaves}</p>
        </div>
        <div className="bg-green-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-green-600">Approved Leaves</h3>
          <p className="text-2xl font-bold text-green-900">{data.summary.approvedLeaves}</p>
        </div>
        <div className="bg-red-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-red-600">Rejected Leaves</h3>
          <p className="text-2xl font-bold text-red-900">{data.summary.rejectedLeaves}</p>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-300">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 border text-left">Employee</th>
              <th className="px-4 py-2 border text-left">Code</th>
              <th className="px-4 py-2 border text-center">Total Leaves</th>
              <th className="px-4 py-2 border text-center">Sick Leaves</th>
              <th className="px-4 py-2 border text-center">Casual Leaves</th>
              <th className="px-4 py-2 border text-center">Annual Leaves</th>
            </tr>
          </thead>
          <tbody>
            {data.employeeData.map(emp => (
              <tr key={emp._id} className="hover:bg-gray-50">
                <td className="px-4 py-2 border">{emp.firstName} {emp.lastName}</td>
                <td className="px-4 py-2 border">{emp.code}</td>
                <td className="px-4 py-2 border text-center">{emp.totalLeaves}</td>
                <td className="px-4 py-2 border text-center">{emp.sickLeaves}</td>
                <td className="px-4 py-2 border text-center">{emp.casualLeaves}</td>
                <td className="px-4 py-2 border text-center">{emp.annualLeaves}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Reports & Analytics</h1>
        <p className="text-gray-600 mt-2">Generate comprehensive reports for payroll management</p>
      </div>

      {/* Report Configuration */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Report Configuration</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="attendance">Attendance Report</option>
              <option value="payroll">Payroll Report</option>
              <option value="leaves">Leave Report</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({...dateRange, startDate: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({...dateRange, endDate: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div className="flex items-end">
            <button
              onClick={generateReport}
              disabled={loading}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {loading ? (
                <LoaderComponent text="Generating..." variant="button" size="small" />
              ) : (
                'Generate Report'
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Report Results */}
      {reportData && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="p-6 border-b border-gray-200 flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900">
              {reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report
            </h3>
            <div className="flex space-x-2">
              <button
                onClick={() => exportReport('csv')}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
              >
                📊 Export CSV
              </button>
              <button
                onClick={() => exportReport('pdf')}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
              >
                📄 Export PDF
              </button>
            </div>
          </div>
          
          <div className="p-6">
            {reportType === 'attendance' && <AttendanceReport data={reportData} />}
            {reportType === 'payroll' && <PayrollReport data={reportData} />}
            {reportType === 'leaves' && <LeaveReport data={reportData} />}
          </div>
        </div>
      )}

      {!reportData && !loading && (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <span className="text-6xl mb-4 block">📊</span>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Report Generated</h3>
          <p className="text-gray-600">Select report type and date range, then click "Generate Report" to view analytics.</p>
        </div>
      )}
    </div>
  );
};

export default ReportsAnalytics;
