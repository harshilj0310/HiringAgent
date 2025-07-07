import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { Upload, FileText, Building2, ArrowLeft, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { apiRequest, API_ENDPOINTS } from "@/lib/api";
import { Input } from "@/components/ui/input";
import AnimatedGradientHeading from "@/components/AnimatedGradientHeading";

export default function RecruiterForm() {
  const navigate = useNavigate();
  const [jdFile, setJdFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [meta, setMeta] = useState({
    title: "",
    company: "",
    location: "",
    job_type: "Full-time",
    experience_level: "Entry",
    salary_range: "",
  });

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
    if (file && file.type === "text/plain") {
      setJdFile(file);
      setMessage("");
    } else {
      setMessage("Please upload a valid .txt file");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === "text/plain") {
      setJdFile(file);
      setMessage("");
    } else {
      setMessage("Please select a valid .txt file");
      setJdFile(null);
    }
  };

  const handleMetaChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setMeta(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!jdFile || !meta.title.trim() || !meta.company.trim()) {
      setMessage("Please select a job description file and fill all required fields.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append('jd', jdFile);
      formData.append('title', meta.title);
      formData.append('company', meta.company);
      formData.append('location', meta.location);
      formData.append('job_type', meta.job_type);
      formData.append('experience_level', meta.experience_level);
      formData.append('salary_range', meta.salary_range);

      await apiRequest(API_ENDPOINTS.UPLOAD_JD, {
        method: 'POST',
        body: formData
      });

      setMessage('Job Description uploaded successfully! Redirecting to your dashboard...');
      setJdFile(null);
      
      const fileInput = document.getElementById('jdFile') as HTMLInputElement;
      if (fileInput) fileInput.value = "";
      
      setTimeout(() => {
        navigate("/recruiter-dashboard");
      }, 2000);
    } catch (error: any) {
      setMessage(error.message || 'Server error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black relative">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none z-0" />
      <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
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
              <div className="flex items-center space-x-4">
                <Button onClick={() => navigate("/recruiter-dashboard")}
                  className="border-white/20 text-black bg-white hover:bg-black hover:text-white hover:border-white transition-all duration-200 flex items-center group"
                >
                  <ArrowLeft className="h-4 w-4 mr-2 group-hover:text-white text-black transition-colors duration-200" />
                  Go to Dashboard
                </Button>
                <div className="flex items-center space-x-2">
                  <Building2 className="h-5 w-5 text-purple-400" />
                  <span className="text-gray-400 text-sm">Employer Portal</span>
                </div>
              </div>
            </div>
            
            <div className="mt-6 text-center">
              <AnimatedGradientHeading as="h2" className="text-xl md:text-2xl mb-2">Upload Job Description</AnimatedGradientHeading>
              <p className="text-gray-400">Find the perfect candidates with AI-powered matching</p>
            </div>
          </div>

          {/* Main Content */}
          <div className="glass-effect rounded-b-2xl p-8">
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Form Section */}
              <div className="lg:col-span-2">
                <form onSubmit={handleSubmit} className="space-y-8">
                  {/* Meta Data Fields */}
                  <div className="space-y-4">
                    <h2 className="text-xl md:text-2xl font-bold text-white mb-2 flex items-center">
                      <Building2 className="mr-2 h-5 w-5 text-blue-400" />
                      Job Information
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-gray-300">Job Title *</Label>
                        <Input
                          name="title"
                          value={meta.title}
                          onChange={handleMetaChange}
                          placeholder="e.g., Senior Software Engineer"
                          required
                          className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <Label className="text-gray-300">Company Name *</Label>
                        <Input
                          name="company"
                          value={meta.company}
                          onChange={handleMetaChange}
                          placeholder="e.g., Tech Corp"
                          required
                          className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label className="text-gray-300">Location</Label>
                        <Input
                          name="location"
                          value={meta.location}
                          onChange={handleMetaChange}
                          placeholder="e.g., Remote, New York"
                          className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <Label className="text-gray-300">Job Type</Label>
                        <select
                          name="job_type"
                          value={meta.job_type}
                          onChange={handleMetaChange}
                          className="w-full bg-gray-800/50 border border-gray-600 text-white rounded-md px-3 py-2 focus:border-blue-500 focus:outline-none"
                        >
                          <option value="Full-time">Full-time</option>
                          <option value="Part-time">Part-time</option>
                          <option value="Contract">Contract</option>
                          <option value="Internship">Internship</option>
                        </select>
                      </div>
                      <div>
                        <Label className="text-gray-300">Experience Level</Label>
                        <select
                          name="experience_level"
                          value={meta.experience_level}
                          onChange={handleMetaChange}
                          className="w-full bg-gray-800/50 border border-gray-600 text-white rounded-md px-3 py-2 focus:border-blue-500 focus:outline-none"
                        >
                          <option value="Entry">Entry Level</option>
                          <option value="Mid">Mid Level</option>
                          <option value="Senior">Senior Level</option>
                          <option value="Lead">Lead</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <Label className="text-gray-300">Salary Range</Label>
                      <Input
                        name="salary_range"
                        value={meta.salary_range}
                        onChange={handleMetaChange}
                        placeholder="e.g., $80,000 - $120,000"
                        className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                  {/* Job Description Upload */}
                  <div className="space-y-2">
                    <Label className="text-gray-300 flex items-center">
                      <FileText className="mr-2 h-4 w-4" />
                      Job Description (Text File Only)
                    </Label>
                    <div
                      className={`border-2 border-dashed rounded-xl p-12 text-center transition-all ${
                        dragActive 
                          ? 'border-purple-500 bg-purple-500/10' 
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
                          Drag and drop your job description here, or{" "}
                          <label className="text-purple-400 hover:text-purple-300 cursor-pointer underline">
                            browse files
                            <input
                              type="file"
                              id="jdFile"
                              name="jd"
                              accept=".txt"
                              onChange={handleFileChange}
                              required
                              className="sr-only"
                            />
                          </label>
                        </p>
                        <p className="text-gray-500">
                          Text files only (.txt), max 5MB
                        </p>
                        <p className="text-gray-600 text-sm">
                          Include job requirements, skills, experience, and responsibilities for best matching results
                        </p>
                        {jdFile && (
                          <div className="flex items-center justify-center space-x-2 mt-4 p-3 bg-green-500/10 rounded-lg">
                            <CheckCircle className="h-5 w-5 text-green-400" />
                            <span className="text-green-400 text-lg">{jdFile.name}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-6">
                    <Button
                      type="submit"
                      disabled={loading || !jdFile || !meta.title.trim() || !meta.company.trim()}
                      className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-4 text-lg font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                          Uploading Job Description...
                        </>
                      ) : (
                        <>
                          <Upload className="mr-2 h-6 w-6" />
                          Upload & Find Candidates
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
                      <div>
                        <p className="font-medium">{message}</p>
                        {message.includes("successfully") && (
                          <div className="mt-3 pt-3 border-t border-green-500/20">
                            <Button
                              onClick={() => navigate("/recruiter-dashboard")}
                              className="bg-green-600 hover:bg-green-700"
                              size="sm"
                            >
                              Go to Dashboard
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Tips Section */}
              <div className="lg:col-span-1">
                <div className="sticky top-8">
                  <div className="p-6 bg-gray-800/30 rounded-xl border border-gray-700">
                    <h3 className="text-xl md:text-2xl font-bold text-white mb-2 flex items-center">
                      <CheckCircle className="mr-2 h-5 w-5 text-green-400" />
                      Tips for better matching
                    </h3>
                    <ul className="text-gray-400 text-sm space-y-2">
                      <li>• Include specific skills and technologies required</li>
                      <li>• Mention years of experience needed</li>
                      <li>• Add educational qualifications</li>
                      <li>• Specify location preferences</li>
                      <li>• Include company culture and benefits</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
