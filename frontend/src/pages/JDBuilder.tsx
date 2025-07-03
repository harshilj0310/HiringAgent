import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save, Copy, CheckCircle, Loader2, FileText, Building2 } from "lucide-react";
import { apiRequest, API_ENDPOINTS } from "@/lib/api";
import JoditEditor from "jodit-react";

export default function JDBuilder() {
  const navigate = useNavigate();
  const [jdData, setJdData] = useState({
    title: "",
    company: "",
    location: "",
    job_type: "Full-time",
    experience_level: "Entry",
    salary_range: "",
  });
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [generatedUrl, setGeneratedUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const editor = useRef(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setJdData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !jdData.title.trim() || !jdData.company.trim()) {
      setMessage("Please fill all required fields");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      // Create a text file from the content
      const blob = new Blob([content], { type: 'text/plain' });
      const file = new File([blob], `${jdData.title || 'job-description'}.txt`, { type: 'text/plain' });

      const formData = new FormData();
      formData.append('jd', file);
      formData.append('content', content);
      formData.append('title', jdData.title);
      formData.append('company', jdData.company);
      formData.append('location', jdData.location);
      formData.append('job_type', jdData.job_type);
      formData.append('experience_level', jdData.experience_level);
      formData.append('salary_range', jdData.salary_range);

      const response = await apiRequest(API_ENDPOINTS.UPLOAD_JD, {
        method: "POST",
        body: formData,
      });

      setMessage("Job Description created successfully!");
      // Generate the unique URL
      const baseUrl = window.location.origin;
      const uniqueUrl = `${baseUrl}/job-aspirant/${response.jd_id}`;
      setGeneratedUrl(uniqueUrl);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create job description. Please try again.';
      setMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(generatedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-20 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={() => navigate("/recruiter-dashboard")}
                className="text-gray-400 hover:text-white hover:bg-white/10 transition-all duration-200"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Dashboard
              </Button>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-500/20 rounded-lg">
                  <FileText className="h-6 w-6 text-purple-400" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">JD Builder</h1>
                  <p className="text-gray-400 text-sm">Create and publish job descriptions</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* JD Builder Form */}
            <div className="lg:col-span-2">
              <div className="glass-effect rounded-xl p-6 border border-white/10">
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Basic Information */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-white flex items-center">
                      <Building2 className="mr-2 h-5 w-5 text-blue-400" />
                      Job Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-gray-300">Job Title *</Label>
                        <Input
                          name="title"
                          value={jdData.title}
                          onChange={handleInputChange}
                          placeholder="e.g., Senior Software Engineer"
                          required
                          className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <Label className="text-gray-300">Company Name *</Label>
                        <Input
                          name="company"
                          value={jdData.company}
                          onChange={handleInputChange}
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
                          value={jdData.location}
                          onChange={handleInputChange}
                          placeholder="e.g., Remote, New York"
                          className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <Label className="text-gray-300">Job Type</Label>
                        <select
                          name="job_type"
                          value={jdData.job_type}
                          onChange={handleInputChange}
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
                          value={jdData.experience_level}
                          onChange={handleInputChange}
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
                        value={jdData.salary_range}
                        onChange={handleInputChange}
                        placeholder="e.g., $80,000 - $120,000"
                        className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                  {/* Job Description Editor */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-white flex items-center">
                      <FileText className="mr-2 h-5 w-5 text-green-400" />
                      Job Description *
                    </h3>
                    <div className="border border-gray-600 rounded-lg overflow-hidden">
                      <JoditEditor
                        ref={editor}
                        value={content}
                        onBlur={value => setContent(value || "")}
                        config={{
                          theme: "dark",
                          toolbar: true,
                          spellcheck: true,
                          language: "en",
                          height: 400,
                          placeholder: "Write your job description here...",
                          buttons: [
                            'source', '|',
                            'bold', 'italic', 'underline', 'strikethrough', '|',
                            'font', 'fontsize', 'brush', 'paragraph', '|',
                            'align', '|',
                            'ul', 'ol', '|',
                            'table', 'link', '|',
                            'undo', 'redo', '|',
                            'hr', 'eraser', 'copyformat', '|',
                            'fullsize'
                          ],
                          style: {
                            background: '#1f2937',
                            color: '#ffffff'
                          },
                        }}
                      />
                    </div>
                  </div>
                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={
                      loading ||
                      !jdData.title.trim() ||
                      !jdData.company.trim()
                    }
                    className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-3 text-lg font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Creating Job Description...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-5 w-5" />
                        Create & Generate URL
                      </>
                    )}
                  </Button>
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
                        <FileText className="mr-2 h-5 w-5" />
                      )}
                      <p className="font-medium">{message}</p>
                    </div>
                  </div>
                )}
                {/* Generated URL */}
                {generatedUrl && (
                  <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                    <h4 className="text-blue-400 font-semibold mb-2">Generated URL:</h4>
                    <div className="flex items-center space-x-2">
                      <Input
                        value={generatedUrl}
                        readOnly
                        className="bg-gray-800/50 border-gray-600 text-white"
                      />
                      <Button
                        onClick={copyToClipboard}
                        variant="outline"
                        size="sm"
                        className="border-blue-500 text-blue-400 hover:bg-blue-500/10"
                      >
                        {copied ? (
                          <CheckCircle className="h-4 w-4" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <p className="text-blue-300 text-sm mt-2">
                      Share this URL with job aspirants to apply for this position
                    </p>
                  </div>
                )}
              </div>
            </div>
            {/* Tips Section */}
            <div className="lg:col-span-1">
              <div className="sticky top-8">
                <div className="glass-effect rounded-xl p-6 border border-white/10">
                  <h3 className="text-white font-semibold mb-4 flex items-center">
                    <CheckCircle className="mr-2 h-5 w-5 text-green-400" />
                    Tips for better JD
                  </h3>
                  <ul className="text-gray-400 text-sm space-y-3">
                    <li className="flex items-start">
                      <span className="text-blue-400 mr-2">•</span>
                      Be specific about required skills and technologies
                    </li>
                    <li className="flex items-start">
                      <span className="text-blue-400 mr-2">•</span>
                      Include clear responsibilities and expectations
                    </li>
                    <li className="flex items-start">
                      <span className="text-blue-400 mr-2">•</span>
                      Mention company culture and benefits
                    </li>
                    <li className="flex items-start">
                      <span className="text-blue-400 mr-2">•</span>
                      Specify required experience level clearly
                    </li>
                    <li className="flex items-start">
                      <span className="text-blue-400 mr-2">•</span>
                      Include application process and timeline
                    </li>
                    <li className="flex items-start">
                      <span className="text-blue-400 mr-2">•</span>
                      Add contact information for questions
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 