import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate, useParams } from "react-router-dom";
import { Upload, FileText, User, GraduationCap, ArrowLeft, CheckCircle, AlertCircle, Loader2, Building2, MapPin, Clock, DollarSign, X, Eye, Star } from "lucide-react";
import { apiRequest, API_ENDPOINTS } from "@/lib/api";
import AnimatedGradientHeading from "@/components/AnimatedGradientHeading";

interface JDDetails {
  _id: string;
  title: string;
  job_title?: string;
  company: string;
  location: string;
  job_type: string;
  experience_level: string;
  salary_range: string;
  content: string;
  filename: string;
  uploaded_at: string;
  jd_id: string;
}

export default function JobAspirantForm() {
  const navigate = useNavigate();
  const { jd_id } = useParams<{ jd_id: string }>();
  
  console.log("useParams jd_id:", jd_id); // Debug log
  console.log("useParams full object:", useParams()); // Debug log
  
  const [allJDs, setAllJDs] = useState<JDDetails[]>([]);
  const [selectedJDId, setSelectedJDId] = useState<string>("");
  const [jdDetails, setJdDetails] = useState<JDDetails | null>(null);
  const [previewJD, setPreviewJD] = useState<JDDetails | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [formData, setFormData] = useState({
    job_aspirant_name: "",
    email: "",
    mobile: "",
    experience: "",
    graduation: "",
    college_name: "",
    preferred_location: "",
  });
  const [resume, setResume] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [loadingJDs, setLoadingJDs] = useState(false);
  const [loadingSpecificJD, setLoadingSpecificJD] = useState(false);
  const [matchResult, setMatchResult] = useState<null | {
    score: number;
    explanation?: string;
    qualified: boolean;
    status: string;
    threshold: number;
    job_title?: string;
  }>(null);
  const [showResultModal, setShowResultModal] = useState(false);

  // Debug effect to log jd_id changes
  useEffect(() => {
    console.log("jd_id changed to:", jd_id);
  }, [jd_id]);

  // Fetch all JDs on mount
  useEffect(() => {
    setLoadingJDs(true);
    setLoadingSpecificJD(!!jd_id); // Set to true if we have a jd_id in URL
    setMessage(""); // Clear any previous messages
    
    apiRequest("/job-aspirant/available-jobs")
      .then((res) => {
        console.log("Full API response:", res); // Debug log
        console.log("Response type:", typeof res); // Debug log
        console.log("Response keys:", res ? Object.keys(res) : "res is null/undefined"); // Debug log
        
        const jobs = res?.jobs || res?.data?.jobs || [];
        console.log("Extracted jobs:", jobs); // Debug log
        console.log("URL jd_id:", jd_id); // Debug log
        
        // Log all available JD IDs for debugging
        if (jobs.length > 0) {
          console.log("Available JD IDs:", jobs.map((jd: JDDetails) => ({
            jd_id: jd.jd_id,
            _id: jd._id,
            title: jd.title,
            company: jd.company
          })));
        }
        
        setAllJDs(jobs);
        
        // If jd_id in URL, pre-select it
        if (jd_id && jobs && jobs.length > 0) {
          console.log("Looking for JD with ID:", jd_id); // Debug log
          
          // Try to find the JD by jd_id
          let found = jobs.find((jd: JDDetails) => jd.jd_id === jd_id);
          
          // If not found by jd_id, try by _id (fallback)
          if (!found) {
            found = jobs.find((jd: JDDetails) => jd._id === jd_id);
          }
          
          console.log("Found JD:", found); // Debug log
          
          if (found) {
            console.log("Setting selected JD:", found.title); // Debug log
            setSelectedJDId(found.jd_id || found._id);
            setJdDetails(found);
            setFormData((prev) => ({ ...prev, job_aspirant_name: found.title }));
          } else {
            console.log("JD not found in the list"); // Debug log
            console.log("Available JD IDs:", jobs.map((jd: JDDetails) => ({ jd_id: jd.jd_id, _id: jd._id, title: jd.title }))); // Debug log
            setMessage(`Job description with ID ${jd_id} not found. Please select from available jobs.`);
          }
        } else if (jd_id && jobs.length === 0) {
          console.log("No jobs available in the system"); // Debug log
          setMessage("No job descriptions are currently available. Please check back later.");
        }
      })
      .catch((error) => {
        console.error("Error fetching JDs:", error); // Debug log
        console.error("Error details:", {
          message: error.message,
          stack: error.stack,
          name: error.name
        }); // Debug log
        setMessage("Failed to load job descriptions. Please try again.");
      })
      .finally(() => {
        setLoadingJDs(false);
        setLoadingSpecificJD(false);
      });
  }, [jd_id]);

  // When selectedJDId changes, update jdDetails
  useEffect(() => {
    console.log("selectedJDId changed to:", selectedJDId); // Debug log
    if (selectedJDId && allJDs.length > 0) {
      const found = allJDs.find((jd) => jd.jd_id === selectedJDId || jd._id === selectedJDId);
      console.log("Found JD in second effect:", found); // Debug log
      setJdDetails(found || null);
      if (found) {
        setFormData((prev) => ({ ...prev, job_aspirant_name: found.title }));
      }
    }
  }, [selectedJDId, allJDs]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type === "application/pdf") {
      setResume(file);
      setMessage("");
    } else {
      setMessage("Please upload a valid PDF file");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === "application/pdf") {
      setResume(file);
      setMessage("");
    } else {
      setMessage("Please select a valid PDF file");
      setResume(null);
    }
  };

  const handlePreviewJD = (jd: JDDetails) => {
    setPreviewJD(jd);
    setShowPreview(true);
  };

  // Function to fetch and preview text file content
  const handlePreviewTextFile = async (jd: JDDetails) => {
    try {
      const response = await fetch(`/preview-jd-file/${jd.jd_id}`);
      if (response.ok) {
        const textContent = await response.text();
        setPreviewJD({ ...jd, content: textContent });
        setShowPreview(true);
      } else {
        setMessage("Unable to load file content. Please try again.");
      }
    } catch (error) {
      console.error("Error loading file content:", error);
      setMessage("Error loading file content. Please try again.");
    }
  };

  // Function to clean HTML content
  const cleanHtmlContent = (content: string) => {
    if (!content) return '';
    
    // Remove HTML tags and clean up content
    return content
      .replace(/<p><br><\/p>/gi, '\n\n') // Replace <p><br></p> with double line breaks
      .replace(/<p>/gi, '') // Remove opening <p> tags
      .replace(/<\/p>/gi, '\n') // Replace closing </p> tags with line breaks
      .replace(/<br\s*\/?>/gi, '\n') // Replace <br> tags with line breaks
      .replace(/<[^>]*>/g, '') // Remove any remaining HTML tags
      .replace(/\*\*/g, '') // Remove double asterisks **
      .replace(/\*/g, '') // Remove single asterisks *
      .replace(/\n\s*\n\s*\n/g, '\n\n') // Remove excessive line breaks
      .trim(); // Remove leading/trailing whitespace
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resume || !selectedJDId) {
      setMessage("Please select a job description and upload your resume.");
      return;
    }
    setLoading(true);
    setMessage("");
    setMatchResult(null);
    try {
      const submitFormData = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        submitFormData.append(key, value);
      });
      submitFormData.append('resume', resume);
      
      // Use the JD-specific endpoint if jd_id is present in the URL
      let endpoint = API_ENDPOINTS.UPLOAD_RESUME;
      if (jd_id) {
        endpoint = API_ENDPOINTS.APPLY_SPECIFIC_JOB + jd_id;
      }
      
      // Ensure a JD is selected
      if (!selectedJDId) {
        setMessage("Please select a job description to apply for.");
        setLoading(false);
        return;
      }
      
      // Add the JD ID to the form data
      submitFormData.append('jd_id', selectedJDId);
      // Add job_description_title if using /upload-resume endpoint
      if (!jd_id) {
        const selectedJD = allJDs.find(jd => jd.jd_id === selectedJDId || jd._id === selectedJDId);
        const jobTitle = selectedJD?.title || selectedJD?.job_title || selectedJD?.filename || '';
        submitFormData.append('job_description_title', jobTitle);
      }
      
      console.log("Submitting to endpoint:", endpoint); // Debug log
      console.log("Selected JD ID:", selectedJDId); // Debug log
      
      const response = await apiRequest(endpoint, {
        method: "POST",
        body: submitFormData,
      });
      
      // If response contains match_analysis, show result card
      if (response && response.match_analysis) {
        setMatchResult({
          score: response.match_analysis.score,
          explanation: response.match_analysis.explanation,
          qualified: response.match_analysis.qualified,
          status: response.match_analysis.status,
          threshold: response.match_analysis.threshold,
          job_title: response.job_details?.job_title || jdDetails?.title || "Job"
        });
        setShowResultModal(true);
        setMessage("");
      } else {
      setMessage("Resume uploaded successfully! Recruiters will review your application for this position.");
      }
      
      setTimeout(() => {
        setFormData({
          job_aspirant_name: "",
          email: "",
          mobile: "",
          experience: "",
          graduation: "",
          college_name: "",
          preferred_location: "",
        });
        setResume(null);
        setSelectedJDId("");
        setJdDetails(null);
        // Only navigate home if not showing result card
        if (!response || !response.match_analysis) {
          setMessage("");
        navigate("/");
        }
      }, 3000);
    } catch (error: unknown) {
      let errorMsg = 'Server error. Please check your connection and try again.';
      if (typeof error === 'object' && error && 'message' in error && typeof (error as { message?: unknown }).message === 'string') {
        errorMsg = (error as { message: string }).message;
      }
      setMessage(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px]"></div>
        <div className="absolute top-20 left-20 w-96 h-96 bg-white/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-white/5 rounded-full blur-3xl"></div>
      </div>
      <div className="relative z-10 min-h-screen flex items-center justify-center p-6 pt-12">
        <div className="w-full max-w-6xl">
          {/* Header */}
          <div className="bg-white/5 backdrop-blur-sm rounded-t-2xl p-6 border-b border-white/10">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                onClick={() => navigate("/")}
                className="text-gray-400 hover:text-white hover:bg-white/10"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
              </Button>
              <div className="flex items-center space-x-2">
                <GraduationCap className="h-5 w-5 text-blue-400" />
                <span className="text-gray-400 text-sm">Job Aspirant Portal</span>
              </div>
            </div>
            <div className="mt-6 text-center">
              <AnimatedGradientHeading as="h2" className="mb-2">
                {jdDetails ? `Apply for ${jdDetails.title.replace(/\.(txt|pdf|doc|docx)$/i, '').replace(/_/g, ' ')}` : "Select a Job to Apply"}
              </AnimatedGradientHeading>
              <p className="text-gray-400">
                {jdDetails ? "Submit your resume for this position" : "Choose a job description to apply for"}
              </p>
            </div>
          </div>
          {/* Main Content */}
          <div className="bg-white/5 backdrop-blur-sm rounded-b-2xl p-8">
            <div className={`grid gap-8 ${jd_id ? 'lg:grid-cols-2' : 'lg:grid-cols-3'}`}>
              {/* Form Section */}
              <div className={`${jd_id ? 'lg:col-span-1' : 'lg:col-span-2'}`}>
                <form onSubmit={handleSubmit} className="space-y-8">
                  {/* JD Selection Prompt */}
                  {!selectedJDId && !loadingJDs && !jd_id && (
                    <div className="mb-4 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg text-yellow-400 text-center font-medium">
                      <div className="flex items-center justify-center space-x-2">
                        <span>Please select a job description from the right to apply.</span>
                        <span className="px-2 py-1 bg-yellow-500/20 text-yellow-300 text-xs font-medium rounded-full border border-yellow-500/30">
                          Job Application
                        </span>
                      </div>
                    </div>
                  )}
                  {/* Loading specific JD from URL */}
                  {loadingSpecificJD && (
                    <div className="mb-4 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg text-blue-400 text-center font-medium">
                      <Loader2 className="inline mr-2 h-4 w-4 animate-spin" />
                      Loading job description...
                    </div>
                  )}
                  {/* Personal & Contact Information */}
                  <div className="space-y-2">
                    <Label className="text-gray-300 flex items-center">
                      <User className="mr-2 h-4 w-4 text-blue-400" />
                      Personal Information
                    </Label>
                    <div className="space-y-4">
                      <Input
                        name="job_aspirant_name"
                        value={formData.job_aspirant_name}
                        onChange={handleInputChange}
                        placeholder="Full Name"
                        required
                        className="bg-white/5 border-white/10 text-white placeholder-gray-400 focus:border-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
                      />
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Input
                          name="email"
                          type="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          placeholder="Email Address"
                          required
                          className="bg-white/5 border-white/10 text-white placeholder-gray-400 focus:border-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
                        />
                        <Input
                          name="mobile"
                          value={formData.mobile}
                          onChange={handleInputChange}
                          placeholder="Mobile Number"
                          required
                          className="bg-white/5 border-white/10 text-white placeholder-gray-400 focus:border-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Input
                          name="experience"
                          value={formData.experience}
                          onChange={handleInputChange}
                          placeholder="Experience (e.g., 2 years, Fresh Graduate)"
                          required
                          className="bg-white/5 border-white/10 text-white placeholder-gray-400 focus:border-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
                        />
                        <Input
                          name="preferred_location"
                          value={formData.preferred_location}
                          onChange={handleInputChange}
                          placeholder="Preferred Location"
                          required
                          className="bg-white/5 border-white/10 text-white placeholder-gray-400 focus:border-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Input
                          name="graduation"
                          value={formData.graduation}
                          onChange={handleInputChange}
                          placeholder="Graduation Degree"
                          required
                          className="bg-white/5 border-white/10 text-white placeholder-gray-400 focus:border-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
                        />
                        <Input
                          name="college_name"
                          value={formData.college_name}
                          onChange={handleInputChange}
                          placeholder="College/University"
                          required
                          className="bg-white/5 border-white/10 text-white placeholder-gray-400 focus:border-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
                        />
                      </div>
                    </div>
                  </div>
                  {/* Resume Upload */}
                  <div className="space-y-2">
                    <Label className="text-gray-300 flex items-center">
                      <FileText className="mr-2 h-4 w-4 text-purple-400" />
                      Resume (PDF Only)
                    </Label>
                    <div
                      className={`border-2 border-dashed rounded-xl p-12 text-center transition-all ${
                        dragActive 
                          ? 'border-purple-400 bg-purple-500/10' 
                          : 'border-white/20 hover:border-purple-400/40'
                      }`}
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                    >
                      <Upload className="mx-auto h-16 w-16 text-purple-400 mb-6" />
                      <div className="space-y-3">
                        <p className="text-gray-300 font-medium text-lg">
                          Drag and drop your resume here, or{" "}
                          <label className="text-purple-400 hover:text-purple-300 cursor-pointer underline">
                            browse files
                            <input
                              type="file"
                              accept=".pdf"
                              onChange={handleFileChange}
                              required
                              className="sr-only"
                            />
                          </label>
                        </p>
                        <p className="text-gray-500">
                          PDF files only, max 10MB
                        </p>
                        <p className="text-gray-600 text-sm">
                          Include skills, experience, and education details for recruiter review
                        </p>
                        {resume && (
                          <div className="flex items-center justify-center space-x-2 mt-4 p-3 bg-green-500/10 rounded-lg border border-green-500/20">
                            <CheckCircle className="h-5 w-5 text-green-400" />
                            <span className="text-white text-lg">{resume.name}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  {/* Submit Button */}
                  <div className="pt-6">
                    <Button
                      type="submit"
                      disabled={loading || !resume || !selectedJDId}
                      className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white py-4 text-lg font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-blue-500/25"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                          Submitting Application...
                        </>
                      ) : (
                        <>
                          <Upload className="mr-2 h-6 w-6" />
                          Submit Application
                        </>
                      )}
                    </Button>
                  </div>
                </form>
                {/* Status Message */}
                {message && (
                  <div className={`mt-6 p-4 rounded-xl border ${
                    message.includes("successfully") 
                      ? "bg-green-500/10 border-green-500/20 text-green-400" 
                      : "bg-red-500/10 border-red-500/20 text-red-400"
                  }`}>
                    <div className="flex items-center">
                      {message.includes("successfully") ? (
                        <CheckCircle className="mr-2 h-5 w-5" />
                      ) : (
                        <AlertCircle className="mr-2 h-5 w-5" />
                      )}
                      <p className="font-medium">{message}</p>
                    </div>
                  </div>
                )}
              </div>
              {/* JD Sidebar Selection - Only show when no specific JD is loaded from URL */}
              {!jd_id && (
                <div className="lg:col-span-1">
                  <div className="sticky top-8">
                    <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 max-h-[70vh] overflow-y-auto">
                      <h3 className="text-white font-semibold mb-4 flex items-center">
                        <FileText className="mr-2 h-5 w-5 text-blue-400" />
                        Job Descriptions
                      </h3>
                      {loadingJDs ? (
                        <div className="flex items-center justify-center py-8">
                          <Loader2 className="h-6 w-6 text-blue-400 animate-spin" />
                          <span className="ml-3 text-gray-400">Loading JDs...</span>
                        </div>
                      ) : allJDs.length === 0 ? (
                        <div className="text-gray-400 text-center py-8">No job descriptions available.</div>
                      ) : (
                        <ul className="space-y-3">
                          {allJDs.map((jd) => (
                            <li key={jd.jd_id}>
                              <div className="relative">
                                <button
                                  type="button"
                                  className={`w-full text-left p-4 pr-12 rounded-lg transition-all border border-transparent hover:border-white/40 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/30 min-h-[80px] ${selectedJDId === jd.jd_id ? "bg-white/20 border-white/40 text-white" : "bg-white/5 text-white"}`}
                                  onClick={() => setSelectedJDId(jd.jd_id)}
                                >
                                  <div className="font-semibold text-base leading-tight mb-2 line-clamp-2">
                                    {jd.title.replace(/\.(txt|pdf|doc|docx)$/i, '').replace(/_/g, ' ')}
                                  </div>
                                  <div className="text-sm text-gray-400 leading-tight break-words line-clamp-1">{jd.company}</div>
                                </button>
                                <div className="absolute top-3 right-3 flex space-x-1">
                                  {jd.content ? (
                                    <button
                                      type="button"
                                      onClick={() => handlePreviewJD(jd)}
                                      className="p-2 rounded-lg transition-all border border-transparent hover:border-blue-500/40 hover:bg-blue-500/20 focus:outline-none focus:ring-2 focus:ring-blue-500/30 text-blue-400 hover:text-blue-300"
                                      title="Preview Job Details"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handlePreviewTextFile(jd)}
                                      className="p-2 rounded-lg transition-all border border-transparent hover:border-green-500/40 hover:bg-green-500/20 focus:outline-none focus:ring-2 focus:ring-green-500/30 text-green-400 hover:text-green-300"
                                      title="Preview Text File"
                                    >
                                      <FileText className="h-4 w-4" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* JD Details Sidebar - Show when specific JD is loaded from URL */}
              {jd_id && jdDetails && (
                <div className="lg:col-span-1">
                  <div className="sticky top-8">
                    <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-xl p-6 border border-white/10 backdrop-blur-sm">
                      {/* Header */}
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-blue-500/20 rounded-xl">
                            <FileText className="h-6 w-6 text-blue-400" />
                          </div>
                          <div>
                            <h3 className="text-white font-bold text-lg">Job Details</h3>
                            <p className="text-gray-400 text-sm">Position Information</p>
                          </div>
                        </div>
                        <span className="px-3 py-1 bg-blue-500/20 text-blue-300 text-xs font-medium rounded-full border border-blue-500/30">
                          Direct Apply
                        </span>
                      </div>

                      {/* Job Title */}
                      <div className="mb-6">
                        <h2 className="text-white font-bold text-xl mb-2 leading-tight">
                          {jdDetails.title.replace(/\.(txt|pdf|doc|docx)$/i, '').replace(/_/g, ' ')}
                        </h2>
                        <div className="flex items-center space-x-2">
                          <Building2 className="h-4 w-4 text-blue-400" />
                          <span className="text-gray-300 font-medium">{jdDetails.company}</span>
                        </div>
                      </div>

                      {/* Job Details Grid */}
                      <div className="space-y-4 mb-6">
                        {jdDetails.location && (
                          <div className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg border border-white/10">
                            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                              <MapPin className="h-5 w-5 text-green-400" />
                            </div>
                            <div>
                              <p className="text-gray-400 text-sm">Location</p>
                              <p className="text-white font-medium">{jdDetails.location}</p>
                            </div>
                          </div>
                        )}
                        
                        <div className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg border border-white/10">
                          <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                            <Clock className="h-5 w-5 text-yellow-400" />
                          </div>
                          <div>
                            <p className="text-gray-400 text-sm">Job Type & Level</p>
                            <p className="text-white font-medium">{jdDetails.job_type} • {jdDetails.experience_level} Level</p>
                          </div>
                        </div>

                        {jdDetails.salary_range && (
                          <div className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg border border-white/10">
                            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                              <DollarSign className="h-5 w-5 text-green-400" />
                            </div>
                            <div>
                              <p className="text-gray-400 text-sm">Salary Range</p>
                              <p className="text-white font-medium">{jdDetails.salary_range}</p>
                            </div>
                          </div>
                        )}
                      </div>

                                            {/* Job Description Content */}
                      {jdDetails.content ? (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <Star className="h-5 w-5 text-yellow-400" />
                              <h4 className="text-white font-semibold">Job Description</h4>
                            </div>
                          </div>
                          <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-xl p-6 border border-white/10 backdrop-blur-sm max-h-96 overflow-y-auto custom-scrollbar">
                            <div className="text-gray-300 text-sm leading-relaxed space-y-4">
                              {cleanHtmlContent(jdDetails.content).split('\n\n').map((paragraph, index) => (
                                paragraph.trim() && (
                                  <div key={index} className="p-3 bg-white/5 rounded-lg border border-white/10">
                                    <p className="text-gray-200 font-medium mb-2">
                                      {paragraph.split('\n')[0].trim()}
                                    </p>
                                    {paragraph.split('\n').slice(1).map((line, lineIndex) => (
                                      line.trim() && (
                                        <p key={lineIndex} className="text-gray-300 text-sm leading-relaxed">
                                          {line.trim()}
                                        </p>
                                      )
                                    ))}
                                  </div>
                                )
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <FileText className="h-5 w-5 text-green-400" />
                              <h4 className="text-white font-semibold">Text File Preview</h4>
                            </div>
                          </div>
                          <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-xl p-6 border border-white/10 backdrop-blur-sm">
                            <div className="text-center space-y-4">
                              <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/20">
                                <FileText className="h-8 w-8 text-green-400 mx-auto mb-3" />
                                <p className="text-green-300 font-medium mb-2">View Original Text File</p>
                                <p className="text-gray-400 text-sm">Click to preview the original text file content</p>
                              </div>
                              <Button
                                onClick={() => handlePreviewTextFile(jdDetails)}
                                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
                              >
                                <FileText className="mr-2 h-4 w-4" />
                                Preview Text File
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Application Status */}
                      <div className="mt-6 p-4 bg-blue-500/10 rounded-xl border border-blue-500/20">
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="h-5 w-5 text-blue-400" />
                          <div>
                            <p className="text-blue-300 font-medium text-sm">Ready to Apply</p>
                            <p className="text-gray-400 text-xs">Fill out the form on the left to submit your application</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Job Description Preview Modal */}
      {showPreview && previewJD && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl border border-white/10 backdrop-blur-sm w-full max-w-4xl max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-500/20 rounded-xl">
                  <FileText className="h-6 w-6 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{previewJD.title.replace(/\.(txt|pdf|doc|docx)$/i, '').replace(/_/g, ' ')}</h2>
                  <p className="text-gray-400 text-sm">Job Description Preview</p>
                </div>
              </div>
              <Button
                variant="ghost"
                onClick={() => setShowPreview(false)}
                className="text-gray-400 hover:text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {/* Job Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="flex items-center text-gray-300">
                  <Building2 className="h-5 w-5 mr-3 text-blue-400" />
                  <div>
                    <p className="text-gray-400 text-sm">Company</p>
                    <p className="text-white font-medium">{previewJD.company}</p>
                  </div>
                </div>
                {previewJD.location && (
                  <div className="flex items-center text-gray-300">
                    <MapPin className="h-5 w-5 mr-3 text-green-400" />
                    <div>
                      <p className="text-gray-400 text-sm">Location</p>
                      <p className="text-white font-medium">{previewJD.location}</p>
                    </div>
                  </div>
                )}
                <div className="flex items-center text-gray-300">
                  <Clock className="h-5 w-5 mr-3 text-yellow-400" />
                  <div>
                    <p className="text-gray-400 text-sm">Job Type & Level</p>
                    <p className="text-white font-medium">{previewJD.job_type} • {previewJD.experience_level} Level</p>
                  </div>
                </div>
                {previewJD.salary_range && (
                  <div className="flex items-center text-gray-300">
                    <DollarSign className="h-5 w-5 mr-3 text-green-400" />
                    <div>
                      <p className="text-gray-400 text-sm">Salary Range</p>
                      <p className="text-white font-medium">{previewJD.salary_range}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Job Description Content */}
              {previewJD.content && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Star className="h-5 w-5 text-yellow-400" />
                      <h3 className="text-lg font-semibold text-white">Job Description</h3>
                    </div>
                  </div>
                  <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-xl p-6 border border-white/10 backdrop-blur-sm">
                    <div className="text-gray-300 text-sm leading-relaxed space-y-4">
                      {cleanHtmlContent(previewJD.content).split('\n\n').map((paragraph, index) => (
                        paragraph.trim() && (
                          <div key={index} className="p-3 bg-white/5 rounded-lg border border-white/10">
                            <p className="text-gray-200 font-medium mb-2">
                              {paragraph.split('\n')[0].trim()}
                            </p>
                            {paragraph.split('\n').slice(1).map((line, lineIndex) => (
                              line.trim() && (
                                <p key={lineIndex} className="text-gray-300 text-sm leading-relaxed">
                                  {line.trim()}
                                </p>
                              )
                            ))}
                          </div>
                        )
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end space-x-3 mt-6 pt-6 border-t border-white/10">
                <Button
                  variant="ghost"
                  onClick={() => setShowPreview(false)}
                  className="text-gray-400 hover:text-white hover:bg-white/10"
                >
                  Close Preview
                </Button>
                <Button
                  onClick={() => {
                    setSelectedJDId(previewJD.jd_id);
                    setShowPreview(false);
                  }}
                  className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white"
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Apply for This Job
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      {showResultModal && matchResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-gradient-to-br from-blue-900/90 to-cyan-900/90 border border-blue-500/30 rounded-2xl shadow-2xl p-8 max-w-lg w-full relative">
            <button
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
              onClick={() => setShowResultModal(false)}
              aria-label="Close"
            >
              <X className="h-6 w-6" />
            </button>
            <h2 className="text-2xl font-bold mb-2 text-center">Matching Complete!</h2>
            <p className="text-lg mb-4 text-center">You applied for <span className="font-semibold">{matchResult.job_title}</span></p>
            <div className="flex items-center justify-center mb-4">
              <span className="text-4xl font-bold text-green-400 mr-2">{matchResult.score}%</span>
              <span className="text-lg">match score</span>
            </div>
            {matchResult.qualified ? (
              <div className="mb-4">
                <p className="text-green-400 font-semibold text-lg text-center">Congratulations! You are qualified for this position.</p>
              </div>
            ) : (
              <div className="mb-4">
                <p className="text-yellow-400 font-semibold text-lg text-center">Thank you for applying. Consider improving your skills for a better match next time.</p>
              </div>
            )}
            {matchResult.explanation && (
              <div className="mb-4 text-gray-300 text-sm text-center">
                <p>{matchResult.explanation}</p>
              </div>
            )}
            <div className="mt-4 text-blue-200 text-center">
              <p>Recruiters will contact you if shortlisted. Please check your email for updates.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
