import React, { useEffect, useState } from "react";
import axios from "axios";
import { getAuthHeader } from "../utils/auth";
import LoaderComponent from "../components/LoaderComponent";

function Attendance() {
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [selectedDate, setSelectedDate] = useState("");
  const [today, setToday] = useState("");
  const [fetching, setFetching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [leaveInfo, setLeaveInfo] = useState({});
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [selectedEmployeeForLeave, setSelectedEmployeeForLeave] = useState(null);
  const [leaveFormData, setLeaveFormData] = useState({
    leaveType: 'paid',
    reason: '',
    duration: 'full'
  });
  const [autoSubmitStatus, setAutoSubmitStatus] = useState('');
  const [lastAutoSubmit, setLastAutoSubmit] = useState(null);
  const [holidays, setHolidays] = useState([]);
  const [workingDaysInfo, setWorkingDaysInfo] = useState({ totalWorkingDays: 0, employeeWorkingDays: {} });

  // Set today's date on load
  useEffect(() => {
    const date = new Date().toISOString().split("T")[0]; // yyyy-mm-dd
    setToday(date);
    setSelectedDate(date); // Default to today
  }, []);

  // Fetch holidays
  const fetchHolidays = async () => {
    try {
      const headers = getAuthHeader();
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/holidays`, { headers });
      setHolidays(res.data || []);
    } catch (error) {
      console.error('Error fetching holidays:', error);
    }
  };

  // Calculate working days for a month
  const calculateWorkingDays = (year, month) => {
    const daysInMonth = 30; // Always count 30 days per month as requested

    // Count Sundays in the month
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    let sundays = 0;

    for (let date = new Date(firstDay); date <= lastDay; date.setDate(date.getDate() + 1)) {
      if (date.getDay() === 0) { // Sunday
        sundays++;
      }
    }

    // Count holidays in the month
    const monthHolidays = holidays.filter(holiday => {
      const holidayDate = new Date(holiday.date);
      return holidayDate.getMonth() === month && holidayDate.getFullYear() === year;
    }).length;

    const totalWorkingDays = daysInMonth - sundays - monthHolidays;
    return Math.max(0, totalWorkingDays); // Ensure non-negative
  };

  // Calculate employee working days from attendance records
  const calculateEmployeeWorkingDays = async (employeeId, year, month) => {
    try {
      const headers = getAuthHeader();
      const startDate = new Date(year, month, 1).toISOString().split('T')[0];

      // Only count up to current date or selected date, whichever is earlier
      const today = new Date().toISOString().split('T')[0];
      const selectedDateStr = selectedDate || today;
      const currentMonthEnd = new Date(year, month + 1, 0).toISOString().split('T')[0];

      // Use the earliest of: selected date, today, or end of month
      const endDate = [selectedDateStr, today, currentMonthEnd].sort()[0];

      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/attendance?employee=${employeeId}&from=${startDate}&to=${endDate}`,
        { headers }
      );

      const attendanceRecords = res.data || [];
      let workingDays = 0;

      attendanceRecords.forEach(record => {
        if (record.status === 'present') {
          workingDays += 1;
        } else if (record.status === 'half-day') {
          workingDays += 0.5;
        }
        // absent = 0 days
      });

      return workingDays;
    } catch (error) {
      console.error(`Error fetching attendance for employee ${employeeId}:`, error);
      return 0;
    }
  };

  // Update working days info when date or holidays change
  const updateWorkingDaysInfo = async () => {
    if (!selectedDate || employees.length === 0) return;

    const date = new Date(selectedDate);
    const year = date.getFullYear();
    const month = date.getMonth();

    const totalWorkingDays = calculateWorkingDays(year, month);

    const employeeWorkingDays = {};
    for (const employee of employees) {
      employeeWorkingDays[employee._id] = await calculateEmployeeWorkingDays(employee._id, year, month);
    }

    setWorkingDaysInfo({ totalWorkingDays, employeeWorkingDays });
  };

  // Format date for display
  const formatDateForDisplay = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-GB', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Check if selected date is today
  const isToday = selectedDate === today;

  // Check if selected date is in future
  const isFutureDate = selectedDate > today;

  // Handle date change
  const handleDateChange = async (newDate) => {
    // Auto-submit current date before changing if there are attendance records
    if (selectedDate && employees.length > 0 && Object.keys(attendance).length > 0) {
      await autoSubmitAttendance(selectedDate);
    }

    setSelectedDate(newDate);

    // Clear previous leave info
    setLeaveInfo({});

    // Fetch existing attendance and leave info for the new date
    if (newDate && employees.length > 0) {
      fetchExistingAttendance(newDate);
    }
  };

  // Fetch existing attendance for selected date
  const fetchExistingAttendance = async (date) => {
    try {
      const headers = getAuthHeader();
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/attendance/with-leaves?date=${date}`,
        { headers }
      );

      const existingAttendance = {};
      const existingLeaveInfo = {};

      // Initialize all employees as present first
      employees.forEach((emp) => {
        existingAttendance[emp._id] = "present";
      });

      // Then update with actual attendance/leave data
      res.data.forEach((record) => {
        if (record.employee && record.employee._id) {
          // Auto-select attendance based on leave type
          let attendanceStatus = record.status;
          if (record.hasApprovedLeave && record.leaveType) {
            if (record.leaveType === 'full') {
              attendanceStatus = 'absent';
            } else if (record.leaveType === 'half') {
              attendanceStatus = 'half-day';
            }
          }

          existingAttendance[record.employee._id] = attendanceStatus;
          if (record.hasApprovedLeave) {
            existingLeaveInfo[record.employee._id] = {
              hasLeave: true,
              leaveType: record.leaveType,
              leaveCategory: record.leaveCategory,
              reason: record.leaveReason
            };
          }
        }
      });

      setAttendance(existingAttendance);
      setLeaveInfo(existingLeaveInfo);
    } catch (error) {
      console.error("Error fetching existing attendance:", error);
      // If error, set all employees as present
      const defaultAttendance = {};
      employees.forEach((emp) => {
        defaultAttendance[emp._id] = "present";
      });
      setAttendance(defaultAttendance);
      setLeaveInfo({});
    }
  };

  // Fetch employees and holidays
  useEffect(() => {
    const fetchEmployees = async () => {
      setFetching(true); // ✅ start loader
      const headers = getAuthHeader();
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/employees`, {
          headers,
        });
        const data = res.data || [];
        setEmployees(data);

        // Default all present
        const initialAttendance = {};
        data.forEach((emp) => {
          initialAttendance[emp._id] = "present";
        });
        setAttendance(initialAttendance);

        // Fetch holidays
        await fetchHolidays();
      } catch (err) {
        console.error("Error fetching employees:", err);
      } finally {
        setFetching(false); // ✅ stop loader
      }
    };

    fetchEmployees();
  }, []);

  // Fetch existing attendance when employees are loaded and date is selected
  useEffect(() => {
    if (selectedDate && employees.length > 0) {
      fetchExistingAttendance(selectedDate);
    }
  }, [selectedDate, employees]);

  // Update working days info when date, employees, or holidays change
  useEffect(() => {
    if (selectedDate && employees.length > 0 && holidays.length >= 0) {
      updateWorkingDaysInfo();
    }
  }, [selectedDate, employees, holidays]);

  // Removed auto-submit per day logic as requested

  // Removed auto-submit on attendance changes - only triggers on date switch

  // Auto-submit when leave info is loaded (ensures leaves from Leave Management are submitted)
  useEffect(() => {
    if (selectedDate && employees.length > 0 && Object.keys(leaveInfo).length > 0) {
      // Auto-submit when leave records are detected
      const timeoutId = setTimeout(() => {
        autoSubmitAttendance(selectedDate);
      }, 1000);

      return () => clearTimeout(timeoutId);
    }
  }, [leaveInfo, selectedDate, employees]);

  // Toggle attendance
  const handleAttendanceChange = (id, status) => {
    setAttendance((prev) => ({
      ...prev,
      [id]: status,
    }));

    // If marking as absent and no existing leave, show leave selection modal
    if (status === 'absent' && !leaveInfo[id]?.hasLeave) {
      const employee = employees.find(emp => emp._id === id);
      setSelectedEmployeeForLeave(employee);
      setShowLeaveModal(true);
    }
  };

  // Handle leave form submission
  const handleLeaveSubmit = async () => {
    try {
      const headers = getAuthHeader();

      const leavePayload = {
        employee: selectedEmployeeForLeave._id,
        fromDate: selectedDate,
        toDate: selectedDate,
        type: leaveFormData.leaveType,
        reason: leaveFormData.reason,
        days: leaveFormData.duration === 'half' ? 0.5 : 1,
        dayWiseBreakdown: [{
          date: selectedDate,
          leaveType: leaveFormData.duration
        }],
        approved: true // Auto-approve attendance-initiated leaves
      };

      await axios.post(
        `${import.meta.env.VITE_API_URL}/leaves`,
        leavePayload,
        { headers }
      );

      // Update leave info locally
      setLeaveInfo(prev => ({
        ...prev,
        [selectedEmployeeForLeave._id]: {
          hasLeave: true,
          leaveType: leaveFormData.duration,
          leaveCategory: leaveFormData.leaveType,
          reason: leaveFormData.reason
        }
      }));

      // Update attendance status based on leave duration
      setAttendance(prev => ({
        ...prev,
        [selectedEmployeeForLeave._id]: leaveFormData.duration === 'half' ? 'half-day' : 'absent'
      }));

      setShowLeaveModal(false);
      setSelectedEmployeeForLeave(null);
      setLeaveFormData({ leaveType: 'paid', reason: '', duration: 'full' });

      alert('Leave record created and attendance updated successfully!');
    } catch (error) {
      console.error('Error creating leave record:', error);
      alert('Failed to create leave record.');
    }
  };

  // Auto-submit attendance function
  const autoSubmitAttendance = async (dateToSubmit = selectedDate) => {
    try {
      setSubmitting(true);
      setAutoSubmitStatus('Submitting...');
      const headers = getAuthHeader();

      const payload = employees.map((emp) => ({
        employee: emp._id,
        date: dateToSubmit,
        status: attendance[emp._id] || "present",
      }));

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/attendance`,
        payload,
        { headers }
      );

      setAutoSubmitStatus('✅ Auto-submitted successfully');
      setLastAutoSubmit(new Date().toLocaleString());
      console.log("Auto-submit Response:", res.data);

      // Clear status after 3 seconds
      setTimeout(() => setAutoSubmitStatus(''), 3000);
    } catch (err) {
      console.error("Error auto-submitting attendance:", err);
      setAutoSubmitStatus('❌ Auto-submit failed');
      setTimeout(() => setAutoSubmitStatus(''), 5000);
    } finally {
      setSubmitting(false);
    }
  };

  // Manual submit function (kept for emergency use)
  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      const headers = getAuthHeader();

      const payload = employees.map((emp) => ({
        employee: emp._id,
        date: selectedDate,
        status: attendance[emp._id] || "present",
      }));

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/attendance`,
        payload,
        { headers }
      );

      alert("Attendance submitted successfully!");
      console.log("Response:", res.data);
    } catch (err) {
      console.error("Error submitting attendance:", err);
      alert("Failed to submit attendance.");
    } finally {
      setSubmitting(false);
    }
  };


  return (
    <div className="p-4">
      {fetching ? (
        <LoaderComponent text="Loading employees..." variant="inline" />
      ) : (
        <>
          <h1 className="text-xl font-bold mb-4">Attendance Management</h1>

          {/* Date Selection */}
          <div className="mb-6 p-4 bg-white rounded-lg shadow">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Date:
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  max={today}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">Selected Date:</p>
                <p className="font-semibold text-lg">
                  {selectedDate ? formatDateForDisplay(selectedDate) : 'No date selected'}
                </p>
                {isToday && (
                  <span className="inline-block mt-1 px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                    Today
                  </span>
                )}
                {isFutureDate && (
                  <span className="inline-block mt-1 px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">
                    Future Date - Not Allowed
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Warning for future dates */}
          {isFutureDate && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-700 font-medium">
                ⚠️ You cannot mark attendance for future dates. Please select today's date or a previous date.
              </p>
            </div>
          )}

          {/* Attendance Table */}
          {!isFutureDate && (
            <div className="overflow-x-auto mb-4">
              {employees.length === 0 ? (
                <p>No employees found.</p>
              ) : (
                <table className="min-w-full border border-gray-300">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="px-4 py-2 border">Code</th>
                      <th className="px-4 py-2 border">Name</th>
                      <th className="px-4 py-2 border">Working Days</th>
                      <th className="px-4 py-2 border">Employee Working Days</th>
                      <th className="px-4 py-2 border">Attendance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((emp) => (
                      <tr key={emp._id}>
                        <td className="px-4 py-2 border">{emp.code}</td>
                        <td className="px-4 py-2 border">
                          {emp.firstName} {emp.lastName}
                        </td>
                        <td className="px-4 py-2 border text-center">
                          <div className="bg-blue-50 p-2 rounded">
                            <span className="text-blue-800 font-medium text-lg">
                              {workingDaysInfo.totalWorkingDays} days
                            </span>

                          </div>
                        </td>
                        <td className="px-4 py-2 border text-center">
                          <div className="bg-green-50 p-2 rounded">
                            <span className="text-green-800 font-medium text-lg">
                              {workingDaysInfo.employeeWorkingDays[emp._id] || 0}/{workingDaysInfo.totalWorkingDays}
                            </span>

                          </div>
                        </td>
                        <td className="px-4 py-2 border text-center">
                          <div className="flex flex-wrap gap-2 justify-center">
                            <label className="flex items-center">
                              <input
                                type="radio"
                                name={`attendance-${emp._id}`}
                                checked={attendance[emp._id] === "present"}
                                onChange={() =>
                                  handleAttendanceChange(emp._id, "present")
                                }
                                className="mr-1"
                                disabled={leaveInfo[emp._id]?.hasLeave}
                              />
                              Present
                            </label>
                            <label className="flex items-center">
                              <input
                                type="radio"
                                name={`attendance-${emp._id}`}
                                checked={attendance[emp._id] === "half-day"}
                                onChange={() =>
                                  handleAttendanceChange(emp._id, "half-day")
                                }
                                className="mr-1"
                                disabled={leaveInfo[emp._id]?.hasLeave && leaveInfo[emp._id]?.leaveType === 'full'}
                              />
                              Half Day
                            </label>
                            <label className="flex items-center">
                              <input
                                type="radio"
                                name={`attendance-${emp._id}`}
                                checked={attendance[emp._id] === "absent"}
                                onChange={() =>
                                  handleAttendanceChange(emp._id, "absent")
                                }
                                className="mr-1"
                                disabled={leaveInfo[emp._id]?.hasLeave && leaveInfo[emp._id]?.leaveType === 'half'}
                              />
                              Absent
                            </label>
                          </div>
                          {leaveInfo[emp._id]?.hasLeave && (
                            <div className="mt-2 text-xs text-blue-600">
                              🔒 Auto-set by approved leave ({leaveInfo[emp._id]?.leaveType} day)
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Auto-Submit Status */}
          {!isFutureDate && (
            <div className="flex justify-between items-center">
              <div>
                {!isToday && (
                  <p className="text-sm text-amber-600">
                    📝 Viewing attendance for: {formatDateForDisplay(selectedDate)}
                  </p>
                )}
              </div>
              <div className="text-right">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-green-600 font-medium">🤖 Auto-Submit Active</span>
                    {submitting && <span className="animate-spin">⏳</span>}
                  </div>
                  <p className="text-sm text-green-700">
                    Attendance auto-submits when date changes
                  </p>
                  {autoSubmitStatus && (
                    <p className="text-sm mt-2 font-medium">
                      {autoSubmitStatus}
                    </p>
                  )}
                  {lastAutoSubmit && (
                    <p className="text-xs text-green-600 mt-1">
                      Last auto-submit: {lastAutoSubmit}
                    </p>
                  )}
                  <p className="text-xs text-green-600 mt-2">
                    💡 Add leaves in Leave Management - they'll auto-reflect here
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Leave Selection Modal */}
          {showLeaveModal && selectedEmployeeForLeave && (
            <div className="fixed inset-0 backdrop-blur-md flex items-center justify-center z-50 p-4">
              <div className="bg-white border shadow-2xl p-6 rounded-xl w-full max-w-md">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-gray-800">
                    Add Leave for {selectedEmployeeForLeave.firstName} {selectedEmployeeForLeave.lastName}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLeaveModal(false);
                      setSelectedEmployeeForLeave(null);
                      // Reset attendance to present if modal is cancelled
                      setAttendance(prev => ({
                        ...prev,
                        [selectedEmployeeForLeave._id]: 'present'
                      }));
                    }}
                    className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
                  >
                    ×
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Leave Type
                    </label>
                    <select
                      value={leaveFormData.leaveType}
                      onChange={(e) => setLeaveFormData(prev => ({ ...prev, leaveType: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="paid">💰 Paid Leave</option>
                      <option value="unpaid">🚫 Unpaid Leave</option>
                      <option value="sick">🏥 Sick Leave</option>
                      <option value="other">📝 Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Duration
                    </label>
                    <select
                      value={leaveFormData.duration}
                      onChange={(e) => setLeaveFormData(prev => ({ ...prev, duration: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="full">Full Day</option>
                      <option value="half">Half Day</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reason {leaveFormData.leaveType === 'other' && <span className="text-red-500">*</span>}
                    </label>
                    <textarea
                      value={leaveFormData.reason}
                      onChange={(e) => setLeaveFormData(prev => ({ ...prev, reason: e.target.value }))}
                      rows="3"
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                      placeholder="Enter reason for leave..."
                    />
                  </div>

                  <div className="bg-blue-50 p-3 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <strong>Date:</strong> {formatDateForDisplay(selectedDate)}<br />
                      <strong>Employee:</strong> {selectedEmployeeForLeave.code} - {selectedEmployeeForLeave.firstName} {selectedEmployeeForLeave.lastName}<br />
                      <strong>Impact:</strong> {leaveFormData.duration === 'half' ? 'Half Day Leave' : 'Full Day Leave'}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowLeaveModal(false);
                      setSelectedEmployeeForLeave(null);
                      // Reset attendance to present if cancelled
                      setAttendance(prev => ({
                        ...prev,
                        [selectedEmployeeForLeave._id]: 'present'
                      }));
                    }}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleLeaveSubmit}
                    disabled={leaveFormData.leaveType === 'other' && !leaveFormData.reason.trim()}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors"
                  >
                    Create Leave & Update Attendance
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Attendance;
