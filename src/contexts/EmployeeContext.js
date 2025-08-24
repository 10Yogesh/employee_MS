import React, { createContext, useState, useEffect, useCallback } from "react";
import * as api from "../services/api";

export const EmployeeContext = createContext();

const EmployeeProvider = ({ children }) => {
  const [employees, setEmployees] = useState([]);
  const [currentEmployee, setCurrentEmployee] = useState(null);
  const [isAddingEmployee, setAddingEmployee] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  useEffect(() => {
    fetchEmployees();
  }, []);

  
  const clearMessages = () => {
    setTimeout(() => {
      setError(null);
      setSuccessMessage(null);
    }, 5000); 
  };

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getEmployees();
      setEmployees(data);
    } catch (error) {
      console.error("Failed to fetch employees", error);
      setError(error.response?.data?.error || "Failed to fetch employees. Please try again.");
      clearMessages();
    } finally {
      setLoading(false);
    }
  }, []);

  const addEmployee = useCallback(
    async (employeeData) => {
      try {
        setLoading(true);
        setError(null);
        await api.addEmployee(employeeData);
        await fetchEmployees();
        setSuccessMessage("Employee added successfully!");
        clearMessages();
      } catch (error) {
        console.error("Failed to add employee", error);
        setError(error.response?.data?.error || "Failed to add employee. Please try again.");
        clearMessages();
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [fetchEmployees]
  );

  const updateEmployee = useCallback(
    async (employee) => {
      try {
        setLoading(true);
        setError(null);
        await api.updateEmployee(employee.username, employee);
        await fetchEmployees();
        setSuccessMessage("Employee updated successfully!");
        clearMessages();
      } catch (error) {
        console.error("Failed to update employee", error);
        setError(error.response?.data?.error || "Failed to update employee. Please try again.");
        clearMessages();
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [fetchEmployees]
  );

  const deleteEmployee = useCallback(
    async (username) => {
      try {
        setLoading(true);
        setError(null);
        await api.deleteEmployee(username);
        await fetchEmployees();
        setSuccessMessage("Employee deleted successfully!");
        clearMessages();
      } catch (error) {
        console.error("Failed to delete employee", error);
        setError(error.response?.data?.error || "Failed to delete employee. Please try again.");
        clearMessages();
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [fetchEmployees]
  );

  const clearCurrentEmployee = () => {
    setCurrentEmployee(null);
  };

  const resetForm = () => {
    setCurrentEmployee(null);
    setAddingEmployee(false);
  };

  const startUpdateProcess = (employee) => {
    setCurrentEmployee(employee);
    setAddingEmployee(false);
  };

  const searchEmployees = useCallback(async (query) => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.searchEmployees(query);
      setEmployees(data);
    } catch (error) {
      console.error("Failed to search employees", error);
      setError(error.response?.data?.error || "Failed to search employees. Please try again.");
      clearMessages();
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = () => {
    setError(null);
  };

  const clearSuccessMessage = () => {
    setSuccessMessage(null);
  };

  return (
    <EmployeeContext.Provider
      value={{
        employees,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        currentEmployee,
        setCurrentEmployee,
        clearCurrentEmployee,
        resetForm,
        startUpdateProcess,
        isAddingEmployee,
        setAddingEmployee,
        searchEmployees,
        loading,
        error,
        successMessage,
        clearError,
        clearSuccessMessage,
        fetchEmployees,
      }}
    >
      {children}
    </EmployeeContext.Provider>
  );
};

export default EmployeeProvider;