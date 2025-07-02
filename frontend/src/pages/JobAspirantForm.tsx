import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate, useParams } from "react-router-dom";
import { Upload, FileText, User, GraduationCap, ArrowLeft, CheckCircle, AlertCircle, Loader2, Building2, MapPin, Clock, DollarSign } from "lucide-react";
import { apiRequest, API_ENDPOINTS } from "@/lib/api";

interface JDDetails {
  _id: string;
  title: string;
  company: string;
  location: string;
  job_type: string;
  experience_level: string;
  salary_range: string;
  content: string;
  filename: string;
  uploaded_at: string;
}

export default function JobAspirantForm() {
  const navigate = useNavigate();
  const { jd_id } = useParams<{ jd_id: string }>();
  const [jdDetails, setJdDetails] = useState<JDDetails | null>(null);
  const [loadingJD, setLoadingJD] = useState(false);
  const [formData, setFormData] = useState({
    job_description_title: "",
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

  // Load JD details if jd_id is provided
  useEffect(() => {
    if (jd_id) {
      loadJDDetails();
    }
  }, [jd_id]);

  const loadJDDetails = async () => {
    setLoadingJD(true);
    try {
      const response = await apiRequest(`/api/jd/${jd_id}`);
      setJdDetails(response.jd);
      
      // Pre-fill the job title
      setFormData(prev => ({
        ...prev,
        job_description_title: response.jd.title || ""
      }));
    } catch (error) {
      console.error('Failed to load JD details:', error);
      setMessage("Failed to load job details. Please try again.");
    } finally {
      setLoadingJD(false);
    }
  };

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resume) return;

    setLoading(true);
    setMessage("");

    try {
      const submitFormData = new FormData();
      
      // Append all form fields
      Object.entries(formData).forEach(([key, value]) => {
        submitFormData.append(key, value);
      });
      
      // Append resume file
      submitFormData.append('resume', resume);
      
      // Append JD ID for specific job application if available
      if (jd_id) {
        submitFormData.append('jd_id', jd_id);
      }

      await apiRequest(API_ENDPOINTS.UPLOAD_RESUME, {
        method: "POST",
        body: submitFormData,
      });

      setMessage("Resume uploaded successfully! We'll notify you when matches are found.");
      
      // Reset form after successful submission
      setTimeout(() => {
        setFormData({
          job_description_title: "",
          email: "",
          mobile: "",
          experience: "",
          graduation: "",
          college_name: "",
          preferred_location: "",
        });
        setResume(null);
        setMessage("");
        navigate("/");
      }, 3000);
    } catch (error: any) {
      setMessage(error.message || 'Server error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-20 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center p-6 pt-12">
        <div className="w-full max-w-6xl">
          {/* Header */}
          <div className="glass-effect rounded-t-2xl p-6 border-b border-white/10">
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
              <h2 className="text-3xl font-bold text-white mb-2">
                {jdDetails ? `Apply for ${jdDetails.title}` : "Upload Resume"}
              </h2>
              <p className="text-gray-400">
                {jdDetails ? "Submit your resume to apply for this position" : "Find the perfect opportunities with AI-powered matching"}
              </p>
            </div>
          </div>

          {/* Main Content */}
          <div className="glass-effect rounded-b-2xl p-8">
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Form Section */}
              <div className="lg:col-span-2">
                <form onSubmit={handleSubmit} className="space-y-8">
              {/* Personal & Contact Information */}
              <div className="space-y-2">
                <Label className="text-gray-300 flex items-center">
                  <User className="mr-2 h-4 w-4" />
                  Personal Information
                </Label>
                <div className="space-y-4">
                  <Input
                    name="job_description_title"
                    value={formData.job_description_title}
                    onChange={handleInputChange}
                    placeholder="Job Title Preference (e.g., Software Developer)"
                    required
                    className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Email Address"
                      required
                      className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                    />
                    <Input
                      name="mobile"
                      value={formData.mobile}
                      onChange={handleInputChange}
                      placeholder="Mobile Number"
                      required
                      className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      name="experience"
                      value={formData.experience}
                      onChange={handleInputChange}
                      placeholder="Experience (e.g., 2 years, Fresh Graduate)"
                      required
                      className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                    />
                    <Input
                      name="preferred_location"
                      value={formData.preferred_location}
                      onChange={handleInputChange}
                      placeholder="Preferred Location"
                      required
                      className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      name="graduation"
                      value={formData.graduation}
                      onChange={handleInputChange}
                      placeholder="Graduation Degree"
                      required
                      className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                    />
                    <Input
                      name="college_name"
                      value={formData.college_name}
                      onChange={handleInputChange}
                      placeholder="College/University"
                      required
                      className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Resume Upload */}
              <div className="space-y-2">
                <Label className="text-gray-300 flex items-center">
                  <FileText className="mr-2 h-4 w-4" />
                  Resume (PDF Only)
                </Label>
                <div
                  className={`border-2 border-dashed rounded-xl p-12 text-center transition-all ${
                    dragActive 
                      ? 'border-blue-500 bg-blue-500/10' 
                      : 'border-gray-600 hover:border-gray-500'
                  }`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  <Upload className="mx-auto h-16 w-16 text-gray-400 mb-6" />
                  <div className="space-y-3">
                    <p className="text-gray-300 font-medium text-lg">
                      Drag and drop your resume here, or{" "}
                      <label className="text-blue-400 hover:text-blue-300 cursor-pointer underline">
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
                      Include skills, experience, and education details for best matching results
                    </p>
                    {resume && (
                      <div className="flex items-center justify-center space-x-2 mt-4 p-3 bg-green-500/10 rounded-lg">
                        <CheckCircle className="h-5 w-5 text-green-400" />
                        <span className="text-green-400 text-lg">{resume.name}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-6">
                <Button
                  type="submit"
                  disabled={loading || !resume}
                  className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white py-4 text-lg font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                      Uploading Resume...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-6 w-6" />
                      Upload & Find Opportunities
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

              {/* Job Description Section - Show when JD is available */}
              {jdDetails && (
                <div className="lg:col-span-1">
                  <div className="sticky top-8">
                    <div className="glass-effect rounded-xl p-6 border border-white/10">
                      <h3 className="text-white font-semibold mb-4 flex items-center">
                        <FileText className="mr-2 h-5 w-5 text-blue-400" />
                        Job Details
                      </h3>
                      
                      {/* Job Header */}
                      <div className="mb-6 p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
                        <h4 className="text-white font-bold text-lg mb-2">{jdDetails.title}</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center text-gray-300">
                            <Building2 className="h-4 w-4 mr-2 text-blue-400" />
                            {jdDetails.company}
                          </div>
                          {jdDetails.location && (
                            <div className="flex items-center text-gray-300">
                              <MapPin className="h-4 w-4 mr-2 text-green-400" />
                              {jdDetails.location}
                            </div>
                          )}
                          <div className="flex items-center text-gray-300">
                            <Clock className="h-4 w-4 mr-2 text-yellow-400" />
                            {jdDetails.job_type} • {jdDetails.experience_level} Level
                          </div>
                          {jdDetails.salary_range && (
                            <div className="flex items-center text-gray-300">
                              <DollarSign className="h-4 w-4 mr-2 text-green-400" />
                              {jdDetails.salary_range}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Application Tips */}
                      <div className="mt-6 pt-6 border-t border-gray-700">
                        <h5 className="text-white font-medium mb-3 flex items-center">
                          <CheckCircle className="mr-2 h-4 w-4 text-green-400" />
                          Application Tips
                        </h5>
                        <ul className="text-gray-400 text-sm space-y-2">
                          <li>• Ensure your resume matches the job requirements</li>
                          <li>• Highlight relevant experience and skills</li>
                          <li>• Include specific achievements and projects</li>
                          <li>• Double-check your contact information</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tips Section - Show when no JD is available */}
              {!jdDetails && (
                <div className="lg:col-span-1">
                  <div className="sticky top-8">
                    <div className="p-6 bg-gray-800/30 rounded-xl border border-gray-700">
                      <h3 className="text-white font-semibold mb-3 flex items-center">
                        <CheckCircle className="mr-2 h-5 w-5 text-green-400" />
                        Tips for better matching
                      </h3>
                      <ul className="text-gray-400 text-sm space-y-2">
                        <li>• Include specific skills and technologies in your resume</li>
                        <li>• Mention relevant experience and projects</li>
                        <li>• Add educational qualifications clearly</li>
                        <li>• Specify location preferences accurately</li>
                        <li>• Include certifications and achievements</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
