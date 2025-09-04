import React, { useState, useEffect } from "react";
import axios from "axios";
import { getAuthHeader } from "../utils/auth";
import LoaderComponent from "./LoaderComponent";// adjust path as per your project

const Employees = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    code: "",
    firstName: "",
    lastName: "",
    email: "",
    currentCTC: "",
    selectDate: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [fetching, setFetching] = useState(false);
  const [editingId, setEditingId] = useState(null);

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

  // Fetch employees
  const fetchEmployees = async () => {
    try {
      setFetching(true);
      const headers = getAuthHeader();
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/employees`,
        { headers }
      );
      setEmployees(res.data || []);
    } catch (err) {
      console.error("Error fetching employees:", err);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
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
    if (!formData.code) newErrors.code = "Code is required";
    if (!formData.firstName) newErrors.firstName = "First Name is required";
    if (!formData.lastName) newErrors.lastName = "Last Name is required";
    if (!formData.email) newErrors.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(formData.email))
      newErrors.email = "Invalid email format";
    if (!formData.selectDate) newErrors.selectDate = "Date is required";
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
        code: formData.code,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        ctc: Number(formData.currentCTC),
        employment: { doj: formData.selectDate },
      };
      const headers = getAuthHeader();

      if (editingId) {
        // Edit employee
        await axios.put(
          `${import.meta.env.VITE_API_URL}/employees/${editingId}`,
          payload,
          { headers }
        );
      } else {
        // Add employee
        await axios.post(
          `${import.meta.env.VITE_API_URL}/employees`,
          payload,
          { headers }
        );
      }

      fetchEmployees();
      setIsModalOpen(false);
      setEditingId(null);
      setFormData({
        code: "",
        firstName: "",
        lastName: "",
        email: "",
        currentCTC: "",
        selectDate: "",
      });
    } catch (err) {
      console.error("Error saving employee:", err);
      alert("Failed to save employee. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (emp) => {
    setEditingId(emp._id);
    setFormData({
      code: emp.code,
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.email,
      currentCTC: emp.ctc,
      selectDate: emp.employment?.doj
        ? new Date(emp.employment.doj).toISOString().split("T")[0]
        : "",
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this employee?")) return;
    try {
      const headers = getAuthHeader();
      await axios.delete(
        `${import.meta.env.VITE_API_URL}/employees/${id}`,
        { headers }
      );
      fetchEmployees();
    } catch (err) {
      console.error("Error deleting employee:", err);
      alert("Failed to delete employee. Check console for details.");
    }
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Employees Page</h1>
        <button
          onClick={() => {
            setEditingId(null);
            setFormData({
              code: "",
              firstName: "",
              lastName: "",
              email: "",
              currentCTC: "",
              selectDate: "",
            });
            setIsModalOpen(true);
          }}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          Add Employee
        </button>
      </div>

      {/* Employees Table */}
      <div className="overflow-x-auto">
        {fetching ? (
          <LoaderComponent text="Loading employees..." variant="inline" />
        ) : employees.length === 0 ? (
          <p>No employees found.</p>
        ) : (
          <table className="min-w-full border border-gray-300">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-4 py-2 border">Code</th>
                <th className="px-4 py-2 border">First Name</th>
                <th className="px-4 py-2 border">Last Name</th>
                <th className="px-4 py-2 border">Email</th>
                <th className="px-4 py-2 border">CTC</th>
                <th className="px-4 py-2 border">Date of Joining</th>
                <th className="px-4 py-2 border">Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp._id}>
                  <td className="px-4 py-2 border">{emp.code}</td>
                  <td className="px-4 py-2 border">{emp.firstName}</td>
                  <td className="px-4 py-2 border">{emp.lastName}</td>
                  <td className="px-4 py-2 border">{emp.email}</td>
                  <td className="px-4 py-2 border">{emp.ctc}</td>
                  <td className="px-4 py-2 border">
                    {formatDate(emp.employment?.doj)}
                  </td>
                  <td className="px-4 py-2 border space-x-2">
                    <button
                      onClick={() => handleEdit(emp)}
                      className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(emp._id)}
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
              {editingId ? "Edit Employee" : "Add New Employee"}
            </h2>
            <form onSubmit={handleSubmit}>
              {/* Code */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Code</label>
                <input
                  type="text"
                  name="code"
                  value={formData.code}
                  onChange={handleInputChange}
                  className="w-full p-2 border rounded"
                />
                {errors.code && <p className="text-red-500 text-sm">{errors.code}</p>}
              </div>

              {/* First Name */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">First Name</label>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  className="w-full p-2 border rounded"
                />
                {errors.firstName && <p className="text-red-500 text-sm">{errors.firstName}</p>}
              </div>

              {/* Last Name */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Last Name</label>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  className="w-full p-2 border rounded"
                />
                {errors.lastName && <p className="text-red-500 text-sm">{errors.lastName}</p>}
              </div>

              {/* Email */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full p-2 border rounded"
                />
                {errors.email && <p className="text-red-500 text-sm">{errors.email}</p>}
              </div>

              {/* Current CTC */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Current CTC</label>
                <input
                  type="number"
                  name="currentCTC"
                  value={formData.currentCTC}
                  onChange={handleInputChange}
                  className="w-full p-2 border rounded"
                />
              </div>

              {/* Date of Joining */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Select Date</label>
                <input
                  type="date"
                  name="selectDate"
                  value={formData.selectDate}
                  onChange={handleInputChange}
                  className="w-full p-2 border rounded"
                />
                {errors.selectDate && (
                  <p className="text-red-500 text-sm">{errors.selectDate}</p>
                )}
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

export default Employees;
