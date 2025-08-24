import React, { useContext, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  Box,
  Snackbar,
  IconButton,
  Tooltip
} from "@mui/material";
import { styled } from "@mui/system";
import {  Refresh } from "@mui/icons-material";
import { EmployeeContext } from "../../contexts/EmployeeContext";

const StyledTableContainer = styled(TableContainer)(({ theme }) => ({
  marginTop: theme.spacing(2),
}));

const StyledTableCell = styled(TableCell)(({ theme }) => ({
  backgroundColor: "#22c55e",
  color: "#0c0a09",
  fontWeight: "bold",
}));

const StyledButton = styled(Button)(({ theme }) => ({
  marginRight: theme.spacing(1),
}));



const EmployeeList = () => {
  const { 
    employees, 
    deleteEmployee, 
    startUpdateProcess,
    loading,
    error,
    successMessage,
    clearError,
    clearSuccessMessage,
    searchEmployees,
    fetchEmployees
  } = useContext(EmployeeContext);

  const [deleteDialog, setDeleteDialog] = useState({ open: false, employee: null });
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const handleDeleteClick = (employee) => {
    setDeleteDialog({ open: true, employee });
  };

  const handleDeleteConfirm = async () => {
    try {
      await deleteEmployee(deleteDialog.employee.username);
      setDeleteDialog({ open: false, employee: null });
    } catch (error) {
      
      console.error('Delete error:', error);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialog({ open: false, employee: null });
  };

  const handleSearch = async (query) => {
    setIsSearching(true);
    try {
      if (query.trim()) {
        await searchEmployees(query);
      } else {
        await fetchEmployees();
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchInputChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    
    
    clearTimeout(window.searchTimeout);
    window.searchTimeout = setTimeout(() => {
      handleSearch(query);
    }, 500);
  };

  

  const handleRefresh = async () => {
    try {
      await fetchEmployees();
      setSearchQuery("");
    } catch (error) {
      console.error('Refresh error:', error);
    }
  };

  const handleCloseSnackbar = (event, reason) => {
    if (reason === 'clickaway') {
      return;
    }
    clearError();
    clearSuccessMessage();
  };

  const formatSalary = (salary) => {
    if (salary === null || salary === undefined) return 'N/A';
    return `$${parseFloat(salary).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">
          Employee List ({employees.length})
        </Typography>
        <Tooltip title="Refresh employee list">
          <IconButton onClick={handleRefresh} disabled={loading}>
            <Refresh />
          </IconButton>
        </Tooltip>
      </Box>
    

      
      {error && (
        <Alert severity="error" onClose={clearError} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      
      {successMessage && (
        <Alert severity="success" onClose={clearSuccessMessage} sx={{ mb: 2 }}>
          {successMessage}
        </Alert>
      )}

      
      {loading && !isSearching && (
        <Box display="flex" justifyContent="center" my={3}>
          <CircularProgress />
        </Box>
      )}

      
      {!loading && (
        <StyledTableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <StyledTableCell>ID</StyledTableCell>
                <StyledTableCell>Username</StyledTableCell>
                <StyledTableCell>Email</StyledTableCell>
                <StyledTableCell>Total Salary</StyledTableCell>
                <StyledTableCell>Base Salary</StyledTableCell>
                <StyledTableCell>Bonus</StyledTableCell>
                <StyledTableCell>Phone</StyledTableCell>
                <StyledTableCell>Role</StyledTableCell>
                <StyledTableCell>Department</StyledTableCell>
                <StyledTableCell>Actions</StyledTableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {employees.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} align="center">
                    <Typography variant="body1" color="textSecondary">
                      {searchQuery ? 'No employees found matching your search.' : 'No employees found.'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                employees.map((employee) => (
                  <TableRow key={employee.id} hover>
                    <TableCell>{employee.id}</TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight="medium">
                        {employee.username}
                      </Typography>
                    </TableCell>
                    <TableCell>{employee.email}</TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight="bold" color="primary">
                        {formatSalary(employee.total_salary)}
                      </Typography>
                    </TableCell>
                    <TableCell>{formatSalary(employee.base_salary)}</TableCell>
                    <TableCell>{formatSalary(employee.bonus)}</TableCell>
                    <TableCell>{employee.phone || 'N/A'}</TableCell>
                    <TableCell>
                      <Box
                        component="span"
                        sx={{
                          px: 1,
                          py: 0.5,
                          borderRadius: 1,
                          fontSize: '0.75rem',
                          fontWeight: 'bold',
                          backgroundColor: 
                            employee.role === 'manager' ? '#e3f2fd' :
                            employee.role === 'hr' ? '#fff3e0' : '#f3e5f5',
                          color:
                            employee.role === 'manager' ? '#1976d2' :
                            employee.role === 'hr' ? '#f57c00' : '#7b1fa2'
                        }}
                      >
                        {employee.role?.toUpperCase()}
                      </Box>
                    </TableCell>
                    <TableCell>{employee.department || 'N/A'}</TableCell>
                    <TableCell>
                      <StyledButton
                        variant="outlined"
                        color="primary"
                        size="small"
                        onClick={() => startUpdateProcess(employee)}
                        disabled={loading}
                      >
                        Update
                      </StyledButton>
                      <StyledButton
                        variant="outlined"
                        color="error"
                        size="small"
                        onClick={() => handleDeleteClick(employee)}
                        disabled={loading}
                      >
                        Delete
                      </StyledButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </StyledTableContainer>
      )}

      
      <Dialog
        open={deleteDialog.open}
        onClose={handleDeleteCancel}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Typography variant="h6" component="div">
            Confirm Delete
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete the employee <strong>"{deleteDialog.employee?.username}"</strong>?
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={handleDeleteCancel}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleDeleteConfirm} 
            color="error" 
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : null}
          >
            {loading ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

    
      <Snackbar
        open={!!(error || successMessage)}
        autoHideDuration={5000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={error ? 'error' : 'success'}
          sx={{ width: '100%' }}
        >
          {error || successMessage}
        </Alert>
      </Snackbar>
    </div>
  );
};

export default EmployeeList;