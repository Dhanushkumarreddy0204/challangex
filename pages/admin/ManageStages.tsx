
import React from 'react';
import { Navigate } from 'react-router-dom';

const ManageStages: React.FC = () => {
  // Redirect to dashboard if accidentally accessed
  return <Navigate to="/admin/dashboard" replace />;
};

export default ManageStages;
