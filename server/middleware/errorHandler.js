// Centralized error handling middleware

export function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  // Google Sheets API errors
  if (err.message?.includes('Google Sheets')) {
    return res.status(503).json({
      error: 'Database connection error',
      message: 'Unable to connect to Google Sheets. Please check your configuration.',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }

  // Google Places API errors
  if (err.message?.includes('Google Places')) {
    return res.status(503).json({
      error: 'Places API error',
      message: 'Unable to search for stores. Please check your API key configuration.',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }

  // Validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation error',
      message: err.message
    });
  }

  // Not found errors
  if (err.status === 404 || err.message?.includes('not found')) {
    return res.status(404).json({
      error: 'Not found',
      message: err.message || 'The requested resource was not found'
    });
  }

  // Default server error
  res.status(err.status || 500).json({
    error: 'Server error',
    message: process.env.NODE_ENV === 'development' 
      ? err.message 
      : 'An unexpected error occurred'
  });
}

// Async route wrapper to catch errors
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
