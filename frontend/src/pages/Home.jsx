import React from 'react';
import { useNavigate } from 'react-router-dom';
import AnimatedBackground from '../components/AnimatedBackground';

const Home = () => {
  const navigate = useNavigate();

  return (
    <>
      <AnimatedBackground />
      <div className="relative flex min-h-screen overflow-hidden">
        <div className="sunrise-orb sunrise-orb--left w-[640px] h-[640px] -left-40 -top-48"></div>
        <div className="sunrise-orb sunrise-orb--right w-[540px] h-[540px] right-[-160px] top-[20%]"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-yellow-200/25 via-transparent to-white pointer-events-none"></div>

        <div className="relative flex flex-1 flex-col lg:flex-row">
          <div className="flex-1 flex items-center justify-center px-10 lg:px-20 py-16">
            <div className="max-w-2xl text-left text-slate-900">
              <p className="uppercase tracking-[0.35em] text-xs md:text-sm text-slate-600/80 mb-6">
                IAA PLATFORM
              </p>
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold leading-tight">
                Intelligent <span className="neon-underline">Academic</span> Advisor
              </h1>
              <p className="mt-6 text-base md:text-lg text-slate-600 max-w-xl">
                AI-powered academic advising that helps you stay ahead with smarter course planning, timely support, and personalised degree guidance.
                Every decision becomes clearer and more confident.
              </p>
              <div className="mt-12 flex flex-col sm:flex-row gap-4 sm:gap-6">
                <button
                  onClick={() => navigate('/login')}
                  className="group px-8 py-3 text-base md:text-lg font-semibold rounded-full border border-slate-900/20 bg-white/70 backdrop-blur transition-all duration-200 hover:border-slate-900/60 hover:shadow-[0_12px_30px_-18px_rgba(17,24,39,0.65)]"
                >
                  Log in
                </button>
                <button
                  onClick={() => navigate('/register')}
                  className="px-8 py-3 text-base md:text-lg font-semibold rounded-full bg-gradient-to-r from-slate-900 via-slate-800 to-black text-white shadow-[0_18px_40px_-20px_rgba(17,24,39,0.85)] hover:shadow-[0_22px_44px_-18px_rgba(17,24,39,0.75)] transition-all duration-200"
                >
                  Register
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center px-8 lg:px-16 pb-16 lg:pb-0">
            <div className="surface-gradient rounded-3xl px-10 py-14 w-full max-w-lg text-left text-slate-800">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-500 mb-4">
                Smart Student Journey
              </p>
              <ul className="space-y-5 text-base leading-relaxed text-slate-600">
                <li className="flex items-start gap-3">
                  <span className="mt-1 inline-block h-2.5 w-2.5 rounded-full bg-yellow-400 shadow-[0_0_10px_rgba(251,191,36,0.8)]"></span>
                  AI-driven course recommendations with instant clash detection keep your study rhythm on track.
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-1 inline-block h-2.5 w-2.5 rounded-full bg-yellow-300 shadow-[0_0_12px_rgba(250,204,21,0.7)]"></span>
                  Real-time degree progress visibility makes your path to graduation precise and manageable.
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-1 inline-block h-2.5 w-2.5 rounded-full bg-yellow-500 shadow-[0_0_12px_rgba(234,179,8,0.6)]"></span>
                  Chat with an academic assistant for tailored advice and the latest course insights.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Home;
