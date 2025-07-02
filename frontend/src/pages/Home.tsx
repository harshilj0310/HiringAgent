import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { GraduationCap, Building2, Sparkles, Users, CheckCircle, ArrowRight } from "lucide-react";

export default function Home() {
  const navigate = useNavigate();

  const features = [
    {
      icon: <CheckCircle className="h-6 w-6" />,
      title: "AI-Powered Matching",
      description: "Advanced algorithms analyze resumes and job descriptions for perfect matches"
    },
    {
      icon: <Users className="h-6 w-6" />,
      title: "Smart Shortlisting", 
      description: "Automatically rank candidates based on skills, experience, and requirements"
    },
    {
      icon: <Sparkles className="h-6 w-6" />,
      title: "Seamless Workflow",
      description: "From upload to interview scheduling - all in one integrated platform"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Background Glow Effects */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-gray-400/5 rounded-full blur-3xl"></div>
        </div>

        <div className="relative z-10 px-6 py-20">
          <div className="max-w-6xl mx-auto text-center">
            {/* Logo/Brand */}
            <div className="mb-8 flex flex-col items-center justify-center">
              <img
                src="/logos/hiringant_full_Purple.png"
                alt="hiring ant logo"
                className="h-20 md:h-28 mb-4 drop-shadow-lg"
                style={{ objectFit: 'contain' }}
              />
              <h1 className="text-5xl md:text-7xl font-bold mb-2 gradient-text" style={{ display: 'none' }}>
                hiring ant
              </h1>
              <p className="text-xl md:text-2xl text-gray-400 font-light">
                Intelligent Hiring Platform
              </p>
            </div>

            {/* Main CTA Section */}
            <div className="mb-16">
              <p className="text-lg text-gray-300 mb-12 max-w-2xl mx-auto leading-relaxed">
                Revolutionize your hiring process with AI-powered resume analysis and smart candidate matching. 
                Connect the right talent with the right opportunities.
              </p>

              {/* Role Selection Cards */}
              <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                {/* Job Aspirants Card */}
                <div 
                  onClick={() => navigate("/job-aspirant")}
                  className="group glass-effect rounded-2xl p-8 cursor-pointer glow-hover transition-all duration-300"
                >
                  <div className="flex flex-col items-center text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                      <GraduationCap className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-2xl font-semibold text-white mb-4">For Job Aspirants</h3>
                    <p className="text-gray-400 mb-6 leading-relaxed">
                      Upload your resume and get matched with relevant job opportunities. 
                      Let AI showcase your skills to potential employers.
                    </p>
                    <Button 
                      className="bg-blue-600 hover:bg-blue-700 text-white group-hover:bg-blue-500 transition-all"
                      size="lg"
                    >
                      Upload Resume
                      <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </div>
                </div>

                {/* Recruiters Card */}
                <div 
                  onClick={() => navigate("/recruiter")}
                  className="group glass-effect rounded-2xl p-8 cursor-pointer glow-hover transition-all duration-300"
                >
                  <div className="flex flex-col items-center text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-400 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                      <Building2 className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-2xl font-semibold text-white mb-4">For Recruiters</h3>
                    <p className="text-gray-400 mb-6 leading-relaxed">
                      Post job descriptions and discover the best-matched candidates. 
                      Streamline your recruitment with intelligent filtering.
                    </p>
                    <Button 
                      className="bg-purple-600 hover:bg-purple-700 text-white group-hover:bg-purple-500 transition-all"
                      size="lg"
                    >
                      Post Job
                      <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Features Section */}
            <div className="mb-16">
              <h2 className="text-3xl font-bold text-white mb-12">Why Choose hiring ant?</h2>
              <div className="grid md:grid-cols-3 gap-8">
                {features.map((feature, index) => (
                  <div key={index} className="glass-effect rounded-xl p-6 text-center glow-hover">
                    <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-400 rounded-xl flex items-center justify-center mx-auto mb-4">
                      {feature.icon}
                    </div>
                    <h3 className="text-lg font-semibold text-white mb-3">{feature.title}</h3>
                    <p className="text-gray-400 text-sm leading-relaxed">{feature.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Stats Section */}
            <div className="glass-effect rounded-2xl p-8 mb-16">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                <div className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">99%</div>
                  <div className="text-gray-400 text-sm">Accuracy Rate</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">10x</div>
                  <div className="text-gray-400 text-sm">Faster Screening</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">5000+</div>
                  <div className="text-gray-400 text-sm">Resumes Processed</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">500+</div>
                  <div className="text-gray-400 text-sm">Companies Trust Us</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="relative z-10 border-t border-white/10 py-8">
          <div className="max-w-6xl mx-auto px-6 text-center">
            <p className="text-gray-500 text-sm">
              Made with ❤️ by Avanish | © 2024 hiring ant. All rights reserved.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
