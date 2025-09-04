import React, { useState, useEffect } from "react";
import axios from "axios";
import { getAuthHeader } from "../utils/auth";
import LoaderComponent from "./LoaderComponent";

const LeaveManagement = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    employeeId: "",
    fromDate: "",
    toDate: "",
    leaveType: "paid",
    reason: "",
  });
  const [dayWiseData, setDayWiseData] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [fetching, setFetching] = useState(false);
  const [leaveBalances, setLeaveBalances] = useState({});

  // Month names for formatting date
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    const day = date.getDate();
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
  };

  // Initialize leave balances for employees (12 paid leaves per year)
  const initializeLeaveBalances = (employeeList) => {
    const balances = {};
    employeeList.forEach(emp => {
      balances[emp._id] = {
        paidLeaves: 12, // 12 paid leaves per year as per company policy
        sickLeaves: 12, // 12 sick leaves per year (no salary cut)
        usedPaidLeaves: 0,
        usedSickLeaves: 0
      };
    });
    setLeaveBalances(balances);
  };

  // Fetch employees for dropdown
  const fetchEmployees = async () => {
    try {
      const headers = getAuthHeader();
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/employees`,
        { headers }
      );
      const employeeData = res.data || [];
      setEmployees(employeeData);
      initializeLeaveBalances(employeeData);
    } catch (err) {
      console.error("Error fetching employees:", err);
    }
  };

  // Fetch leaves
  const fetchLeaves = async () => {
    try {
      setFetching(true);
      const headers = getAuthHeader();
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/leaves`,
        { headers }
      );
      setLeaves(res.data || []);
    } catch (err) {
      console.error("Error fetching leaves:", err);
      // For now, use mock data if API fails
      setLeaves([]);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
    fetchLeaves();
  }, []);

  // Prevent background scroll when modal open
  useEffect(() => {
    if (isModalOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "auto";
    return () => { document.body.style.overflow = "auto"; };
  }, [isModalOpen]);

  // Generate day-wise data when dates change (excluding Sundays)
  const generateDayWiseData = (fromDate, toDate) => {
    if (!fromDate || !toDate) {
      setDayWiseData([]);
      return;
    }

    const startDate = new Date(fromDate);
    const endDate = new Date(toDate);
    const days = [];

    if (endDate < startDate) {
      setDayWiseData([]);
      return;
    }

    for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
      const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
      
      // Skip Sundays (dayOfWeek === 0) as they are compulsory holidays
      if (dayOfWeek === 0) {
        continue;
      }

      const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
      const dateStr = date.toISOString().split('T')[0];
      const formattedDate = formatDate(dateStr);
      
      days.push({
        date: dateStr,
        formattedDate,
        dayName,
        leaveType: 'full' // default to full day
      });
    }

    setDayWiseData(days);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: "" });

    // Generate day-wise data when dates change
    if (name === 'fromDate' || name === 'toDate') {
      const newFromDate = name === 'fromDate' ? value : formData.fromDate;
      const newToDate = name === 'toDate' ? value : formData.toDate;
      generateDayWiseData(newFromDate, newToDate);
    }
  };

  const handleDayTypeChange = (dateStr, leaveType) => {
    setDayWiseData(prev => 
      prev.map(day => 
        day.date === dateStr ? { ...day, leaveType } : day
      )
    );
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.employeeId) newErrors.employeeId = "Employee selection is required";
    if (!formData.fromDate) newErrors.fromDate = "From date is required";
    if (!formData.toDate) newErrors.toDate = "To date is required";
    if (!formData.leaveType) newErrors.leaveType = "Leave type is required";
    if (formData.leaveType === "other" && !formData.reason) {
      newErrors.reason = "Reason is required for other leave type";
    }
    
    // Check if to date is after from date
    if (formData.fromDate && formData.toDate) {
      const fromDate = new Date(formData.fromDate);
      const toDate = new Date(formData.toDate);
      if (toDate < fromDate) {
        newErrors.toDate = "To date must be after from date";
      }
    }

    // Check leave balance for paid and sick leaves
    if (formData.employeeId && (formData.leaveType === "paid" || formData.leaveType === "sick")) {
      const requestedDays = calculateLeaveDays();
      const balance = leaveBalances[formData.employeeId];
      
      if (balance) {
        if (formData.leaveType === "paid" && requestedDays > balance.paidLeaves - balance.usedPaidLeaves) {
          newErrors.leaveType = `Insufficient paid leave balance. Available: ${balance.paidLeaves - balance.usedPaidLeaves} days`;
        }
        if (formData.leaveType === "sick" && requestedDays > balance.sickLeaves - balance.usedSickLeaves) {
          newErrors.leaveType = `Insufficient sick leave balance. Available: ${balance.sickLeaves - balance.usedSickLeaves} days`;
        }
      }
    }
    
    return newErrors;
  };

  const calculateLeaveDays = () => {
    if (dayWiseData.length === 0) return 0;
    
    let totalDays = 0;
    dayWiseData.forEach(day => {
      if (day.leaveType === 'full') {
        totalDays += 1;
      } else if (day.leaveType === 'half') {
        totalDays += 0.5;
      }
    });
    
    return totalDays;
  };

  // Get salary impact based on leave type
  const getSalaryImpact = (leaveType, days) => {
    switch (leaveType) {
      case 'paid':
        return { type: 'No Deduction', description: 'Paid leave - no salary cut' };
      case 'sick':
        return { type: 'No Deduction', description: 'Sick leave - no salary cut' };
      case 'unpaid':
        return { type: 'Salary Deduction', description: `${days} day(s) salary will be deducted` };
      case 'other':
        return { type: 'Salary Deduction', description: `${days} day(s) salary will be deducted` };
      default:
        return { type: 'Unknown', description: 'Contact HR for clarification' };
    }
  };

  // Get available leave balance for selected employee
  const getAvailableBalance = (employeeId, leaveType) => {
    const balance = leaveBalances[employeeId];
    if (!balance) return 0;
    
    switch (leaveType) {
      case 'paid':
        return balance.paidLeaves - balance.usedPaidLeaves;
      case 'sick':
        return balance.sickLeaves - balance.usedSickLeaves;
      default:
        return 'Unlimited';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      setLoading(true);
      const selectedEmployee = employees.find(emp => emp._id === formData.employeeId);
      
      const payload = {
        employee: formData.employeeId,
        fromDate: formData.fromDate,
        toDate: formData.toDate,
        type: formData.leaveType,
        reason: formData.reason,
        days: calculateLeaveDays(),
        dayWiseBreakdown: dayWiseData.map(day => ({
          date: day.date,
          leaveType: day.leaveType
        }))
      };

      const headers = getAuthHeader();
      
      await axios.post(
        `${import.meta.env.VITE_API_URL}/leaves`,
        payload,
        { headers }
      );

      // Update leave balance for paid/sick leaves
      if (formData.leaveType === 'paid' || formData.leaveType === 'sick') {
        setLeaveBalances(prev => ({
          ...prev,
          [formData.employeeId]: {
            ...prev[formData.employeeId],
            ...(formData.leaveType === 'paid' 
              ? { usedPaidLeaves: prev[formData.employeeId].usedPaidLeaves + calculateLeaveDays() }
              : { usedSickLeaves: prev[formData.employeeId].usedSickLeaves + calculateLeaveDays() }
            )
          }
        }));
      }

      // Refresh the leaves list after successful submission
      await fetchLeaves();

      setIsModalOpen(false);
      setFormData({
        employeeId: "",
        fromDate: "",
        toDate: "",
        leaveType: "paid",
        reason: "",
      });
      setDayWiseData([]);
      
      alert("Leave request submitted successfully!");
    } catch (err) {
      console.error("Error saving leave:", err);
      alert("Failed to save leave request. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  const getEmployeeName = (leave) => {
    // First check if employee data is populated from backend
    if (leave.employee && typeof leave.employee === 'object') {
      return `${leave.employee.firstName} ${leave.employee.lastName}`;
    }
    // Fallback to finding in local employees array
    const employee = employees.find(emp => emp._id === (leave.employee || leave.employeeId));
    return employee ? `${employee.firstName} ${employee.lastName}` : "Unknown";
  };

  const getEmployeeCode = (leave) => {
    // First check if employee data is populated from backend
    if (leave.employee && typeof leave.employee === 'object') {
      return leave.employee.code || "-";
    }
    // Fallback to finding in local employees array
    const employee = employees.find(emp => emp._id === (leave.employee || leave.employeeId));
    return employee ? employee.code : "-";
  };

  const getDaysDisplay = (leave) => {
    let display = leave.days?.toString() || "0";
    
    // Check if there's day-wise breakdown to show half/full day info
    if (leave.dayWiseBreakdown && leave.dayWiseBreakdown.length > 0) {
      const fullDays = leave.dayWiseBreakdown.filter(day => day.leaveType === 'full').length;
      const halfDays = leave.dayWiseBreakdown.filter(day => day.leaveType === 'half').length;
      
      if (halfDays > 0 && fullDays > 0) {
        display += ` (${fullDays} full, ${halfDays} half)`;
      } else if (halfDays > 0) {
        display += ` (${halfDays} half day${halfDays > 1 ? 's' : ''})`;
      } else if (fullDays > 0) {
        display += ` (${fullDays} full day${fullDays > 1 ? 's' : ''})`;
      }
    }
    
    return display;
  };

  const getLeaveTypeDisplay = (type) => {
    const types = {
      paid: "Paid Leave",
      unpaid: "Unpaid Leave", 
      sick: "Sick Leave",
      other: "Other"
    };
    return types[type] || type;
  };

  const getStatusColor = (approved) => {
    if (approved === true) return "bg-green-100 text-green-800";
    if (approved === false) return "bg-red-100 text-red-800";
    return "bg-yellow-100 text-yellow-800"; // pending
  };

  const getStatusText = (approved) => {
    if (approved === true) return "Approved";
    if (approved === false) return "Rejected";
    return "Pending";
  };

  const handleApproveLeave = async (leaveId) => {
    try {
      const headers = getAuthHeader();
      await axios.put(
        `${import.meta.env.VITE_API_URL}/leaves/${leaveId}/approve`,
        {},
        { headers }
      );
      
      // Refresh the leaves list
      await fetchLeaves();
      alert("Leave approved successfully!");
    } catch (error) {
      console.error("Error approving leave:", error);
      alert("Failed to approve leave.");
    }
  };

  // Calculate working days in a month (excluding Sundays)
  const getWorkingDaysInMonth = (year, month) => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    let workingDays = 0;
    
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dayOfWeek = date.getDay(); // 0 = Sunday
      if (dayOfWeek !== 0) { // Exclude Sundays
        workingDays++;
      }
    }
    
    return workingDays;
  };

  // Calculate leave days for an employee in a specific month
  const getLeaveDaysInMonth = (employeeId, year, month) => {
    let totalLeaveDays = 0;
    
    leaves.forEach(leave => {
      // Check if leave belongs to this employee
      const leaveEmployeeId = typeof leave.employee === 'object' ? leave.employee._id : leave.employee;
      if (leaveEmployeeId !== employeeId) return;
      
      // Check if leave is approved
      if (!leave.approved) return;
      
      const fromDate = new Date(leave.fromDate);
      const toDate = new Date(leave.toDate);
      const monthStart = new Date(year, month, 1);
      const monthEnd = new Date(year, month + 1, 0);
      
      // Check if leave overlaps with the month
      if (toDate < monthStart || fromDate > monthEnd) return;
      
      // Calculate overlapping days
      const overlapStart = new Date(Math.max(fromDate.getTime(), monthStart.getTime()));
      const overlapEnd = new Date(Math.min(toDate.getTime(), monthEnd.getTime()));
      
      // Use day-wise breakdown if available, otherwise calculate based on date range
      if (leave.dayWiseBreakdown && leave.dayWiseBreakdown.length > 0) {
        leave.dayWiseBreakdown.forEach(day => {
          const dayDate = new Date(day.date);
          if (dayDate >= monthStart && dayDate <= monthEnd) {
            totalLeaveDays += day.leaveType === 'half' ? 0.5 : 1;
          }
        });
      } else {
        // Fallback: calculate based on date range (excluding Sundays)
        for (let date = new Date(overlapStart); date <= overlapEnd; date.setDate(date.getDate() + 1)) {
          const dayOfWeek = date.getDay();
          if (dayOfWeek !== 0) { // Exclude Sundays
            totalLeaveDays += 1;
          }
        }
      }
    });
    
    return totalLeaveDays;
  };

  // Generate monthly summary data
  const generateMonthlySummary = () => {
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();
    
    const summary = employees.map(employee => {
      const workingDays = getWorkingDaysInMonth(currentYear, currentMonth);
      const leaveDays = getLeaveDaysInMonth(employee._id, currentYear, currentMonth);
      const actualWorkingDays = workingDays - leaveDays;
      
      return {
        employeeId: employee._id,
        employeeName: `${employee.firstName} ${employee.lastName}`,
        employeeCode: employee.code,
        workingDays,
        leaveDays,
        actualWorkingDays
      };
    });
    
    return summary;
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Leave Management</h1>
        <button
          onClick={() => {
            setFormData({
              employeeId: "",
              fromDate: "",
              toDate: "",
              leaveType: "paid",
              reason: "",
            });
            setDayWiseData([]);
            setIsModalOpen(true);
          }}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          Add Leave
        </button>
      </div>

      {/* Leave Records Table */}
      <div className="overflow-x-auto">
        {fetching ? (
          <LoaderComponent text="Loading leave records..." variant="inline" />
        ) : leaves.length === 0 ? (
          <p>No leave records found.</p>
        ) : (
          <table className="min-w-full border border-gray-300">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-4 py-2 border">Employee</th>
                <th className="px-4 py-2 border">Code</th>
                <th className="px-4 py-2 border">From Date</th>
                <th className="px-4 py-2 border">To Date</th>
                <th className="px-4 py-2 border">Days</th>
                <th className="px-4 py-2 border">Leave Type</th>
                <th className="px-4 py-2 border">Reason</th>
                <th className="px-4 py-2 border">Status</th>
                <th className="px-4 py-2 border">Applied Date</th>
                <th className="px-4 py-2 border">Actions</th>
              </tr>
            </thead>
            <tbody>
              {leaves.map((leave) => (
                <tr key={leave._id}>
                  <td className="px-4 py-2 border">
                    {getEmployeeName(leave)}
                  </td>
                  <td className="px-4 py-2 border">{getEmployeeCode(leave)}</td>
                  <td className="px-4 py-2 border">{formatDate(leave.fromDate)}</td>
                  <td className="px-4 py-2 border">{formatDate(leave.toDate)}</td>
                  <td className="px-4 py-2 border text-center">
                    <div className="flex flex-col">
                      <span className="font-semibold">{getDaysDisplay(leave)}</span>
                      {leave.dayWiseBreakdown && leave.dayWiseBreakdown.length > 0 && (
                        <span className="text-xs text-gray-500 mt-1">
                          {leave.dayWiseBreakdown.map(day => {
                            const date = new Date(day.date);
                            const dayStr = date.getDate();
                            return `${dayStr}${day.leaveType === 'half' ? 'ⓗ' : ''}`;
                          }).join(', ')}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-2 border">{getLeaveTypeDisplay(leave.type)}</td>
                  <td className="px-4 py-2 border">{leave.reason || "-"}</td>
                  <td className="px-4 py-2 border">
                    <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(leave.approved)}`}>
                      {getStatusText(leave.approved)}
                    </span>
                  </td>
                  <td className="px-4 py-2 border">{formatDate(leave.createdAt)}</td>
                  <td className="px-4 py-2 border">
                    {!leave.approved && (
                      <button
                        onClick={() => handleApproveLeave(leave._id)}
                        className="bg-green-500 text-white px-3 py-1 rounded text-xs hover:bg-green-600"
                      >
                        Approve
                      </button>
                    )}
                    {leave.approved === true && (
                      <span className="text-green-600 text-xs">✓ Approved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Leave Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white border shadow-2xl p-6 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-800 flex items-center">
          
                Add Leave Request
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Employee Dropdown */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
             
                  Select Employee
                </label>
                <select
                  name="employeeId"
                  value={formData.employeeId}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                >
                  <option value="">Choose Employee</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.code} - {emp.firstName} {emp.lastName}
                    </option>
                  ))}
                </select>
                {errors.employeeId && <p className="text-red-500 text-sm mt-1 flex items-center">
                  <span className="mr-1">⚠️</span>{errors.employeeId}
                </p>}
              </div>

              {/* Date Range */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  
                  Leave Duration
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">From Date</label>
                    <input
                      type="date"
                      name="fromDate"
                      value={formData.fromDate}
                      onChange={handleInputChange}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    />
                    {errors.fromDate && <p className="text-red-500 text-xs mt-1 flex items-center">
                      <span className="mr-1">⚠️</span>{errors.fromDate}
                    </p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">To Date</label>
                    <input
                      type="date"
                      name="toDate"
                      value={formData.toDate}
                      onChange={handleInputChange}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    />
                    {errors.toDate && <p className="text-red-500 text-xs mt-1 flex items-center">
                      <span className="mr-1">⚠️</span>{errors.toDate}
                    </p>}
                  </div>
                </div>
              </div>

              {/* Leave Balance & Days Display */}
              {formData.employeeId && (
                <div className="bg-gradient-to-r to-emerald-50 p-4 rounded-lg ">
                  <div className="flex items-center mb-3">
                   
                    <h3 className="text-lg font-bold ">Leave Balance</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="bg-white p-3 rounded-lg">
                      <div className="text-green-600 font-medium">Paid Leaves</div>
                      <div className="text-xl font-bold">
                        {getAvailableBalance(formData.employeeId, 'paid')}/12
                      </div>
                    </div>
                    <div className="bg-white p-3 rounded-lg ">
                      <div className="text-green-600 font-medium">Sick Leaves</div>
                      <div className="text-xl font-bold text-green-800">
                        {getAvailableBalance(formData.employeeId, 'sick')}/12
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {formData.fromDate && formData.toDate && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg ">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      
                      <div>
                        <span className="text-lg font-bold text-blue-800">Total Leave Days: {calculateLeaveDays()}</span>
                        <p className="text-xs text-blue-600 mt-1">
                          * Sundays are automatically excluded as they are compulsory holidays
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Salary Impact Display */}
              {formData.leaveType && formData.fromDate && formData.toDate && (
                <div className={`p-4 rounded-lg border ${
                  getSalaryImpact(formData.leaveType, calculateLeaveDays()).type === 'No Deduction' 
                    ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200' 
                    : 'bg-gradient-to-r from-orange-50 to-red-50 border-orange-200'
                }`}>
                  <div className="flex items-center">
                    <span className="text-2xl mr-2">
                      {getSalaryImpact(formData.leaveType, calculateLeaveDays()).type === 'No Deduction' ? '' : ''}
                    </span>
                    <div>
                      <div className={`font-bold text-lg ${
                        getSalaryImpact(formData.leaveType, calculateLeaveDays()).type === 'No Deduction' 
                          ? 'text-green-800' 
                          : 'text-orange-800'
                      }`}>
                        {getSalaryImpact(formData.leaveType, calculateLeaveDays()).type}
                      </div>
                      <p className={`text-sm ${
                        getSalaryImpact(formData.leaveType, calculateLeaveDays()).type === 'No Deduction' 
                          ? 'text-green-600' 
                          : 'text-orange-600'
                      }`}>
                        {getSalaryImpact(formData.leaveType, calculateLeaveDays()).description}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Leave Type & Reason */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">

                  Leave Details
                </label>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Leave Type</label>
                    <select
                      name="leaveType"
                      value={formData.leaveType}
                      onChange={handleInputChange}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    >
                      <option value="paid"> Paid Leave</option>
                      <option value="unpaid"> Unpaid Leave</option>
                      <option value="sick">Sick Leave</option>
                      <option value="other"> Other</option>
                    </select>
                    {errors.leaveType && <p className="text-red-500 text-xs mt-1 flex items-center">
                      <span className="mr-1">⚠️</span>{errors.leaveType}
                    </p>}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Reason {formData.leaveType === "other" && <span className="text-red-500">*</span>}
                    </label>
                    <textarea
                      name="reason"
                      value={formData.reason}
                      onChange={handleInputChange}
                      rows="3"
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all resize-none"
                      placeholder="Enter reason for leave..."
                    />
                    {errors.reason && <p className="text-red-500 text-xs mt-1 flex items-center">
                      <span className="mr-1">⚠️</span>{errors.reason}
                    </p>}
                  </div>
                </div>
              </div>

              {/* Day-wise Breakdown Table */}
              {dayWiseData.length > 0 && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">
                 
                    Day-wise Leave Details
                  </label>
                  <div className="bg-white border border-gray-200 rounded-lg shadow-sm max-h-64 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gradient-to-r from-blue-50 to-indigo-50 sticky top-0">
                        <tr>
                          <th className="px-4 py-3 text-left border-b border-blue-200 font-semibold text-blue-800">Date</th>
                          <th className="px-4 py-3 text-left border-b border-blue-200 font-semibold text-blue-800">Day</th>
                          <th className="px-4 py-3 text-left border-b border-blue-200 font-semibold text-blue-800">Leave Type</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dayWiseData.map((day, index) => (
                          <tr key={day.date} className={`hover:bg-blue-25 transition-colors ${index % 2 === 0 ? "bg-white" : "bg-gray-25"}`}>
                            <td className="px-4 py-3 border-b border-gray-100 font-medium">{day.formattedDate}</td>
                            <td className="px-4 py-3 border-b border-gray-100 text-gray-600">{day.dayName}</td>
                            <td className="px-4 py-3 border-b border-gray-100">
                              <select
                                value={day.leaveType}
                                onChange={(e) => handleDayTypeChange(day.date, e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                              >
                                <option value="full">Full Day</option>
                                <option value="half">Half Day</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-all font-medium flex items-center"
                >
         
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 transition-all font-medium flex items-center shadow-lg"
                >
                  {loading ? (
                    <LoaderComponent text="Submitting..." variant="button" size="small" />
                  ) : (
                    <>
                  
                      Submit Leave Request
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeaveManagement;
