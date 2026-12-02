import Swal from 'sweetalert2';

const baseConfig = {
  background: '#1e293b',
  color: '#f1f5f9',
  confirmButtonColor: '#2563eb'
};

export const toastSuccess = (message) =>
  Swal.fire({ ...baseConfig, icon: 'success', title: message, toast: true, position: 'top-end', timer: 2500, showConfirmButton: false });

export const toastError = (message) =>
  Swal.fire({ ...baseConfig, icon: 'error', title: message, toast: true, position: 'top-end', timer: 3500, showConfirmButton: false });

export const confirmDialog = async ({ title, text, confirmButtonText = 'Yes, proceed' }) => {
  const result = await Swal.fire({
    ...baseConfig,
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText: 'Cancel',
    cancelButtonColor: '#334155'
  });
  return result.isConfirmed;
};

export const getApiErrorMessage = (err) =>
  err?.response?.data?.message || 'Something went wrong. Please try again.';
