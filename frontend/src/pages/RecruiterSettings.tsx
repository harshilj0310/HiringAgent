import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "react-router-dom";
import { 
  ArrowLeft, 
  Settings, 
  Mail, 
  Calendar, 
  CheckCircle, 
  AlertCircle, 
  Loader2,
  Plus,
  X,
  Save,
  MessageSquare,
  FileText,
  Info,
  Copy,
  Eye,
  EyeOff
} from "lucide-react";
import { apiRequest, API_ENDPOINTS } from "@/lib/api";

interface EmailTemplate {
  subject: string;
  body: string;
}

interface RecruiterSettingsData {
  auto_email_enabled: boolean;
  recruiter_email: string;
  recruiter_password: string;
  interview_slots: string[];
  matching_threshold: number;
  email_templates: {
    congratulations: EmailTemplate;
    slot_selection: EmailTemplate;
    confirmation: EmailTemplate;
  };
}

export default function RecruiterSettings() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<RecruiterSettingsData>({
    auto_email_enabled: false,
    recruiter_email: "",
    recruiter_password: "",
    interview_slots: [""],
    matching_threshold: 50,
    email_templates: {
      congratulations: {
        subject: "Congratulations! You've been shortlisted for the position: {job}",
        body: "Dear Candidate,\n\nWe are pleased to inform you that you have been shortlisted for the role \"{job}\" based on your application.\n\nOur team will reach out to you soon regarding the next steps in the process.\n\nBest regards,\nHiring Team"
      },
      slot_selection: {
        subject: "Select Your Interview Slot for: {job}",
        body: "Dear Candidate,\n\nYou have been shortlisted for the \"{job}\" position.\n\nPlease select one of the preferred time slots for your interview using the following link:\n👉 {confirm_link}\n\nThanks,\nHiring Team"
      },
      confirmation: {
        subject: "Interview Confirmed for: {job}",
        body: "Dear Candidate,\n\n✅ Your interview for \"{job}\" is confirmed.\n\n🗓️ Date & Time: {slot}\n\nPlease be ready at the scheduled time.\n\nBest,\nHiring Team"
      }
    }
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [activeTemplate, setActiveTemplate] = useState<'congratulations' | 'slot_selection' | 'confirmation'>('congratulations');
  const [showVariableHelp, setShowVariableHelp] = useState(false);

  // Template variable information
  const templateVariables = {
    congratulations: [
      { variable: '{job}', description: 'The job title/position name' }
    ],
    slot_selection: [
      { variable: '{job}', description: 'The job title/position name' },
      { variable: '{confirm_link}', description: 'Link for candidates to select interview slots' }
    ],
    confirmation: [
      { variable: '{job}', description: 'The job title/position name' },
      { variable: '{slot}', description: 'The confirmed interview date and time' }
    ]
  };

  const templateInfo = {
    congratulations: {
      title: 'Step 1: Congratulations Email',
      description: 'Sent immediately to candidates who score above the threshold',
      icon: <CheckCircle className="h-5 w-5 text-green-400" />,
      color: 'from-green-500/20 to-emerald-500/20'
    },
    slot_selection: {
      title: 'Step 2: Slot Selection Email',
      description: 'Sent automatically if interview slots are configured',
      icon: <Calendar className="h-5 w-5 text-blue-400" />,
      color: 'from-blue-500/20 to-cyan-500/20'
    },
    confirmation: {
      title: 'Step 3: Confirmation Email',
      description: 'Sent when candidate selects their preferred interview slot',
      icon: <Mail className="h-5 w-5 text-purple-400" />,
      color: 'from-purple-500/20 to-pink-500/20'
    }
  };

  // Load settings on component mount
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const data = await apiRequest(API_ENDPOINTS.GET_RECRUITER_SETTINGS);
      setSettings(data);
    } catch (error) {
      console.error('Failed to load settings:', error);
      setMessage("Failed to load settings. Using defaults.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAutoEmail = (checked: boolean) => {
    setSettings(prev => ({ ...prev, auto_email_enabled: checked }));
  };

  const handleEmailChange = (email: string) => {
    setSettings(prev => ({ ...prev, recruiter_email: email }));
  };

  const handlePasswordChange = (password: string) => {
    setSettings(prev => ({ ...prev, recruiter_password: password }));
  };

  const handleSlotChange = (index: number, value: string) => {
    setSettings(prev => ({
      ...prev,
      interview_slots: prev.interview_slots.map((slot, i) => 
        i === index ? value : slot
      )
    }));
  };

  const addSlot = () => {
    setSettings(prev => ({
      ...prev,
      interview_slots: [...prev.interview_slots, ""]
    }));
  };

  const removeSlot = (index: number) => {
    if (settings.interview_slots.length > 1) {
      setSettings(prev => ({
        ...prev,
        interview_slots: prev.interview_slots.filter((_, i) => i !== index)
      }));
    }
  };

  const handleThresholdChange = (threshold: number) => {
    setSettings(prev => ({ ...prev, matching_threshold: threshold }));
  };

  const handleEmailTemplateChange = (type: 'congratulations' | 'slot_selection' | 'confirmation', field: 'subject' | 'body', value: string) => {
    setSettings(prev => ({
      ...prev,
      email_templates: {
        ...prev.email_templates,
        [type]: {
          ...prev.email_templates[type],
          [field]: value
        }
      }
    }));
  };

  const copyVariableToClipboard = (variable: string) => {
    navigator.clipboard.writeText(variable);
    setMessage(`Copied ${variable} to clipboard!`);
    setTimeout(() => setMessage(""), 2000);
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage("");

    // Validate required fields
    if (!settings.recruiter_email.trim()) {
      setMessage("Please enter your recruiter email address.");
      setSaving(false);
      return;
    }

    if (!settings.recruiter_password.trim()) {
      setMessage("Please enter your email password.");
      setSaving(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append('auto_email_enabled', settings.auto_email_enabled.toString());
      formData.append('recruiter_email', settings.recruiter_email);
      formData.append('recruiter_password', settings.recruiter_password);
      formData.append('matching_threshold', settings.matching_threshold.toString());
      
      // Add interview slots
      settings.interview_slots.forEach((slot, index) => {
        formData.append(`interview_slot_${index}`, slot);
      });

      // Add email templates
      formData.append('congratulations_subject', settings.email_templates.congratulations.subject);
      formData.append('congratulations_body', settings.email_templates.congratulations.body);
      formData.append('slot_selection_subject', settings.email_templates.slot_selection.subject);
      formData.append('slot_selection_body', settings.email_templates.slot_selection.body);
      formData.append('confirmation_subject', settings.email_templates.confirmation.subject);
      formData.append('confirmation_body', settings.email_templates.confirmation.body);

      await apiRequest(API_ENDPOINTS.SAVE_RECRUITER_SETTINGS, {
        method: 'POST',
        body: formData
      });

      setMessage("Settings saved successfully!");
      setTimeout(() => setMessage(""), 3000);
    } catch (error: any) {
      setMessage(error.message || "Failed to save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px]"></div>
        <div className="absolute top-20 left-20 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-white/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="relative z-10 min-h-screen">
        {/* Header */}
        <div className="bg-white/5 backdrop-blur-xl border-b border-white/10 sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <Button
                  variant="ghost"
                  onClick={() => navigate("/recruiter-dashboard")}
                  className="text-gray-300 hover:text-white hover:bg-white/10 transition-all duration-200 rounded-xl"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Dashboard
                </Button>
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-xl">
                    <Settings className="h-6 w-6 text-blue-400" />
                  </div>
                  <h1 className="text-2xl font-bold text-white">Recruiter Settings</h1>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-6 py-8">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
              <span className="ml-3 text-white">Loading settings...</span>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Matching Threshold Settings */}
              <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-8 border border-white/10 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-white mb-2 flex items-center">
                      <Settings className="mr-3 h-6 w-6 text-purple-400" />
                      Matching Threshold
                    </h2>
                    <p className="text-gray-400">
                      Set the minimum score required for candidates to be considered a match
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl font-bold text-white">{settings.matching_threshold}%</span>
                    <p className="text-gray-400 text-sm">Current Threshold</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label className="text-gray-300 text-lg mb-3 block">
                      Minimum Match Score (0-100%)
                    </Label>
                    <div className="flex items-center space-x-4">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={settings.matching_threshold}
                        onChange={(e) => handleThresholdChange(parseInt(e.target.value))}
                        className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                        style={{
                          background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${settings.matching_threshold}%, #374151 ${settings.matching_threshold}%, #374151 100%)`
                        }}
                      />
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={settings.matching_threshold}
                        onChange={(e) => handleThresholdChange(parseInt(e.target.value) || 0)}
                        className="w-20 bg-gray-800/50 border-gray-600 text-white text-center"
                      />
                    </div>
                    <div className="flex justify-between text-sm text-gray-500 mt-2">
                      <span>0% (All candidates)</span>
                      <span>100% (Perfect match only)</span>
                    </div>
                    <p className="text-gray-500 text-sm mt-3">
                      Only candidates scoring {settings.matching_threshold}% or higher will be considered for emails and interviews
                    </p>
                  </div>
                </div>
              </div>

              {/* Auto-Email Settings */}
              <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-8 border border-white/10 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-white mb-2 flex items-center">
                      <Mail className="mr-3 h-6 w-6 text-blue-400" />
                      Email Configuration
                    </h2>
                    <p className="text-gray-400">
                      Configure your email credentials and auto-email settings for candidate communications
                    </p>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Label className="text-gray-300 text-sm">Auto-Email</Label>
                    <Switch
                      checked={settings.auto_email_enabled}
                      onCheckedChange={handleToggleAutoEmail}
                    />
                  </div>
                </div>

                {/* Recruiter Email - Always Required */}
                <div className="space-y-6 pt-6 border-t border-white/10">
                  <div>
                    <Label className="text-gray-300 text-lg mb-3 block">
                      Recruiter Email Address
                    </Label>
                    <Input
                      type="email"
                      value={settings.recruiter_email}
                      onChange={(e) => handleEmailChange(e.target.value)}
                      placeholder="recruiter@company.com"
                      className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-400 text-lg py-3"
                      required
                    />
                    <p className="text-gray-500 text-sm mt-2">
                      This email will be used as the sender for all candidate communications
                    </p>
                  </div>

                  {/* Recruiter Email Password - Always Required */}
                  <div>
                    <Label className="text-gray-300 text-lg mb-3 block">
                      Email Password / App Password
                    </Label>
                    <Input
                      type="password"
                      value={settings.recruiter_password}
                      onChange={(e) => handlePasswordChange(e.target.value)}
                      placeholder="Enter your email password or app password"
                      className="bg-gray-800/50 border-gray-600 text-white placeholder-gray-400 text-lg py-3"
                      required
                    />
                    <p className="text-gray-500 text-sm mt-2">
                      For Gmail, use an App Password. For other providers, use your email password.
                    </p>
                  </div>
                </div>

                {settings.auto_email_enabled && (
                  <div className="space-y-6 pt-6 border-t border-white/10">
                    <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 mb-4">
                      <p className="text-green-400 text-sm">
                        ✅ Auto-Email is enabled. Configure interview slots below for automatic slot selection emails.
                      </p>
                    </div>

                    {/* Interview Slots */}
                    <div>
                      <Label className="text-gray-300 text-lg mb-3 block">
                        Available Interview Slots
                      </Label>
                      <div className="space-y-3">
                        {settings.interview_slots.map((slot, index) => (
                          <div key={index} className="flex items-center space-x-3">
                            <Input
                              type="datetime-local"
                              value={slot}
                              onChange={(e) => handleSlotChange(index, e.target.value)}
                              className="bg-gray-800/50 border-gray-600 text-white flex-1"
                              min={new Date().toISOString().split('T')[0]}
                            />
                            {settings.interview_slots.length > 1 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeSlot(index)}
                                className="text-red-400 hover:text-red-300 hover:bg-red-500/10 p-2"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                        <Button
                          type="button"
                          onClick={addSlot}
                          className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white shadow-lg transition-all duration-200 rounded-xl flex items-center group"
                        >
                          <Plus className="mr-2 h-4 w-4 text-white" />
                          Add Another Slot
                        </Button>
                      </div>
                      <p className="text-gray-500 text-sm mt-2">
                        Add multiple time slots for candidates to choose from
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Email Templates */}
              <div className="bg-gradient-to-br from-white/5 to-white/3 rounded-2xl p-8 border border-white/10 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-white mb-2 flex items-center">
                      <MessageSquare className="mr-3 h-6 w-6 text-purple-400" />
                      Email Templates
                    </h2>
                    <p className="text-gray-400">
                      Customize the 3-step email flow: Congratulations → Slot Selection → Confirmation
                    </p>
                  </div>
                  <Button
                    onClick={() => setShowVariableHelp(!showVariableHelp)}
                    className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white shadow-lg transition-all duration-200 rounded-xl flex items-center group"
                  >
                    {showVariableHelp ? <EyeOff className="mr-2 h-4 w-4 text-white" /> : <Eye className="mr-2 h-4 w-4 text-white" />}
                    {showVariableHelp ? 'Hide' : 'Show'} Variable Help
                  </Button>
                </div>

                {/* Template Navigation */}
                <div className="flex flex-wrap gap-2 mb-6">
                  {Object.entries(templateInfo).map(([key, info]) => (
                    <Button
                      key={key}
                      onClick={() => setActiveTemplate(key as any)}
                      className={`${
                        activeTemplate === key
                          ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white"
                          : "bg-gradient-to-r from-gray-700 to-gray-900 text-white hover:from-blue-700 hover:to-purple-700"
                      } shadow-lg transition-all duration-200 rounded-xl flex items-center group`}
                    >
                      {info.icon}
                      <span className="ml-2">{info.title}</span>
                    </Button>
                  ))}
                </div>

                {/* Variable Help Panel */}
                {showVariableHelp && (
                  <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-xl p-6 mb-6 border border-blue-500/20">
                    <h3 className="text-lg font-bold text-white mb-4 flex items-center">
                      <Info className="mr-2 h-5 w-5 text-blue-400" />
                      Available Variables for {templateInfo[activeTemplate].title}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {templateVariables[activeTemplate].map((variable, index) => (
                        <div key={index} className="bg-gray-800/50 rounded-lg p-4 border border-white/10">
                          <div className="flex items-center justify-between mb-2">
                            <code className="text-green-400 font-mono text-sm bg-gray-900/50 px-2 py-1 rounded">
                              {variable.variable}
                            </code>
                                                          <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyVariableToClipboard(variable.variable)}
                                className="text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 p-1"
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                          </div>
                          <p className="text-gray-400 text-sm">{variable.description}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
                      <p className="text-yellow-400 text-sm">
                        <strong>💡 Tip:</strong> Click the copy button next to any variable to copy it to your clipboard, then paste it into your email templates.
                      </p>
                    </div>
                  </div>
                )}

                {/* Active Template Editor */}
                <div className={`bg-gradient-to-r ${templateInfo[activeTemplate].color} rounded-xl p-6 border border-white/10`}>
                  <div className="flex items-center mb-4">
                    {templateInfo[activeTemplate].icon}
                    <div className="ml-3">
                      <h3 className="text-xl font-bold text-white">{templateInfo[activeTemplate].title}</h3>
                      <p className="text-gray-400">{templateInfo[activeTemplate].description}</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {/* Subject Field */}
                    <div>
                      <Label className="text-gray-300 text-sm mb-3 block font-medium">
                        Email Subject Line
                      </Label>
                      <Input
                        type="text"
                        value={settings.email_templates[activeTemplate].subject}
                        onChange={(e) => handleEmailTemplateChange(activeTemplate, 'subject', e.target.value)}
                        placeholder={`Enter subject for ${templateInfo[activeTemplate].title.toLowerCase()}`}
                        className="bg-gray-800/50 border-gray-600 text-white text-base py-3 placeholder-gray-500"
                      />
                    </div>

                    {/* Body Field */}
                    <div>
                      <Label className="text-gray-300 text-sm mb-3 block font-medium">
                        Email Body Content
                      </Label>
                      <Textarea
                        value={settings.email_templates[activeTemplate].body}
                        onChange={(e) => handleEmailTemplateChange(activeTemplate, 'body', e.target.value)}
                        placeholder={`Enter email body for ${templateInfo[activeTemplate].title.toLowerCase()}`}
                        className="bg-gray-800/50 border-gray-600 text-white text-base py-3 placeholder-gray-500 min-h-[200px] resize-y"
                        rows={10}
                      />
                      <p className="text-gray-500 text-sm mt-2">
                        Use the variables shown above to personalize your emails. The system will automatically replace them with actual values when sending.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Save Button */}
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  {message && (
                    <div className={`p-4 rounded-xl border ${
                      message.includes("successfully") || message.includes("Copied")
                        ? "bg-green-500/10 border-green-500/20 text-green-400" 
                        : "bg-red-500/10 border-red-500/20 text-red-400"
                    }`}>
                      <div className="flex items-center">
                        {message.includes("successfully") || message.includes("Copied") ? (
                          <CheckCircle className="mr-2 h-5 w-5" />
                        ) : (
                          <AlertCircle className="mr-2 h-5 w-5" />
                        )}
                        <p className="font-medium">{message}</p>
                      </div>
                    </div>
                  )}
                </div>
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg transition-all duration-200 px-8 py-3 text-lg hover:shadow-blue-500/25 ml-4"
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-5 w-5" />
                      Save Settings
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 