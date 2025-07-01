import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { Upload, FileText, Building2, ArrowLeft, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { apiRequest, API_ENDPOINTS } from "@/lib/api";

export default function RecruiterForm() {
  const navigate = useNavigate();
  const [jdFile, setJdFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [dragActive, setDragActive] = useState(false);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!jdFile) {
      setMessage("Please select a job description file.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append('jd', jdFile);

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
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-20 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl"></div>
      </div>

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
                <Button
                  variant="outline"
                  onClick={() => navigate("/recruiter-dashboard")}
                  className="border-gray-600 text-gray-300 hover:bg-gray-700"
                >
                  Go to Dashboard
                </Button>
                <div className="flex items-center space-x-2">
                  <Building2 className="h-5 w-5 text-purple-400" />
                  <span className="text-gray-400 text-sm">Employer Portal</span>
                </div>
              </div>
            </div>
            
            <div className="mt-6 text-center">
              <h2 className="text-3xl font-bold text-white mb-2">Upload Job Description</h2>
              <p className="text-gray-400">Find the perfect candidates with AI-powered matching</p>
            </div>
          </div>

          {/* Main Content */}
          <div className="glass-effect rounded-b-2xl p-8">
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Form Section */}
              <div className="lg:col-span-2">
                <form onSubmit={handleSubmit} className="space-y-8">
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
                      disabled={loading || !jdFile}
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
                    <h3 className="text-white font-semibold mb-3 flex items-center">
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
