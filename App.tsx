import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Trip, ViewState, Badge, LeaderboardEntry, User } from './types';
import TripCard from './components/TripCard';
import ChatInterface from './components/ChatInterface';
import Translator from './components/Translator';
import PrivateGallery from './components/PrivateGallery';
import GamificationBoard from './components/GamificationBoard';
import TripReviewModal from './components/TripReviewModal';
import GroupsManager from './components/GroupsManager';
import LiveMap from './components/LiveMap';
import { LayoutDashboard, History, MessageSquareText, Plus, Plane, Map as MapIcon, Siren, Phone, Shield, Cross, MapPin, X, ShoppingBag, Utensils, Stethoscope, ArrowRight, UserCircle, Lock, Camera, Shuffle, Search, Calendar, FilterX, Users, Navigation, RefreshCw, KeyRound, UserCheck } from 'lucide-react';
import { generateTripSummary } from './services/geminiService';

// Mock initial data
const MOCK_TRIPS: Trip[] = [
  {
    id: '1',
    destination: 'Udaipur, India',
    date: '2024-01-15',
    duration: '4 days',
    notes: 'Royal vibes at City Palace. The sunset boat ride on Lake Pichola was magical.',
    rating: 5,
    imageUrl: 'https://images.unsplash.com/photo-1595262335104-58577eb0a786?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    review: {
        date: '2024-01-20',
        text: 'One of the best trips ever. The hospitality in Rajasthan is unmatched.',
        tags: ['Heritage', 'Luxury']
    }
  },
  {
    id: '2',
    destination: 'Kyoto, Japan',
    date: '2023-11-10',
    duration: '7 days',
    notes: 'Loved the autumn colors and the ramen at Kyoto station.',
    rating: 5,
    imageUrl: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
  }
];

// Mock Leaderboard
const MOCK_LEADERBOARD: LeaderboardEntry[] = [
    { id: '1', name: 'Rohan (Delhi)', points: 4500, rank: 1, avatar: 'https://i.pravatar.cc/150?u=1' },
    { id: '2', name: 'Sarah (NY)', points: 4200, rank: 2, avatar: 'https://i.pravatar.cc/150?u=2' },
    { id: '3', name: 'Alex Traveler', points: 0, rank: 3, avatar: 'https://i.pravatar.cc/150?u=3', isCurrentUser: true },
    { id: '4', name: 'Priya (Mumbai)', points: 2800, rank: 4, avatar: 'https://i.pravatar.cc/150?u=4' },
    { id: '5', name: 'Kenji (Tokyo)', points: 2100, rank: 5, avatar: 'https://i.pravatar.cc/150?u=5' },
];

const BACKGROUND_IMAGES = [
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80',
  'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80',
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80',
  'https://images.unsplash.com/photo-1548013146-72479199b488?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80',
  'https://images.unsplash.com/photo-1482192505345-5655af888cc4?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80',
  'https://images.unsplash.com/photo-1532517891316-72a08e5c03a7?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80'
];

const App: React.FC = () => {
  // Auth State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authStep, setAuthStep] = useState<'login' | 'signup' | 'otp' | 'profile_update'>('login');
  const [user, setUser] = useState<User>({ name: '', email: '' });
  const [showProfileUpdateModal, setShowProfileUpdateModal] = useState(false);

  // Auth Inputs
  const [loginIdentifier, setLoginIdentifier] = useState(''); // Email or Mobile
  const [signupData, setSignupData] = useState({ name: '', email: '', mobile: '', age: '', gender: '' });
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaChallenge, setCaptchaChallenge] = useState('ABCD');
  const [otpInput, setOtpInput] = useState(['', '', '', '']);
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // App State
  const [view, setView] = useState<ViewState>('dashboard');
  const [trips, setTrips] = useState<Trip[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSosModal, setShowSosModal] = useState(false);
  const [reviewModalTrip, setReviewModalTrip] = useState<Trip | null>(null);
  const [newTrip, setNewTrip] = useState<Partial<Trip>>({});
  const [aiSummary, setAiSummary] = useState<string>('');
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [currentBg, setCurrentBg] = useState(BACKGROUND_IMAGES[0]);
  const [plannerQuery, setPlannerQuery] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilterStart, setDateFilterStart] = useState('');
  const [dateFilterEnd, setDateFilterEnd] = useState('');

  // Initial Setup
  useEffect(() => {
    const randomIndex = Math.floor(Math.random() * BACKGROUND_IMAGES.length);
    setCurrentBg(BACKGROUND_IMAGES[randomIndex]);
    refreshCaptcha();
    
    // Start watching location immediately if possible
    if (navigator.geolocation) {
        const watchId = navigator.geolocation.watchPosition(
            (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            (err) => console.log("Location access denied or error:", err),
            { enableHighAccuracy: true }
        );
        return () => navigator.geolocation.clearWatch(watchId);
    }
  }, []);

  // --- AUTH LOGIC ---

  const refreshCaptcha = () => {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let result = '';
      for (let i = 0; i < 4; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
      setCaptchaChallenge(result);
  };

  const handleSendOtp = () => {
      if (authStep === 'login') {
          if (!loginIdentifier) return alert("Please enter Email or Mobile");
          setGeneratedOtp('1234'); // Mock OTP
          setAuthStep('otp');
      } else if (authStep === 'signup') {
          if (!signupData.name || !signupData.mobile || !signupData.email) return alert("Please fill required fields");
          if (captchaInput.toUpperCase() !== captchaChallenge) {
              alert("Invalid Captcha");
              refreshCaptcha();
              return;
          }
          setGeneratedOtp('1234'); // Mock OTP
          setAuthStep('otp');
      }
  };

  const handleOtpChange = (index: number, value: string) => {
      if (value.length > 1) return;
      const newOtp = [...otpInput];
      newOtp[index] = value;
      setOtpInput(newOtp);
      if (value && index < 3) otpRefs.current[index + 1]?.focus();
  };

  const handleVerifyOtp = () => {
      const enteredOtp = otpInput.join('');
      if (enteredOtp === generatedOtp) {
          // Success
          if (authStep === 'login') { // From Login flow
              // Check if profile exists (mock)
              const existing = localStorage.getItem(`tripdhara_user_${loginIdentifier}`);
              if (existing) {
                  const u = JSON.parse(existing);
                  setUser(u);
                  checkProfileCompleteness(u);
              } else {
                  // New user via login flow -> force profile update
                  setUser({ name: '', email: loginIdentifier.includes('@') ? loginIdentifier : '', mobile: loginIdentifier.includes('@') ? '' : loginIdentifier });
                  setAuthStep('profile_update');
              }
          } else { // From Signup flow
               const newUser: User = { 
                   name: signupData.name, 
                   email: signupData.email, 
                   mobile: signupData.mobile,
                   age: signupData.age,
                   gender: signupData.gender,
                   isProfileComplete: true 
               };
               setUser(newUser);
               localStorage.setItem(`tripdhara_user_${newUser.email || newUser.mobile}`, JSON.stringify(newUser));
               completeLogin(newUser);
          }
      } else {
          alert("Incorrect OTP. Try 1234");
      }
  };

  const checkProfileCompleteness = (u: User) => {
      if (!u.name || !u.age || !u.gender || !u.mobile || !u.email) {
          setAuthStep('profile_update');
      } else {
          completeLogin(u);
      }
  };

  const handleProfileUpdate = () => {
      if (!user.name || !user.age || !user.gender || !user.mobile || !user.email) {
          alert("Please fill all fields to continue.");
          return;
      }
      const updatedUser = { ...user, isProfileComplete: true };
      setUser(updatedUser);
      localStorage.setItem(`tripdhara_user_${user.email || user.mobile}`, JSON.stringify(updatedUser));
      completeLogin(updatedUser);
  };

  const completeLogin = (u: User) => {
      setIsLoggedIn(true);
      setAuthStep('login'); // Reset for next time
      setOtpInput(['', '', '', '']);
      
      // Load trips
      const key = u.email || u.mobile || 'guest';
      const savedTrips = localStorage.getItem(`tripdhara_trips_${key}`);
      if (savedTrips) {
          setTrips(JSON.parse(savedTrips));
      } else if (key.includes('alex')) {
          setTrips(MOCK_TRIPS);
      } else {
          setTrips([]);
      }
  };

  // --- GAMIFICATION & FILTER LOGIC ---
  const pointsPerTrip = 500;
  const pointsPerReview = 100;
  
  const userStats = useMemo(() => {
    const totalTrips = trips.length;
    const reviewedTrips = trips.filter(t => t.review).length;
    const points = (totalTrips * pointsPerTrip) + (reviewedTrips * pointsPerReview);
    
    let level = "Beginner Explorer";
    let nextLevelProgress = 0;
    
    if (points < 1000) { level = "Novice Wanderer"; nextLevelProgress = (points / 1000) * 100; } 
    else if (points < 3000) { level = "Seasoned Traveler"; nextLevelProgress = ((points - 1000) / 2000) * 100; } 
    else if (points < 5000) { level = "Global Nomad"; nextLevelProgress = ((points - 3000) / 2000) * 100; } 
    else { level = "Travel Legend"; nextLevelProgress = 100; }

    const badges: Badge[] = [
        { id: '1', name: 'First Steps', icon: '🚀', description: 'Log your first trip', color: 'bg-blue-100', unlocked: totalTrips >= 1 },
        { id: '2', name: 'Desi Explorer', icon: '🇮🇳', description: 'Visit 3 places in India', color: 'bg-orange-100', unlocked: trips.filter(t => t.destination.includes('India')).length >= 2 },
        { id: '3', name: 'Memory Maker', icon: '✍️', description: 'Write 1 Memory Review', color: 'bg-purple-100', unlocked: reviewedTrips >= 1 },
        { id: '4', name: 'Jetsetter', icon: '✈️', description: 'Take 5 Trips', color: 'bg-green-100', unlocked: totalTrips >= 5 },
        { id: '5', name: 'Vlogger', icon: '🎥', description: 'Upload a video to Vault', color: 'bg-red-100', unlocked: false },
        { id: '6', name: 'Foodie', icon: '🍕', description: 'Mention food', color: 'bg-yellow-100', unlocked: trips.some(t => t.notes.toLowerCase().includes('food')) }
    ];

    return { points, level, nextLevelProgress, badges };
  }, [trips]);

  const leaderboardWithUser = useMemo(() => {
      const updated = MOCK_LEADERBOARD.map(entry => 
          entry.isCurrentUser ? { ...entry, points: userStats.points, name: user.name || 'You' } : entry
      );
      return updated.sort((a, b) => b.points - a.points);
  }, [userStats.points, user.name]);

  const filteredTrips = useMemo(() => {
    return trips.filter(trip => {
      const query = searchQuery.toLowerCase();
      const matchesSearch = trip.destination.toLowerCase().includes(query) || trip.notes.toLowerCase().includes(query);
      let matchesDate = true;
      if (dateFilterStart) matchesDate = matchesDate && new Date(trip.date) >= new Date(dateFilterStart);
      if (dateFilterEnd) matchesDate = matchesDate && new Date(trip.date) <= new Date(dateFilterEnd);
      return matchesSearch && matchesDate;
    });
  }, [trips, searchQuery, dateFilterStart, dateFilterEnd]);

  useEffect(() => {
    if (isLoggedIn && (user.email || user.mobile) && trips.length > 0) {
        localStorage.setItem(`tripdhara_trips_${user.email || user.mobile}`, JSON.stringify(trips));
    }
  }, [trips, isLoggedIn, user]);

  useEffect(() => {
    const fetchSummary = async () => {
      if (isLoggedIn && trips.length > 0) {
        setIsSummarizing(true);
        const summary = await generateTripSummary(trips);
        setAiSummary(summary);
        setIsSummarizing(false);
      } else { setAiSummary(''); }
    };
    fetchSummary();
  }, [isLoggedIn, trips.length]);

  const handleAddTrip = () => {
    if (newTrip.destination && newTrip.date) {
      const trip: Trip = {
        id: Date.now().toString(),
        destination: newTrip.destination,
        date: newTrip.date,
        duration: newTrip.duration || 'Unknown',
        notes: newTrip.notes || '',
        rating: 5,
        imageUrl: `https://picsum.photos/seed/${newTrip.destination}/800/400`
      };
      setTrips([trip, ...trips]);
      setNewTrip({});
      setShowAddModal(false);
    }
  };

  const handleSaveReview = (tripId: string, reviewText: string, rating: number) => {
      setTrips(prev => prev.map(t => t.id === tripId ? { ...t, rating, review: { date: new Date().toISOString().split('T')[0], text: reviewText, tags: [] } } : t));
  };

  const handleQuickSearch = (query: string) => {
    setPlannerQuery(query);
    setView('planner');
  };

  // --- RENDER AUTH SCREEN ---
  if (!isLoggedIn) {
    return (
      <div className="flex h-screen w-full relative overflow-hidden bg-slate-900">
        <div className="absolute inset-0 z-0 opacity-60 transition-opacity duration-1000" style={{ backgroundImage: `url("${currentBg}")`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
        <div className="absolute inset-0 z-10 bg-gradient-to-t from-slate-900 via-slate-900/60 to-slate-900/20" />

        <div className="relative z-20 flex flex-col items-center justify-center w-full h-full px-4 overflow-y-auto py-10">
           {/* Logo */}
           <div className="mb-6 flex items-center gap-3 animate-fade-in-down">
             <div className="bg-brand-500 p-3 rounded-2xl shadow-lg shadow-brand-500/30"><Plane className="text-white w-8 h-8" /></div>
             <div><h1 className="text-4xl font-bold text-white tracking-tight">TRIPधारा</h1><p className="text-brand-200 text-xs tracking-widest uppercase font-semibold mt-1">India to the World</p></div>
           </div>

           <div className="bg-white/10 backdrop-blur-xl border border-white/20 p-8 rounded-3xl w-full max-w-sm shadow-2xl">
              
              {/* LOGIN MODE */}
              {authStep === 'login' && (
                <>
                    <h2 className="text-2xl font-bold text-white mb-2 text-center">Welcome Back</h2>
                    <p className="text-slate-300 text-center mb-6 text-sm">Login with your credentials</p>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-slate-300 uppercase mb-1 ml-1">Email or Mobile Number</label>
                            <input type="text" placeholder="yatri@example.com or 9876543210" value={loginIdentifier} onChange={(e) => setLoginIdentifier(e.target.value)} className="w-full bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:border-brand-500 outline-none" />
                        </div>
                        <button onClick={handleSendOtp} className="w-full bg-brand-500 hover:bg-brand-600 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg mt-2 flex items-center justify-center gap-2">
                           Get OTP <ArrowRight size={18} />
                        </button>
                    </div>
                    <p className="mt-6 text-center text-slate-400 text-sm">New here? <button onClick={() => { setAuthStep('signup'); refreshCaptcha(); }} className="text-brand-400 font-bold hover:underline">Register Now</button></p>
                </>
              )}

              {/* REGISTER MODE */}
              {authStep === 'signup' && (
                  <div className="animate-in slide-in-from-right-4">
                    <h2 className="text-xl font-bold text-white mb-4 text-center">Create Account</h2>
                    <div className="space-y-3">
                        <input type="text" placeholder="Full Name" value={signupData.name} onChange={e => setSignupData({...signupData, name: e.target.value})} className="w-full bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-sm outline-none" />
                        <div className="flex gap-2">
                            <input type="number" placeholder="Age" value={signupData.age} onChange={e => setSignupData({...signupData, age: e.target.value})} className="w-1/3 bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-sm outline-none" />
                            <select value={signupData.gender} onChange={e => setSignupData({...signupData, gender: e.target.value})} className="w-2/3 bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-2.5 text-white text-sm outline-none">
                                <option value="" disabled>Gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        <input type="tel" placeholder="Mobile Number" value={signupData.mobile} onChange={e => setSignupData({...signupData, mobile: e.target.value})} className="w-full bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-sm outline-none" />
                        <input type="email" placeholder="Email Address" value={signupData.email} onChange={e => setSignupData({...signupData, email: e.target.value})} className="w-full bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-sm outline-none" />
                        
                        {/* Captcha */}
                        <div className="flex items-center gap-2 mt-2">
                            <div className="bg-slate-200 text-slate-800 font-mono font-bold text-lg px-4 py-2 rounded-lg tracking-widest select-none line-through decoration-slate-400">
                                {captchaChallenge}
                            </div>
                            <button onClick={refreshCaptcha} className="p-2 text-slate-400 hover:text-white"><RefreshCw size={18} /></button>
                        </div>
                        <input type="text" placeholder="Enter Captcha Code" value={captchaInput} onChange={e => setCaptchaInput(e.target.value)} className="w-full bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-sm outline-none" />

                        <button onClick={handleSendOtp} className="w-full bg-brand-500 hover:bg-brand-600 text-white font-bold py-3 rounded-xl mt-2">Get OTP</button>
                    </div>
                    <button onClick={() => setAuthStep('login')} className="mt-4 w-full text-slate-400 text-sm hover:text-white">Back to Login</button>
                  </div>
              )}

              {/* OTP MODE */}
              {authStep === 'otp' && (
                  <div className="animate-in slide-in-from-right-4 text-center">
                      <div className="bg-brand-500/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border border-brand-500/50">
                          <KeyRound className="text-brand-400" size={32} />
                      </div>
                      <h2 className="text-xl font-bold text-white mb-2">Verify OTP</h2>
                      <p className="text-slate-400 text-sm mb-6">Enter code sent to your mobile (Demo: 1234)</p>
                      
                      <div className="flex justify-center gap-3 mb-6">
                        {otpInput.map((digit, idx) => (
                            <input key={idx} ref={(el) => { otpRefs.current[idx] = el; }} type="text" maxLength={1} value={digit} onChange={(e) => handleOtpChange(idx, e.target.value)} className="w-12 h-14 bg-slate-800 border border-slate-600 rounded-xl text-center text-2xl text-white focus:border-brand-500 outline-none" />
                        ))}
                      </div>
                      
                      <button onClick={handleVerifyOtp} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl shadow-lg shadow-emerald-500/20">Verify & Proceed</button>
                      <button onClick={() => setAuthStep(loginIdentifier ? 'login' : 'signup')} className="mt-4 text-slate-400 text-sm hover:text-white">Cancel</button>
                  </div>
              )}

              {/* PROFILE UPDATE MODE (Mandatory) */}
              {authStep === 'profile_update' && (
                  <div className="animate-in zoom-in-95">
                      <h2 className="text-xl font-bold text-white mb-2 text-center flex items-center justify-center gap-2">
                          <UserCheck className="text-brand-400" /> Update Profile
                      </h2>
                      <p className="text-red-300 text-center mb-4 text-xs bg-red-900/30 p-2 rounded border border-red-900/50">
                          Mandatory: Please complete your profile to access dashboard.
                      </p>
                      <div className="space-y-3">
                        <input type="text" placeholder="Full Name" value={user.name} onChange={e => setUser({...user, name: e.target.value})} className="w-full bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-2.5 text-white text-sm outline-none" />
                        <div className="flex gap-2">
                             <input type="number" placeholder="Age" value={user.age || ''} onChange={e => setUser({...user, age: e.target.value})} className="w-1/3 bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-2.5 text-white text-sm outline-none" />
                             <select value={user.gender || ''} onChange={e => setUser({...user, gender: e.target.value})} className="w-2/3 bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-2.5 text-white text-sm outline-none">
                                <option value="" disabled>Gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                             </select>
                        </div>
                        <input type="tel" placeholder="Mobile" value={user.mobile || ''} onChange={e => setUser({...user, mobile: e.target.value})} className="w-full bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-2.5 text-white text-sm outline-none" />
                        <input type="email" placeholder="Email" value={user.email || ''} onChange={e => setUser({...user, email: e.target.value})} className="w-full bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-2.5 text-white text-sm outline-none" />
                        
                        <button onClick={handleProfileUpdate} className="w-full bg-brand-500 hover:bg-brand-600 text-white font-bold py-3 rounded-xl mt-2">Save & Continue</button>
                      </div>
                  </div>
              )}

           </div>
        </div>
      </div>
    );
  }

  // --- MAIN APP ---
  return (
    <div className="flex h-screen bg-slate-50 text-slate-800 font-sans relative overflow-hidden">
      
      {/* Background Image */}
      <div className="fixed inset-0 z-0 transition-opacity duration-1000" style={{ backgroundImage: `url("${currentBg}")`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
        <div className="absolute inset-0 bg-slate-50/80 backdrop-blur-sm"></div>
      </div>

      {/* Sidebar Navigation */}
      <aside className="w-20 md:w-64 bg-white/90 backdrop-blur-md border-r border-white/20 flex-shrink-0 flex flex-col justify-between z-20 shadow-xl">
        <div>
          <div className="h-20 flex items-center justify-center md:justify-start md:px-6 border-b border-slate-100/50">
            <Plane className="text-brand-600" size={28} />
            <div className="hidden md:block ml-3">
                <span className="font-bold text-xl text-brand-900 tracking-tight block leading-none">TRIPधारा</span>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Travel Assistant</span>
            </div>
          </div>
          
          <nav className="p-4 space-y-2">
            {[
                { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
                { id: 'tracker', icon: Navigation, label: 'Live Map Tracker' },
                { id: 'history', icon: History, label: 'My Trips' },
                { id: 'groups', icon: Users, label: 'Community Groups' },
                { id: 'planner', icon: MessageSquareText, label: 'AI Assistant' },
                { id: 'translator', icon: MapIcon, label: 'Translator' },
                { id: 'gallery', icon: Lock, label: 'Private Vault' },
            ].map(item => (
                <button 
                  key={item.id}
                  onClick={() => setView(item.id as ViewState)}
                  className={`w-full flex items-center justify-center md:justify-start md:px-4 py-3 rounded-xl transition-all ${view === item.id ? 'bg-brand-50 text-brand-600 font-medium' : 'text-slate-500 hover:bg-slate-50'}`}
                >
                  <item.icon size={20} />
                  <span className="hidden md:block ml-3">{item.label}</span>
                </button>
            ))}
          </nav>
        </div>
        
        <div className="p-4 space-y-3 border-t border-slate-100/50">
           <button onClick={() => setShowAddModal(true)} className="w-full flex items-center justify-center md:justify-start md:px-4 py-3 rounded-xl bg-brand-600 text-white hover:bg-brand-700 transition-colors shadow-sm shadow-brand-200">
             <Plus size={20} /><span className="hidden md:block ml-3 font-medium">Add Trip</span>
           </button>
           <button onClick={() => setShowSosModal(true)} className="w-full flex items-center justify-center md:justify-start md:px-4 py-3 rounded-xl bg-red-100 text-red-600 hover:bg-red-200 transition-colors border border-red-200">
             <Siren size={20} className="animate-pulse" /><span className="hidden md:block ml-3 font-bold">SOS Alert</span>
           </button>
           <div className="pt-2 flex items-center justify-center md:justify-start md:px-4 gap-3 cursor-pointer hover:bg-slate-50 p-2 rounded-xl transition-colors" onClick={() => { setIsLoggedIn(false); setView('dashboard'); }}>
              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 uppercase font-bold overflow-hidden">
                {user.avatar ? <img src={user.avatar} className="w-full h-full object-cover"/> : <UserCircle size={20} />}
              </div>
              <div className="hidden md:block overflow-hidden">
                <div className="text-xs font-semibold text-slate-700 truncate">{user.name}</div>
                <div className="text-[10px] text-brand-500 font-medium">Click to Sign Out</div>
              </div>
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8 relative z-10">
        
        <header className="mb-8 flex justify-between items-end">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 drop-shadow-sm">
                    {view === 'dashboard' && 'Travel Dashboard'}
                    {view === 'tracker' && 'Live Location Tracker'}
                    {view === 'history' && 'Trip History & Memories'}
                    {view === 'planner' && 'AI Planner'}
                    {view === 'translator' && 'Language Tools'}
                    {view === 'gallery' && 'Secure Vault'}
                    {view === 'groups' && 'Travel Community'}
                </h1>
                <p className="text-slate-600 font-medium mt-1">
                    {view === 'dashboard' && `Namaste, ${user.name.split(' ')[0]}!`}
                    {view === 'tracker' && 'Track yourself and your team in real-time.'}
                </p>
            </div>
            <button onClick={() => { const i = Math.floor(Math.random() * BACKGROUND_IMAGES.length); setCurrentBg(BACKGROUND_IMAGES[i]); }} className="p-2 bg-white/50 hover:bg-white rounded-full text-slate-500 hover:text-brand-500 transition-colors" title="Shuffle Background"><Shuffle size={20} /></button>
        </header>

        {view === 'dashboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-gradient-to-br from-brand-500/90 to-brand-700/90 backdrop-blur-md rounded-2xl p-6 text-white shadow-lg relative overflow-hidden border border-white/20">
               <div className="relative z-10">
                   <h2 className="text-xl font-bold mb-3 flex items-center gap-2"><MessageSquareText size={20} className="text-brand-200" /> Travel Profile Insights</h2>
                   <div className="text-brand-50 leading-relaxed text-sm md:text-base">
                      {isSummarizing ? <div className="animate-pulse space-y-2"><div className="h-4 bg-white/20 rounded w-3/4"></div><div className="h-4 bg-white/20 rounded w-full"></div></div> : aiSummary || "Add some trips to get a personalized AI summary!"}
                   </div>
                   <button onClick={() => setView('planner')} className="mt-6 bg-white text-brand-600 px-5 py-2 rounded-lg text-sm font-semibold hover:bg-brand-50 transition-colors shadow-sm">Ask Assistant for Details</button>
               </div>
               <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
            </div>

            <div className="lg:col-span-1 row-span-2"><GamificationBoard points={userStats.points} level={userStats.level} nextLevelProgress={userStats.nextLevelProgress} badges={userStats.badges} leaderboard={leaderboardWithUser} /></div>

            {/* MINI MAP WIDGET */}
            <div className="lg:col-span-2">
                 <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2"><Navigation size={18} className="text-brand-500" /> Live Status</h3>
                 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 h-64 overflow-hidden relative group">
                     <LiveMap userLocation={userLocation} />
                     <button onClick={() => setView('tracker')} className="absolute bottom-3 right-3 bg-white text-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg shadow-md hover:bg-brand-50 hover:text-brand-600 transition-colors z-[401]">Expand Map</button>
                 </div>
            </div>

            <div className="lg:col-span-3">
              <h3 className="text-lg font-bold text-slate-800 mb-4">Recent Adventures</h3>
              {trips.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{trips.slice(0, 3).map(trip => <TripCard key={trip.id} trip={trip} onReviewClick={(t) => setReviewModalTrip(t)} />)}</div>
              ) : (
                <div className="text-center py-8 text-slate-500 bg-white/50 rounded-xl border border-dashed border-slate-300"><p>No trips logged yet. Start your journey!</p></div>
              )}
            </div>
          </div>
        )}

        {view === 'tracker' && (
            <div className="h-[calc(100vh-180px)] bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden relative">
                <LiveMap 
                    userLocation={userLocation} 
                    teamMembers={[
                        { name: 'Rohan', email: 'rohan@example.com' }, // Mocks
                        { name: 'Sarah', email: 'sarah@example.com' }
                    ]}
                />
                <div className="absolute top-4 left-4 z-[400] bg-white/90 backdrop-blur p-4 rounded-xl shadow-lg border border-slate-200 max-w-xs">
                    <h3 className="font-bold text-slate-800 mb-2">Active Team</h3>
                    <div className="space-y-2">
                         <div className="flex items-center gap-2 text-sm text-slate-600">
                             <div className="w-2 h-2 rounded-full bg-brand-500 animate-pulse"></div>
                             <span>{user.name} (You)</span>
                         </div>
                         <div className="flex items-center gap-2 text-sm text-slate-600">
                             <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                             <span>Rohan</span>
                         </div>
                         <div className="flex items-center gap-2 text-sm text-slate-600">
                             <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                             <span>Sarah</span>
                         </div>
                    </div>
                </div>
            </div>
        )}

        {view === 'history' && (
          <div className="space-y-6 pb-20">
             <div className="bg-white/80 backdrop-blur-md p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4 items-end">
                <div className="flex-1 w-full">
                    <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block flex items-center gap-1"><Search size={12} /> Search</label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input type="text" placeholder="Destination, notes..." className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg outline-none text-sm shadow-sm" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                    </div>
                </div>
                <button onClick={() => { setSearchQuery(''); setDateFilterStart(''); setDateFilterEnd(''); }} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-sm font-medium transition-colors"><FilterX size={16} /></button>
             </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTrips.map(trip => <TripCard key={trip.id} trip={trip} onReviewClick={(t) => setReviewModalTrip(t)} />)}
                <button onClick={() => setShowAddModal(true)} className="min-h-[300px] border-2 border-dashed border-slate-300 bg-white/50 backdrop-blur-sm rounded-xl flex flex-col items-center justify-center text-slate-500 hover:text-brand-600 hover:border-brand-300 hover:bg-brand-50/50 transition-all group">
                    <div className="p-4 bg-white rounded-full mb-3 shadow-sm group-hover:scale-110 transition-transform"><Plus size={32} /></div><span className="font-medium">Log a new trip</span>
                </button>
            </div>
          </div>
        )}

        {view === 'groups' && <div className="h-[calc(100vh-180px)]"><GroupsManager currentUser={user} /></div>}
        {view === 'planner' && <div className="h-[calc(100vh-180px)]"><ChatInterface trips={trips} initialMessage={plannerQuery} onClearInitialMessage={() => setPlannerQuery(undefined)} /></div>}
        {view === 'translator' && <div className="max-w-2xl mx-auto h-[calc(100vh-180px)]"><Translator /></div>}
        {view === 'gallery' && <div className="h-[calc(100vh-180px)]"><PrivateGallery userId={user.email || user.mobile || 'guest'} /></div>}

      </main>

      {/* Review Modal */}
      {reviewModalTrip && <TripReviewModal trip={reviewModalTrip} onClose={() => setReviewModalTrip(null)} onSave={handleSaveReview} />}

      {/* SOS Modal */}
      {showSosModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-red-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
           <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border-t-8 border-red-500">
             <div className="p-6 bg-red-50 flex justify-between items-center border-b border-red-100"><h3 className="text-2xl font-bold text-red-700 flex items-center gap-2"><Siren className="animate-pulse" /> EMERGENCY SOS</h3><button onClick={() => setShowSosModal(false)} className="p-2 hover:bg-red-200 rounded-full text-red-700 transition-colors"><X size={24} /></button></div>
             <div className="p-8 space-y-6">
               <div className="text-center"><p className="text-slate-600 font-medium mb-1">Your Coordinates</p>{userLocation ? <div className="bg-slate-100 py-2 px-4 rounded-lg inline-flex items-center gap-2 font-mono text-slate-800"><MapPin size={16} className="text-brand-600" />{userLocation.lat.toFixed(6)}, {userLocation.lng.toFixed(6)}</div> : <div className="text-sm text-slate-400 italic">Locating...</div>}</div>
               <div className="grid grid-cols-2 gap-4"><a href="tel:112" className="col-span-2 bg-red-600 hover:bg-red-700 text-white p-4 rounded-xl flex items-center justify-center gap-3 transition-transform hover:scale-[1.02] shadow-lg shadow-red-200"><Phone size={24} /><div className="text-left"><div className="font-bold text-lg">Call 112 / 911</div><div className="text-xs opacity-90">Universal Emergency</div></div></a></div>
             </div>
           </div>
        </div>
      )}

      {/* Add Trip Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden p-6 space-y-4">
              <h3 className="text-xl font-bold text-slate-800">Add New Trip</h3>
              <input type="text" className="w-full p-2 border border-slate-200 rounded-lg outline-none" placeholder="Destination" value={newTrip.destination || ''} onChange={e => setNewTrip({...newTrip, destination: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                  <input type="date" className="w-full p-2 border border-slate-200 rounded-lg outline-none" value={newTrip.date || ''} onChange={e => setNewTrip({...newTrip, date: e.target.value})} />
                  <input type="text" className="w-full p-2 border border-slate-200 rounded-lg outline-none" placeholder="Duration" value={newTrip.duration || ''} onChange={e => setNewTrip({...newTrip, duration: e.target.value})} />
              </div>
              <textarea className="w-full p-2 border border-slate-200 rounded-lg outline-none h-24 resize-none" placeholder="Notes..." value={newTrip.notes || ''} onChange={e => setNewTrip({...newTrip, notes: e.target.value})} />
              <div className="flex justify-end gap-3"><button onClick={() => setShowAddModal(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg">Cancel</button><button onClick={handleAddTrip} disabled={!newTrip.destination} className="px-4 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700">Save</button></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;