const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const API_ENDPOINTS = {
  UPLOAD_RESUME: '/upload-resume',
  UPLOAD_JD: '/upload-jd',
  TRIGGER_MATCHING: '/trigger-matching',
  SEND_EMAILS: '/send-mails',
  SCHEDULE_INTERVIEWS: '/schedule-interviews',
  CONFIRM_SLOT: '/api/confirm-slot',
  GET_RESUMES: '/api/resumes',
  GET_MATCHES: '/api/matches',
  GET_PENDING_EMAIL_MATCHES: '/api/matches/pending-emails',
  GET_SENT_EMAIL_MATCHES: '/api/matches/sent-emails',
  // Job Aspirant endpoints
  GET_AVAILABLE_JOBS: '/job-aspirant/available-jobs',
  APPLY_SPECIFIC_JOB: '/job-aspirant/apply-specific-job/', // expects jd_id appended
  TRIGGER_MATCHING_FOR_JD: '/trigger-matching/', // expects jd_id appended
  // JD Management endpoints
  GET_ALL_JDS: '/api/jd/all',
  GET_JD_BY_ID: '/api/jd/get',
  // Resume preview and download endpoints
  PREVIEW_RESUME: '/api/preview-resume',
  DOWNLOAD_RESUME: '/api/download-resume',
} as const;


export const getApiUrl = (endpoint: string) => {

  if (import.meta.env.DEV) {
    return endpoint;
  }
  return `${API_BASE_URL}${endpoint}`;
};

export const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const url = getApiUrl(endpoint);
  
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
      },
    });

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorData.message || errorMessage;
      } catch {
        // Ignore JSON parsing errors, use default error message
      }
      throw new Error(errorMessage);
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    }
    return await response.text();
  } catch (error) {
    console.error('API Request failed:', error);
    throw error;
  }
};

export default API_ENDPOINTS;
