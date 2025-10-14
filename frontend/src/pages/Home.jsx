import React from 'react';
import { useNavigate } from 'react-router-dom';

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen">
      {/* Left yellow introduction area */}
      <div className="relative w-2/3 flex items-center justify-start overflow-hidden">
        {/* Yellow semicircle background */}
        <div className="absolute w-[110%] h-[110%] bg-yellow-300 rounded-full -left-1/2 -top-1/5"></div>
        {/* Text content */}
        <div className="relative z-10 w-full max-w-5xl text-black text-left px-30">
          <h1 className="text-7xl font-bold mb-6">
            Intelligent Academic Advisor
          </h1>
          <p className="text-lg tracking-wide max-w-md">
            Your AI-powered assistant for course planning, academic support, and degree recommendations.
          </p>
        </div>
      </div>

      {/* Right area, vertically centered alignment buttons */}
      <div className="w-1/3 bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-30">
          <button
            onClick={() => navigate('/login')}
            className="px-34 py-6 text-xl tracking-wide font-bold border-2 border-black text-black rounded-full hover:bg-black hover:text-white transition shadow-xl"
          >
            Log in
          </button>
          <button
            onClick={() => navigate('/register')}
            className="px-34 py-6 text-xl tracking-wide font-bold bg-black text-white rounded-full hover:bg-gray-900 transition shadow-xl"
          >
            Register
          </button>
        </div>
      </div>



    </div>
  );
};

export default Home;