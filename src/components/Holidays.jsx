import React, { useState, useEffect } from "react";
import axios from "axios";
import { getAuthHeader } from "../utils/auth";
import LoaderComponent from "./LoaderComponent";

const Holidays = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    startDate: "",
    endDate: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [holidays, setHolidays] = useState([]);
  const [fetching, setFetching] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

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

  // Calculate total days between two dates
  const calculateTotalDays = (startDate, endDate) => {
    if (!startDate || !endDate) return 1;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 to include both start and end dates
    return diffDays;
  };

  // Group holidays by name and date range
  const groupHolidays = (holidayList) => {
    const grouped = {};
    
    holidayList.forEach(holiday => {
      const key = holiday.name;
      if (!grouped[key]) {
        grouped[key] = {
          _id: holiday._id,
          name: holiday.name,
          startDate: holiday.date,
          endDate: holiday.date,
          dates: [holiday.date]
        };
      } else {
        grouped[key].dates.push(holiday.date);
        // Update start and end dates
        if (new Date(holiday.date) < new Date(grouped[key].startDate)) {
          grouped[key].startDate = holiday.date;
        }
        if (new Date(holiday.date) > new Date(grouped[key].endDate)) {
          grouped[key].endDate = holiday.date;
        }
      }
    });

    return Object.values(grouped).map(group => ({
      ...group,
      totalDays: group.dates.length
    }));
  };

  // Fetch holidays
  const fetchHolidays = async () => {
    try {
      setFetching(true);
      const headers = getAuthHeader();
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/holidays`,
        { headers }
      );
      setHolidays(res.data || []);
    } catch (err) {
      console.error("Error fetching holidays:", err);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  // Prevent background scroll when modal open
  useEffect(() => {
    if (isModalOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "auto";
    return () => { document.body.style.overflow = "auto"; };
  }, [isModalOpen]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: "" });
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name) newErrors.name = "Holiday Name is required";
    if (!formData.startDate) newErrors.startDate = "Start Date is required";
    if (!formData.endDate) newErrors.endDate = "End Date is required";
    
    // Validate that end date is not before start date
    if (formData.startDate && formData.endDate) {
      if (new Date(formData.endDate) < new Date(formData.startDate)) {
        newErrors.endDate = "End Date cannot be before Start Date";
      }
    }
    
    return newErrors;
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
      const payload = {
        name: formData.name,
        startDate: formData.startDate,
        endDate: formData.endDate,
      };
      const headers = getAuthHeader();

      if (editingId) {
        // Edit holiday: Delete existing holidays with the same name and create new ones
        const holidaysToDelete = holidays.filter(h => h.name === editingId);
        
        // First delete existing holidays
        await Promise.all(
          holidaysToDelete.map(holiday =>
            axios.delete(
              `${import.meta.env.VITE_API_URL}/holidays/${holiday._id}`,
              { headers }
            )
          )
        );
        
        // Then create new holidays with updated data
        await axios.post(
          `${import.meta.env.VITE_API_URL}/holidays`,
          payload,
          { headers }
        );
      } else {
        // Add holiday
        await axios.post(
          `${import.meta.env.VITE_API_URL}/holidays`,
          payload,
          { headers }
        );
      }

      fetchHolidays();
      setIsModalOpen(false);
      setEditingId(null);
      setFormData({
        name: "",
        startDate: "",
        endDate: "",
      });
    } catch (err) {
      console.error("Error saving holiday:", err);
      alert("Failed to save holiday. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (holidayGroup) => {
    // For editing, we'll delete the existing holidays and create new ones
    // This is because the backend creates individual holiday records for each date
    setEditingId(holidayGroup.name); // Use name as identifier for grouped holidays
    setFormData({
      name: holidayGroup.name,
      startDate: new Date(holidayGroup.startDate).toISOString().split("T")[0],
      endDate: new Date(holidayGroup.endDate).toISOString().split("T")[0],
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (holidayGroup) => {
    if (!window.confirm(`Are you sure you want to delete the holiday "${holidayGroup.name}"?`)) return;
    
    try {
      const headers = getAuthHeader();
      
      // Delete all holidays with the same name
      const holidaysToDelete = holidays.filter(h => 
        h.name === holidayGroup.name
      );
      
      await Promise.all(
        holidaysToDelete.map(holiday =>
          axios.delete(
            `${import.meta.env.VITE_API_URL}/holidays/${holiday._id}`,
            { headers }
          )
        )
      );
      
      fetchHolidays();
    } catch (err) {
      console.error("Error deleting holiday:", err);
      alert("Failed to delete holiday. Check console for details.");
    }
  };

  // Get selected month holidays grouped by name
  const getSelectedMonthHolidays = () => {
    const selectedMonthHolidaysList = holidays.filter(holiday => {
      const holidayDate = new Date(holiday.date);
      return holidayDate.getMonth() === selectedMonth && holidayDate.getFullYear() === selectedYear;
    });
    
    return groupHolidays(selectedMonthHolidaysList);
  };

  // Get holiday dates for calendar marking
  const getHolidayDatesForMonth = () => {
    return holidays.filter(holiday => {
      const holidayDate = new Date(holiday.date);
      return holidayDate.getMonth() === selectedMonth && holidayDate.getFullYear() === selectedYear;
    }).map(holiday => new Date(holiday.date).getDate());
  };

  // Generate calendar days
  const generateCalendarDays = () => {
    const firstDay = new Date(selectedYear, selectedMonth, 1);
    const lastDay = new Date(selectedYear, selectedMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }
    
    return days;
  };

  const selectedMonthHolidays = getSelectedMonthHolidays();
  const holidayDates = getHolidayDatesForMonth();
  const calendarDays = generateCalendarDays();

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Holidays Page</h1>
        <button
          onClick={() => {
            setEditingId(null);
            setFormData({
              name: "",
              startDate: "",
              endDate: "",
            });
            setIsModalOpen(true);
          }}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          Add Holiday
        </button>
      </div>

      {/* Month/Year Selector and Calendar */}
      <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-blue-800">
            {monthNames[selectedMonth]} {selectedYear} Holidays
          </h2>
          <div className="flex gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="px-3 py-1 border border-blue-300 rounded"
            >
              {monthNames.map((month, index) => (
                <option key={index} value={index}>{month}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="px-3 py-1 border border-blue-300 rounded"
            >
              {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 2 + i).map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="bg-white rounded-lg p-4 shadow-sm">
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center font-semibold text-gray-600 py-2">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, index) => {
              const isSunday = day && (index % 7 === 0);
              const isHoliday = day && holidayDates.includes(day);
              
              return (
                <div
                  key={index}
                  className={`
                    h-10 flex items-center justify-center text-sm rounded
                    ${day ? 'hover:bg-gray-100' : ''}
                    ${isHoliday 
                      ? 'bg-red-300 text-red-900 font-bold' 
                      : isSunday 
                        ? 'text-red-600 font-semibold'
                        : day 
                          ? 'text-gray-900' 
                          : ''
                    }
                  `}
                >
                  {day}
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Month Holiday Summary */}
        {selectedMonthHolidays.length > 0 && (
          <div className="mt-4 space-y-2">
            {selectedMonthHolidays.map((holiday, index) => (
              <div key={`selected-${holiday.name}-${index}`} className="bg-white border border-blue-300 rounded-lg p-3 shadow-sm">
                <p className="text-lg font-semibold text-gray-800">
                  {holiday.name} is from {formatDate(holiday.startDate)}
                  {holiday.startDate !== holiday.endDate ? ` - ${formatDate(holiday.endDate)}` : ''}
                </p>
                <p className="text-sm text-blue-600 mt-1">
                  {holiday.totalDays} day{holiday.totalDays > 1 ? 's' : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Selected Month Holidays Table */}
      <div className="overflow-x-auto">
        <h3 className="text-lg font-semibold mb-3">
          {monthNames[selectedMonth]} {selectedYear} Holidays - Edit & Delete
        </h3>
        {fetching ? (
          <LoaderComponent text="Loading holidays..." variant="inline" />
        ) : selectedMonthHolidays.length === 0 ? (
          <p>No holidays found for {monthNames[selectedMonth]} {selectedYear}.</p>
        ) : (
          <table className="min-w-full border border-gray-300">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-4 py-2 border">Holiday Name</th>
                <th className="px-4 py-2 border">From Date</th>
                <th className="px-4 py-2 border">End Date</th>
                <th className="px-4 py-2 border">Total Count of Days</th>
                <th className="px-4 py-2 border">Actions</th>
              </tr>
            </thead>
            <tbody>
              {selectedMonthHolidays.map((holiday, index) => (
                <tr key={`${holiday.name}-${index}`}>
                  <td className="px-4 py-2 border">{holiday.name}</td>
                  <td className="px-4 py-2 border">{formatDate(holiday.startDate)}</td>
                  <td className="px-4 py-2 border">{formatDate(holiday.endDate)}</td>
                  <td className="px-4 py-2 border text-center">{holiday.totalDays}</td>
                  <td className="px-4 py-2 border space-x-2">
                    <button
                      onClick={() => handleEdit(holiday)}
                      className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(holiday)}
                      className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 backdrop-blur-md flex items-center justify-center z-50">
          <div className="bg-white border p-6 rounded-lg w-full max-w-md max-h-[80vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">
              {editingId ? "Edit Holiday" : "Add New Holiday"}
            </h2>
            <form onSubmit={handleSubmit}>
              {/* Holiday Name */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Holiday Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full p-2 border rounded"
                  placeholder="Enter holiday name"
                />
                {errors.name && <p className="text-red-500 text-sm">{errors.name}</p>}
              </div>

              {/* Start Date */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Start Date</label>
                <input
                  type="date"
                  name="startDate"
                  value={formData.startDate}
                  onChange={handleInputChange}
                  className="w-full p-2 border rounded"
                />
                {errors.startDate && <p className="text-red-500 text-sm">{errors.startDate}</p>}
              </div>

              {/* End Date */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">End Date</label>
                <input
                  type="date"
                  name="endDate"
                  value={formData.endDate}
                  onChange={handleInputChange}
                  className="w-full p-2 border rounded"
                />
                {errors.endDate && <p className="text-red-500 text-sm">{errors.endDate}</p>}
              </div>


              {/* Actions */}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
                >
                  {loading ? <LoaderComponent text="Saving..." variant="button" size="small" /> : "Submit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Holidays;
