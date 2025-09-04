import React, { useState, useEffect } from "react";
import axios from "axios";
import { getAuthHeader } from "../utils/auth";
import LoaderComponent from "./LoaderComponent";

const PayrollCalculation = () => {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [payrollData, setPayrollData] = useState({
    basicSalary: 0,
    hra: 0,
    da: 0,
    conveyance: 0,
    medicalAllowance: 0,
    specialAllowance: 0,
    pf: 0,
    esi: 0,
    professionalTax: 0,
    incomeTax: 0,
    workingDays: 30,
    presentDays: 30,
    overtimeHours: 0,
    overtimeRate: 0
  });
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const headers = getAuthHeader();
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/employees`, { headers });
      setEmployees(res.data || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEmployeeSelect = (employee) => {
    setSelectedEmployee(employee);
    setPayrollData({
      basicSalary: employee.basicSalary || 0,
      hra: employee.hra || (employee.basicSalary * 0.4) || 0, // 40% of basic
      da: employee.da || (employee.basicSalary * 0.12) || 0, // 12% of basic
      conveyance: employee.conveyance || 1600,
      medicalAllowance: employee.medicalAllowance || 1250,
      specialAllowance: employee.specialAllowance || 0,
      pf: employee.pf || (employee.basicSalary * 0.12) || 0, // 12% of basic
      esi: employee.esi || 0,
      professionalTax: employee.professionalTax || 200,
      incomeTax: employee.incomeTax || 0,
      workingDays: 30,
      presentDays: 30,
      overtimeHours: 0,
      overtimeRate: employee.overtimeRate || 0
    });
  };

  const calculatePayroll = () => {
    const {
      basicSalary, hra, da, conveyance, medicalAllowance, specialAllowance,
      pf, esi, professionalTax, incomeTax, workingDays, presentDays, overtimeHours, overtimeRate
    } = payrollData;

    // Calculate gross earnings
    const grossEarnings = basicSalary + hra + da + conveyance + medicalAllowance + specialAllowance;
    
    // Calculate per day salary
    const perDaySalary = grossEarnings / workingDays;
    
    // Calculate earned salary based on present days
    const earnedSalary = perDaySalary * presentDays;
    
    // Calculate overtime
    const overtimePay = overtimeHours * overtimeRate;
    
    // Calculate total earnings
    const totalEarnings = earnedSalary + overtimePay;
    
    // Calculate ESI (1.75% of gross if salary <= 21000)
    const esiDeduction = grossEarnings <= 21000 ? (grossEarnings * 0.0175) : 0;
    
    // Calculate total deductions
    const totalDeductions = pf + esiDeduction + professionalTax + incomeTax;
    
    // Calculate net salary
    const netSalary = totalEarnings - totalDeductions;

    return {
      grossEarnings,
      earnedSalary,
      overtimePay,
      totalEarnings,
      esiDeduction,
      totalDeductions,
      netSalary,
      perDaySalary
    };
  };

  const calculations = selectedEmployee ? calculatePayroll() : null;

  const handleInputChange = (field, value) => {
    setPayrollData(prev => ({
      ...prev,
      [field]: parseFloat(value) || 0
    }));
  };

  const processPayroll = async () => {
    if (!selectedEmployee) return;
    
    try {
      setProcessing(true);
      const headers = getAuthHeader();
      const payrollResult = calculatePayroll();
      
      const payrollRecord = {
        employeeId: selectedEmployee._id,
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
        ...payrollData,
        ...payrollResult,
        processedDate: new Date().toISOString()
      };

      await axios.post(`${import.meta.env.VITE_API_URL}/payroll`, payrollRecord, { headers });
      alert('Payroll processed successfully!');
      
    } catch (error) {
      console.error('Error processing payroll:', error);
      alert('Failed to process payroll');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <LoaderComponent text="Loading employees..." variant="inline" />;
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Payroll Calculation</h1>
        <p className="text-gray-600 mt-2">Calculate and process employee salaries</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Employee Selection */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Employee</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {employees.map(employee => (
              <button
                key={employee._id}
                onClick={() => handleEmployeeSelect(employee)}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  selectedEmployee?._id === employee._id
                    ? 'bg-blue-50 border-blue-500'
                    : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                }`}
              >
                <p className="font-medium">{employee.firstName} {employee.lastName}</p>
                <p className="text-sm text-gray-500">{employee.code} - {employee.designation}</p>
                <p className="text-sm text-blue-600">₹{employee.basicSalary?.toLocaleString() || 'Not set'}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Payroll Input Form */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Salary Components</h3>
          
          {selectedEmployee ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Basic Salary</label>
                  <input
                    type="number"
                    value={payrollData.basicSalary}
                    onChange={(e) => handleInputChange('basicSalary', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">HRA</label>
                  <input
                    type="number"
                    value={payrollData.hra}
                    onChange={(e) => handleInputChange('hra', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">DA</label>
                  <input
                    type="number"
                    value={payrollData.da}
                    onChange={(e) => handleInputChange('da', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Conveyance</label>
                  <input
                    type="number"
                    value={payrollData.conveyance}
                    onChange={(e) => handleInputChange('conveyance', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Medical Allowance</label>
                  <input
                    type="number"
                    value={payrollData.medicalAllowance}
                    onChange={(e) => handleInputChange('medicalAllowance', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Special Allowance</label>
                  <input
                    type="number"
                    value={payrollData.specialAllowance}
                    onChange={(e) => handleInputChange('specialAllowance', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <hr className="my-4" />
              
              <h4 className="font-medium text-gray-900">Deductions</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">PF</label>
                  <input
                    type="number"
                    value={payrollData.pf}
                    onChange={(e) => handleInputChange('pf', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Professional Tax</label>
                  <input
                    type="number"
                    value={payrollData.professionalTax}
                    onChange={(e) => handleInputChange('professionalTax', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Income Tax</label>
                  <input
                    type="number"
                    value={payrollData.incomeTax}
                    onChange={(e) => handleInputChange('incomeTax', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <hr className="my-4" />
              
              <h4 className="font-medium text-gray-900">Attendance & Overtime</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Working Days</label>
                  <input
                    type="number"
                    value={payrollData.workingDays}
                    onChange={(e) => handleInputChange('workingDays', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Present Days</label>
                  <input
                    type="number"
                    value={payrollData.presentDays}
                    onChange={(e) => handleInputChange('presentDays', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Overtime Hours</label>
                  <input
                    type="number"
                    value={payrollData.overtimeHours}
                    onChange={(e) => handleInputChange('overtimeHours', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Overtime Rate</label>
                  <input
                    type="number"
                    value={payrollData.overtimeRate}
                    onChange={(e) => handleInputChange('overtimeRate', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>Select an employee to configure payroll</p>
            </div>
          )}
        </div>

        {/* Payroll Summary */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Payroll Summary</h3>
          
          {selectedEmployee && calculations ? (
            <div className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">Employee Details</h4>
                <p className="text-sm text-blue-800">{selectedEmployee.firstName} {selectedEmployee.lastName}</p>
                <p className="text-sm text-blue-600">{selectedEmployee.code} - {selectedEmployee.designation}</p>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium text-gray-900">Earnings</h4>
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span>Gross Salary:</span>
                    <span>₹{calculations.grossEarnings.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Earned Salary:</span>
                    <span>₹{calculations.earnedSalary.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Overtime Pay:</span>
                    <span>₹{calculations.overtimePay.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-medium border-t pt-1">
                    <span>Total Earnings:</span>
                    <span>₹{calculations.totalEarnings.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium text-gray-900">Deductions</h4>
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span>PF:</span>
                    <span>₹{payrollData.pf.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>ESI:</span>
                    <span>₹{calculations.esiDeduction.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Professional Tax:</span>
                    <span>₹{payrollData.professionalTax.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Income Tax:</span>
                    <span>₹{payrollData.incomeTax.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-medium border-t pt-1">
                    <span>Total Deductions:</span>
                    <span>₹{calculations.totalDeductions.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="bg-green-50 p-4 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-green-900">Net Salary:</span>
                  <span className="text-xl font-bold text-green-900">₹{calculations.netSalary.toLocaleString()}</span>
                </div>
              </div>

              <button
                onClick={processPayroll}
                disabled={processing}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium transition-colors"
              >
                {processing ? (
                  <LoaderComponent text="Processing..." variant="button" size="small" />
                ) : (
                  'Process Payroll'
                )}
              </button>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>Select an employee to view payroll summary</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PayrollCalculation;
