import React, { useState, useContext, useEffect, useCallback } from "react";
import { 
  TextField, 
  Button, 
  Grid, 
  Typography, 
  MenuItem, 
  Alert,
  CircularProgress,
  Box,
  Snackbar
} from "@mui/material";
import { styled } from "@mui/system";
import { EmployeeContext } from "../../contexts/EmployeeContext";

const StyledForm = styled("form")(({ theme }) => ({
  marginTop: theme.spacing(2),
}));

const StyledTextField = styled(TextField)(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

const StyledButton = styled(Button)(({ theme }) => ({
  backgroundColor: "#22c55e",
  color: "#0c0a09",
  "&:hover": {
    backgroundColor: "#1a9f4a",
  },
  marginRight: theme.spacing(2),
}));

const EmployeeForm = () => {
  const { 
    addEmployee, 
    updateEmployee, 
    currentEmployee, 
    clearCurrentEmployee, 
    resetForm,
    loading,
    error,
    successMessage,
    clearError,
    clearSuccessMessage
  } = useContext(EmployeeContext);

  const [employee, setEmployee] = useState({
    username: "",
    password: "",
    email: "",
    phone: "",
    role: "employee",
    department: "",
    base_salary: "",
    bonus: "0",
  });

  const [validationErrors, setValidationErrors] = useState({});

  const clearForm = useCallback(() => {
    setEmployee({
      username: "",
      password: "",
      email: "",
      phone: "",
      role: "employee",
      department: "",
      base_salary: "",
      bonus: "0",
    });
    clearCurrentEmployee();
    setValidationErrors({});
  }, [clearCurrentEmployee]);

  useEffect(() => {
    if (currentEmployee) {
      setEmployee({
        username: currentEmployee.username || "",
        password: "", 
        email: currentEmployee.email || "",
        phone: currentEmployee.phone || "",
        role: currentEmployee.role || "employee",
        department: currentEmployee.department || "",
        base_salary: currentEmployee.base_salary || "",
        bonus: currentEmployee.bonus || "0",
      });
    } else {
      clearForm();
    }
  }, [currentEmployee, clearForm]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setEmployee({ ...employee, [name]: value });
    
    
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: null
      }));
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!employee.username.trim()) {
      errors.username = "Username is required";
    }

    if (!currentEmployee && !employee.password.trim()) {
      errors.password = "Password is required";
    }

    if (!employee.email.trim()) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(employee.email)) {
      errors.email = "Please enter a valid email address";
    }

    if (!employee.department.trim()) {
      errors.department = "Department is required";
    }

    if (!employee.base_salary || parseFloat(employee.base_salary) < 0) {
      errors.base_salary = "Base salary must be a positive number";
    }

    if (employee.bonus && parseFloat(employee.bonus) < 0) {
      errors.bonus = "Bonus must be a positive number";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    console.log('Submitting employee data:', employee);
    
    
    const total_salary = parseFloat(employee.base_salary || 0) + parseFloat(employee.bonus || 0);
    const employeeData = {
      ...employee,
      total_salary: total_salary
    };
    
    try {
      if (currentEmployee) {
        await updateEmployee(employeeData);
      } else {
        await addEmployee(employeeData);
      }
      resetForm();
      clearForm();
    } catch (error) {
     
      console.error('Form submission error:', error);
    }
  };

  const handleCloseSnackbar = (event, reason) => {
    if (reason === 'clickaway') {
      return;
    }
    clearError();
    clearSuccessMessage();
  };

  return (
    <>
      <StyledForm onSubmit={handleSubmit}>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <Typography variant="h6">
              {currentEmployee ? "Update Employee" : "Add Employee"}
            </Typography>
          </Grid>

          
          {error && (
            <Grid item xs={12}>
              <Alert severity="error" onClose={clearError}>
                {error}
              </Alert>
            </Grid>
          )}

          
          {successMessage && (
            <Grid item xs={12}>
              <Alert severity="success" onClose={clearSuccessMessage}>
                {successMessage}
              </Alert>
            </Grid>
          )}
          
          <Grid item xs={12} sm={6}>
            <StyledTextField
              fullWidth
              name="username"
              label="Username"
              value={employee.username}
              onChange={handleChange}
              required
              error={!!validationErrors.username}
              helperText={validationErrors.username}
              disabled={loading}
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <StyledTextField
              fullWidth
              name="password"
              label="Password"
              type="password"
              value={employee.password}
              onChange={handleChange}
              required={!currentEmployee}
              error={!!validationErrors.password}
              helperText={validationErrors.password || (currentEmployee ? "Leave blank to keep current password" : "")}
              disabled={loading}
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <StyledTextField
              fullWidth
              name="email"
              label="Email"
              type="email"
              value={employee.email}
              onChange={handleChange}
              required
              error={!!validationErrors.email}
              helperText={validationErrors.email}
              disabled={loading}
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <StyledTextField
              fullWidth
              name="phone"
              label="Phone"
              value={employee.phone}
              onChange={handleChange}
              disabled={loading}
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <StyledTextField
              select
              fullWidth
              name="role"
              label="Role"
              value={employee.role}
              onChange={handleChange}
              required
              disabled={loading}
            >
              <MenuItem value="employee">Employee</MenuItem>
              <MenuItem value="manager">Manager</MenuItem>
              <MenuItem value="hr">HR</MenuItem>
            </StyledTextField>
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <StyledTextField
              fullWidth
              name="department"
              label="Department"
              value={employee.department}
              onChange={handleChange}
              required
              error={!!validationErrors.department}
              helperText={validationErrors.department}
              disabled={loading}
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <StyledTextField
              fullWidth
              name="base_salary"
              label="Base Salary"
              type="number"
              value={employee.base_salary}
              onChange={handleChange}
              inputProps={{ min: 0, step: 0.01 }}
              required
              error={!!validationErrors.base_salary}
              helperText={validationErrors.base_salary}
              disabled={loading}
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <StyledTextField
              fullWidth
              name="bonus"
              label="Bonus"
              type="number"
              value={employee.bonus}
              onChange={handleChange}
              inputProps={{ min: 0, step: 0.01 }}
              error={!!validationErrors.bonus}
              helperText={validationErrors.bonus}
              disabled={loading}
            />
          </Grid>
          
          <Grid item xs={12}>
            <Typography variant="body2" color="textSecondary">
              Total Salary: ${(parseFloat(employee.base_salary || 0) + parseFloat(employee.bonus || 0)).toFixed(2)}
            </Typography>
          </Grid>
          
          <Grid item xs={12}>
            <Box sx={{ position: 'relative', display: 'inline-flex' }}>
              <StyledButton 
                type="submit" 
                variant="contained"
                disabled={loading}
              >
                {currentEmployee ? "Update" : "Add Employee"}
              </StyledButton>
              {loading && (
                <CircularProgress
                  size={24}
                  sx={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    marginTop: '-12px',
                    marginLeft: '-12px',
                  }}
                />
              )}
            </Box>
            <StyledButton 
              type="button" 
              variant="outlined" 
              onClick={clearForm}
              disabled={loading}
            >
              Clear
            </StyledButton>
          </Grid>
        </Grid>
      </StyledForm>

      
      <Snackbar
        open={!!(error || successMessage)}
        autoHideDuration={5000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={error ? 'error' : 'success'}
          sx={{ width: '100%' }}
        >
          {error || successMessage}
        </Alert>
      </Snackbar>
    </>
  );
};

export default EmployeeForm;