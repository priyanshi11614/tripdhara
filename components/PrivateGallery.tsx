import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Lock, Unlock, Plus, Image as ImageIcon, Film, X, Trash2, ShieldCheck, Edit2, Check, KeyRound, RefreshCw, ArrowLeft, Cloud, CloudOff, Folder, FolderOpen, Grid, Layout, Search, Share2, Sliders, Scissors, List, Grid3X3, RotateCcw, Copy, UserPlus, Play, Pause, Users, ChevronDown, CheckCircle2 } from 'lucide-react';
import { Group } from '../types';

interface PrivateGalleryProps {
    userId: string;
}

interface ImageFilters {
  brightness: number;
  contrast: number;
  saturate: number;
  sepia: number;
  grayscale: number;
}

interface VideoTrim {
  start: number;
  end: number;
}

interface GalleryItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  date: string;
  caption?: string;
  album?: string;
  width?: number;
  height?: number;
  filters?: ImageFilters;
  trim?: VideoTrim;
  uploadedBy?: string; // Track who uploaded in groups
}

const DEFAULT_FILTERS: ImageFilters = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  sepia: 0,
  grayscale: 0
};

const MOCK_GALLERY: GalleryItem[] = [
  {
    id: '1',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1506929562872-bb421503ef21?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&h=800&q=80',
    date: '2023-11-12',
    caption: 'Private beach in Maldives',
    album: 'Trips'
  },
  {
    id: '2',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1504150558240-0b4fd8946624?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600&q=80',
    date: '2023-08-20',
    caption: 'Secret camping spot',
    album: 'Favorites'
  },
  {
    id: '3',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&h=400&q=80',
    date: '2022-05-15',
    caption: 'Mountain hike view',
    album: 'Trips'
  },
  {
    id: '4',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&h=900&q=80',
    date: '2023-12-01',
    caption: 'Cinque Terre Streets',
    album: 'Trips'
  },
  {
    id: '5',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&h=600&q=80',
    date: '2024-01-10',
    caption: 'Venice Canal',
    album: 'Favorites'
  }
];

const PrivateGallery: React.FC<PrivateGalleryProps> = ({ userId }) => {
  // Vault Selection State
  const [currentVaultId, setCurrentVaultId] = useState<string>('personal'); // 'personal' or groupId
  const [userGroups, setUserGroups] = useState<Group[]>([]);
  const [isVaultSelectorOpen, setIsVaultSelectorOpen] = useState(false);

  const userPinKey = `tripdhara_pin_${userId}`;
  
  // Dynamic Storage Key based on selected vault
  const storageKey = useMemo(() => {
      return currentVaultId === 'personal' 
        ? `tripdhara_gallery_${userId}` 
        : `tripdhara_group_gallery_${currentVaultId}`;
  }, [currentVaultId, userId]);

  // Auth State
  const [isLocked, setIsLocked] = useState(true);
  const [currentPin, setCurrentPin] = useState('1234');
  const [pin, setPin] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  
  // Data State
  const [items, setItems] = useState<GalleryItem[]>([]);
  
  // View State
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const [activeAlbum, setActiveAlbum] = useState<string>('All');
  const [isSyncing, setIsSyncing] = useState(false);
  const [layoutMode, setLayoutMode] = useState<'masonry' | 'grid' | 'list'>('masonry');
  const [searchQuery, setSearchQuery] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  
  // Reset PIN State
  const [resetMode, setResetMode] = useState<'none' | 'verify' | 'new-pin'>('none');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [newPin, setNewPin] = useState(['', '', '', '']);
  const [resetMessage, setResetMessage] = useState('');
  
  // Editing State
  const [editorMode, setEditorMode] = useState<'none' | 'caption' | 'filter' | 'trim'>('none');
  const [editCaption, setEditCaption] = useState('');
  const [editFilters, setEditFilters] = useState<ImageFilters>(DEFAULT_FILTERS);
  const [editTrim, setEditTrim] = useState<VideoTrim>({ start: 0, end: 0 });
  const [videoDuration, setVideoDuration] = useState(0);
  
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const newPinInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const RECOVERY_KEY = 'travel123';

  // --- Persistence Effects ---
  
  // 1. Load User Groups on Mount (to populate Vault Selector)
  useEffect(() => {
      const savedGroups = localStorage.getItem('tripdhara_groups_global');
      if (savedGroups) {
          try {
              const parsed: Group[] = JSON.parse(savedGroups);
              // Filter groups where current user is a member
              const myGroups = parsed.filter(g => g.members.some(m => m.email === userId));
              setUserGroups(myGroups);
          } catch (e) {
              console.error("Failed to load groups", e);
          }
      }
  }, [userId]);

  // 2. Load PIN (User specific)
  useEffect(() => {
      const savedPin = localStorage.getItem(userPinKey);
      if (savedPin) setCurrentPin(savedPin);
      else setCurrentPin('1234'); // Default
      
      // Reset Lock state on user change
      setIsLocked(true);
      setPin(['', '', '', '']);
      setCurrentVaultId('personal'); // Always start at personal
  }, [userId, userPinKey]);

  // 3. Load Items (Depens on storageKey which depends on currentVaultId)
  useEffect(() => {
      try {
          const savedItems = localStorage.getItem(storageKey);
          if (savedItems) {
              setItems(JSON.parse(savedItems));
          } else {
              // Only load mocks for the demo user "Alex" in PERSONAL vault
              if (userId === 'alex@example.com' && currentVaultId === 'personal') {
                  setItems(MOCK_GALLERY);
              } else {
                  setItems([]);
              }
          }
      } catch (e) {
          setItems([]);
      }
      
      // Reset view state when vault changes
      setActiveAlbum('All');
      setSelectedItem(null);
  }, [storageKey, userId, currentVaultId]);

  // 4. Save items when changed
  useEffect(() => {
    // Avoid overwriting initial load or empty states improperly
    // We only save if we have items OR if it's not the initial mock load
    if (items.length > 0 || (currentVaultId !== 'personal' || userId !== 'alex@example.com')) {
        localStorage.setItem(storageKey, JSON.stringify(items));
        
        // Simulate Sync
        setIsSyncing(true);
        const timer = setTimeout(() => setIsSyncing(false), 2000);
        return () => clearTimeout(timer);
    }
  }, [items, storageKey, userId, currentVaultId]);

  // Save PIN when changed
  useEffect(() => {
      localStorage.setItem(userPinKey, currentPin);
  }, [currentPin, userPinKey]);

  // Close dropdown on click outside
  useEffect(() => {
      function handleClickOutside(event: MouseEvent) {
          if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
              setIsVaultSelectorOpen(false);
          }
      }
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownRef]);


  // --- Computed ---
  const albums = useMemo(() => {
    const allAlbums = items.map(i => i.album || 'Uncategorized');
    return ['All', ...Array.from(new Set(allAlbums))];
  }, [items]);

  const filteredItems = useMemo(() => {
    let result = items;
    if (activeAlbum !== 'All') {
        result = result.filter(i => (i.album || 'Uncategorized') === activeAlbum);
    }
    if (searchQuery) {
        const lowerQuery = searchQuery.toLowerCase();
        result = result.filter(i => 
            (i.caption || '').toLowerCase().includes(lowerQuery) ||
            (i.date || '').includes(lowerQuery) ||
            (i.album || '').toLowerCase().includes(lowerQuery) ||
            (i.uploadedBy || '').toLowerCase().includes(lowerQuery)
        );
    }
    return result;
  }, [items, activeAlbum, searchQuery]);

  const currentVaultName = useMemo(() => {
      if (currentVaultId === 'personal') return 'My Private Vault';
      const group = userGroups.find(g => g.id === currentVaultId);
      return group ? `Group: ${group.name}` : 'Unknown Vault';
  }, [currentVaultId, userGroups]);

  const getFilterStyle = (filters?: ImageFilters) => {
      if (!filters) return {};
      return {
          filter: `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%) sepia(${filters.sepia}%) grayscale(${filters.grayscale}%)`
      };
  };

  // --- PIN Entry Logic ---
  const handlePinChange = (index: number, value: string) => {
    if (value.length > 1) return;
    const newPinArr = [...pin];
    newPinArr[index] = value;
    setPin(newPinArr);
    setError('');
    if (value && index < 3) inputRefs.current[index + 1]?.focus();

    if (index === 3 && value) {
      const enteredPin = newPinArr.join('');
      if (enteredPin === currentPin) {
        setTimeout(() => { setIsLocked(false); setPin(['', '', '', '']); }, 300);
      } else {
        setError('Incorrect PIN');
        setTimeout(() => { setPin(['', '', '', '']); inputRefs.current[0]?.focus(); }, 1000);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !pin[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // --- Reset PIN Logic ---
  const handleVerifyRecovery = () => {
      if (recoveryKey === RECOVERY_KEY) {
          setResetMode('new-pin');
          setResetMessage('');
      } else {
          setResetMessage('Invalid Recovery Key');
      }
  };

  const handleNewPinChange = (index: number, value: string) => {
    if (value.length > 1) return;
    const newPinArr = [...newPin];
    newPinArr[index] = value;
    setNewPin(newPinArr);
    if (value && index < 3) newPinInputRefs.current[index + 1]?.focus();
  };

  const handleNewPinKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !newPin[index] && index > 0) {
      newPinInputRefs.current[index - 1]?.focus();
    }
  };

  const handleSetNewPin = () => {
      const pinString = newPin.join('');
      if (pinString.length === 4) {
          setCurrentPin(pinString);
          setIsLocked(false);
          setResetMode('none');
          setPin(['', '', '', '']);
          setNewPin(['', '', '', '']);
          setRecoveryKey('');
      }
  };

  // --- Gallery Logic ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      const newItem: GalleryItem = {
        id: Date.now().toString(),
        type: file.type.startsWith('video') ? 'video' : 'image',
        url,
        date: new Date().toISOString().split('T')[0],
        caption: 'New Upload',
        album: activeAlbum === 'All' ? 'Uncategorized' : activeAlbum,
        filters: DEFAULT_FILTERS,
        uploadedBy: userId // Track uploader
      };
      setItems([newItem, ...items]);
    }
  };

  const handleDelete = (id: string) => {
    setItems(items.filter(item => item.id !== id));
    setSelectedItem(null);
    setEditorMode('none');
  };

  const handleOpenItem = (item: GalleryItem) => {
    setSelectedItem(item);
    setEditorMode('none');
    setEditCaption('');
  };

  // --- Editing Logic ---
  const startEditCaption = () => {
      if (!selectedItem) return;
      setEditCaption(selectedItem.caption || '');
      setEditorMode('caption');
  };

  const saveCaption = () => {
      if (selectedItem) {
          updateItem(selectedItem.id, { caption: editCaption });
          setSelectedItem(prev => prev ? ({ ...prev, caption: editCaption }) : null);
          setEditorMode('none');
      }
  };

  const startEditFilter = () => {
      if (!selectedItem) return;
      setEditFilters(selectedItem.filters || DEFAULT_FILTERS);
      setEditorMode('filter');
  };

  const saveFilters = () => {
      if (selectedItem) {
          updateItem(selectedItem.id, { filters: editFilters });
          setSelectedItem(prev => prev ? ({ ...prev, filters: editFilters }) : null);
          setEditorMode('none');
      }
  };

  const startTrimVideo = () => {
      if (!selectedItem) return;
      setEditTrim(selectedItem.trim || { start: 0, end: videoDuration || 100 });
      setEditorMode('trim');
  };

  const saveTrim = () => {
      if (selectedItem) {
          updateItem(selectedItem.id, { trim: editTrim });
          setSelectedItem(prev => prev ? ({ ...prev, trim: editTrim }) : null);
          setEditorMode('none');
      }
  };

  const updateItem = (id: string, updates: Partial<GalleryItem>) => {
      setItems(prev => prev.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  // Video playback loop logic for trim
  const handleTimeUpdate = () => {
      if (videoRef.current && selectedItem?.trim) {
          const { start, end } = selectedItem.trim;
          if (videoRef.current.currentTime < start) {
              videoRef.current.currentTime = start;
          }
          if (videoRef.current.currentTime > end) {
              videoRef.current.currentTime = start;
              videoRef.current.pause();
          }
      }
      
      // Also handle temporary trim during editing
      if (editorMode === 'trim' && videoRef.current) {
          const { start, end } = editTrim;
          if (videoRef.current.currentTime < start) videoRef.current.currentTime = start;
          if (videoRef.current.currentTime > end) {
              videoRef.current.currentTime = start;
              videoRef.current.pause();
          }
      }
  };

  // --- Locked View ---
  if (isLocked) {
      return (
      <div className="h-full flex items-center justify-center bg-slate-900/90 backdrop-blur-xl rounded-2xl border border-slate-700/50 shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 z-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at center, #0ea5e9 0%, transparent 70%)' }}></div>
        <div className="relative z-10 flex flex-col items-center p-8 w-full max-w-sm transition-all duration-300">
          {resetMode === 'none' && (
              <>
                <div className="bg-slate-800 p-4 rounded-full mb-6 shadow-lg shadow-black/40 border border-slate-700">
                    <Lock className="text-brand-400 w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Vault Access</h2>
                <p className="text-slate-400 mb-8 text-center text-sm">Enter PIN to access Private & Group Vaults.</p>
                <div className="flex gap-4 mb-6">
                    {pin.map((digit, idx) => (
                    <input key={idx} ref={(el) => { inputRefs.current[idx] = el; }} type="password" inputMode="numeric" maxLength={1} value={digit} onChange={(e) => handlePinChange(idx, e.target.value)} onKeyDown={(e) => handleKeyDown(idx, e)} className="w-12 h-14 bg-slate-800 border-2 border-slate-600 rounded-xl text-center text-2xl text-white focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/20 transition-all" />
                    ))}
                </div>
                {error && <div className="text-red-400 font-medium animate-pulse mb-4 text-sm">{error}</div>}
                <button onClick={() => setResetMode('verify')} className="text-xs text-brand-400 hover:text-brand-300 underline underline-offset-4 mt-2">Forgot PIN?</button>
                <p className="text-[10px] text-slate-600 mt-8">Default PIN: 1234</p>
              </>
          )}
          {resetMode === 'verify' && (
              <div className="w-full flex flex-col items-center animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="bg-slate-800 p-4 rounded-full mb-6 shadow-lg border border-slate-700">
                      <ShieldCheck className="text-brand-400 w-8 h-8" />
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2">Reset Security</h2>
                  <p className="text-slate-400 mb-6 text-center text-sm">Enter your Recovery Key to reset PIN.</p>
                  <div className="w-full mb-4">
                      <input type="password" placeholder="Enter Recovery Key" value={recoveryKey} onChange={(e) => setRecoveryKey(e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 transition-all text-center" />
                  </div>
                  {resetMessage && <div className="text-red-400 text-sm mb-4">{resetMessage}</div>}
                  <button onClick={handleVerifyRecovery} disabled={!recoveryKey} className="w-full bg-brand-600 hover:bg-brand-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-brand-500/20 disabled:opacity-50 disabled:cursor-not-allowed mb-4">Verify Key</button>
                  <button onClick={() => { setResetMode('none'); setResetMessage(''); setRecoveryKey(''); }} className="text-slate-400 hover:text-white text-sm flex items-center gap-1"><ArrowLeft size={14} /> Back to Login</button>
                  <p className="text-[10px] text-slate-600 mt-6">Demo Key: travel123</p>
              </div>
          )}
          {resetMode === 'new-pin' && (
              <div className="w-full flex flex-col items-center animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="bg-slate-800 p-4 rounded-full mb-6 shadow-lg border border-slate-700">
                      <KeyRound className="text-emerald-400 w-8 h-8" />
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2">Set New PIN</h2>
                  <p className="text-slate-400 mb-8 text-center text-sm">Choose a new 4-digit code.</p>
                  <div className="flex gap-4 mb-8">
                    {newPin.map((digit, idx) => (
                    <input key={idx} ref={(el) => { newPinInputRefs.current[idx] = el; }} type="password" inputMode="numeric" maxLength={1} value={digit} onChange={(e) => handleNewPinChange(idx, e.target.value)} onKeyDown={(e) => handleNewPinKeyDown(idx, e)} className="w-12 h-14 bg-slate-800 border-2 border-emerald-500/50 rounded-xl text-center text-2xl text-white focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 transition-all" />
                    ))}
                 </div>
                  <button onClick={handleSetNewPin} disabled={newPin.some(d => !d)} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed">Set New PIN</button>
              </div>
          )}
        </div>
      </div>
    );
  }

  // --- Main Interface ---
  return (
    <div className="h-full bg-white/95 backdrop-blur-md rounded-2xl shadow-sm border border-white/50 flex flex-col overflow-hidden">
      
      {/* Top Bar */}
      <div className="px-6 py-4 border-b border-slate-100 bg-white/50 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Vault Selector */}
            <div className="relative" ref={dropdownRef}>
                <button 
                    onClick={() => setIsVaultSelectorOpen(!isVaultSelectorOpen)}
                    className="flex items-center gap-2 group focus:outline-none"
                >
                    <div className={`p-2 rounded-lg ${currentVaultId === 'personal' ? 'bg-emerald-100 text-emerald-600' : 'bg-brand-100 text-brand-600'}`}>
                        {currentVaultId === 'personal' ? <ShieldCheck size={24} /> : <Users size={24} />}
                    </div>
                    <div className="text-left">
                        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                           {currentVaultName}
                           <ChevronDown size={16} className={`text-slate-400 transition-transform ${isVaultSelectorOpen ? 'rotate-180' : ''}`} />
                        </h2>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                             {isSyncing ? 
                                <><RefreshCw size={10} className="animate-spin" /> Syncing...</> : 
                                <><Cloud size={10} className="text-emerald-500" /> Synced</>
                            }
                            <span>•</span>
                            <span>{items.length} items</span>
                        </div>
                    </div>
                </button>

                {/* Dropdown Menu */}
                {isVaultSelectorOpen && (
                    <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-200">
                        <div className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Select Vault Source</div>
                        <button 
                            onClick={() => { setCurrentVaultId('personal'); setIsVaultSelectorOpen(false); }}
                            className={`w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors ${currentVaultId === 'personal' ? 'bg-emerald-50/50' : ''}`}
                        >
                            <ShieldCheck size={18} className={currentVaultId === 'personal' ? 'text-emerald-600' : 'text-slate-400'} />
                            <div className="flex-1">
                                <div className={`font-semibold ${currentVaultId === 'personal' ? 'text-emerald-700' : 'text-slate-700'}`}>My Private Vault</div>
                                <div className="text-xs text-slate-500">Personal encrypted storage</div>
                            </div>
                            {currentVaultId === 'personal' && <CheckCircle2 size={16} className="text-emerald-600" />}
                        </button>
                        
                        {userGroups.length > 0 && <div className="my-1 border-t border-slate-100"></div>}
                        {userGroups.length > 0 && <div className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Group Vaults</div>}
                        
                        {userGroups.map(group => (
                            <button 
                                key={group.id}
                                onClick={() => { setCurrentVaultId(group.id); setIsVaultSelectorOpen(false); }}
                                className={`w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors ${currentVaultId === group.id ? 'bg-brand-50/50' : ''}`}
                            >
                                <Users size={18} className={currentVaultId === group.id ? 'text-brand-600' : 'text-slate-400'} />
                                <div className="flex-1">
                                    <div className={`font-semibold ${currentVaultId === group.id ? 'text-brand-700' : 'text-slate-700'}`}>{group.name}</div>
                                    <div className="text-xs text-slate-500">{group.members.length} members</div>
                                </div>
                                {currentVaultId === group.id && <CheckCircle2 size={16} className="text-brand-600" />}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            
            {/* Search and Layout Controls */}
            <div className="flex items-center gap-2 w-full md:w-auto">
                <div className="relative flex-1 md:w-48">
                    <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                        type="text" 
                        placeholder="Search gallery..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 bg-slate-100 border border-transparent focus:bg-white focus:border-emerald-200 rounded-lg text-xs transition-all outline-none"
                    />
                </div>
                <div className="flex bg-slate-100 rounded-lg p-0.5">
                    <button onClick={() => setLayoutMode('masonry')} className={`p-1.5 rounded-md ${layoutMode === 'masonry' ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-400 hover:text-slate-600'}`} title="Masonry View"><Layout size={14} /></button>
                    <button onClick={() => setLayoutMode('grid')} className={`p-1.5 rounded-md ${layoutMode === 'grid' ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-400 hover:text-slate-600'}`} title="Grid View"><Grid3X3 size={14} /></button>
                    <button onClick={() => setLayoutMode('list')} className={`p-1.5 rounded-md ${layoutMode === 'list' ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-400 hover:text-slate-600'}`} title="List View"><List size={14} /></button>
                </div>
            </div>

            <div className="flex gap-2">
                <label className={`cursor-pointer ${currentVaultId === 'personal' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-brand-600 hover:bg-brand-700'} text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shadow-sm transform active:scale-95`}>
                    <Plus size={16} />
                    <span className="hidden sm:inline">Add</span>
                    <input type="file" className="hidden" accept="image/*,video/*" onChange={handleFileUpload} />
                </label>
                <button 
                    onClick={() => setIsLocked(true)} 
                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
                    title="Lock Vault"
                >
                    <Lock size={20} />
                </button>
            </div>
        </div>

        {/* Album Filter Tabs & Share */}
        <div className="flex items-center justify-between overflow-x-auto scrollbar-hide pb-1 gap-4">
            <div className="flex items-center gap-2">
                {albums.map(album => (
                    <button
                        key={album}
                        onClick={() => setActiveAlbum(album)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 ${
                            activeAlbum === album 
                            ? 'bg-slate-800 text-white shadow-md' 
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                    >
                        {album === 'All' ? <Grid size={12} /> : <Folder size={12} />}
                        {album}
                    </button>
                ))}
            </div>
            {activeAlbum !== 'All' && (
                <button 
                    onClick={() => setShowShareModal(true)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-full transition-colors whitespace-nowrap"
                >
                    <Share2 size={12} /> Share Album
                </button>
            )}
        </div>
      </div>

      {/* Media Grid / List */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/50">
        {filteredItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 opacity-60">
                <div className="bg-slate-100 p-6 rounded-full mb-4">
                    {currentVaultId === 'personal' ? <ShieldCheck size={48} className="text-slate-300" /> : <Users size={48} className="text-slate-300" />}
                </div>
                <p className="font-medium">No media found in {currentVaultId === 'personal' ? 'Personal Vault' : 'this Group'}</p>
                <p className="text-sm">Try adjusting filters or add new photos</p>
            </div>
        ) : (
            <div className={`
                ${layoutMode === 'masonry' ? 'columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4' : ''}
                ${layoutMode === 'grid' ? 'grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4' : ''}
                ${layoutMode === 'list' ? 'flex flex-col space-y-2' : ''}
            `}>
                {filteredItems.map((item) => (
                    <div 
                        key={item.id} 
                        className={`
                            break-inside-avoid bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer group relative border border-slate-100
                            ${layoutMode === 'grid' ? 'aspect-square' : ''}
                            ${layoutMode === 'list' ? 'flex items-center gap-4 p-2' : ''}
                        `}
                        onClick={() => handleOpenItem(item)}
                    >
                        {layoutMode !== 'list' ? (
                            <div className="relative w-full h-full">
                                {item.type === 'image' ? (
                                    <img 
                                        src={item.url} 
                                        alt={item.caption} 
                                        className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out"
                                        style={getFilterStyle(item.filters)}
                                        loading="lazy"
                                    />
                                ) : (
                                    <div className="w-full h-full min-h-[150px] bg-slate-800 flex items-center justify-center relative">
                                        <Film className="text-white opacity-50 w-10 h-10 relative z-10" />
                                        <video src={item.url} className="absolute inset-0 w-full h-full object-cover opacity-60" />
                                        {item.trim && <div className="absolute bottom-2 right-2 bg-black/50 text-white text-[10px] px-1 rounded">Trimmed</div>}
                                    </div>
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
                                    <p className="text-white font-medium text-sm line-clamp-2 leading-tight">{item.caption || 'Untitled'}</p>
                                    <div className="flex justify-between items-center mt-2">
                                        <span className="text-white/60 text-[10px] bg-white/10 px-2 py-0.5 rounded-full backdrop-blur-sm">{item.album || 'Uncategorized'}</span>
                                    </div>
                                    {item.uploadedBy && currentVaultId !== 'personal' && (
                                         <div className="mt-1 text-[10px] text-white/50 flex items-center gap-1">
                                             <Users size={10} /> By {item.uploadedBy.split('@')[0]}
                                         </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            // List View
                            <>
                                <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-slate-100 relative">
                                    {item.type === 'image' ? 
                                        <img src={item.url} className="w-full h-full object-cover" style={getFilterStyle(item.filters)} /> : 
                                        <div className="w-full h-full flex items-center justify-center bg-slate-800"><Film size={16} className="text-white" /></div>
                                    }
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-semibold text-slate-700 truncate">{item.caption || 'Untitled'}</h4>
                                    <p className="text-xs text-slate-500">{item.date} • {item.album} {item.uploadedBy && currentVaultId !== 'personal' ? `• By ${item.uploadedBy.split('@')[0]}` : ''}</p>
                                </div>
                                <div className="flex items-center gap-2 pr-4">
                                    {item.filters && <Sliders size={14} className="text-brand-500" />}
                                    {item.trim && <Scissors size={14} className="text-brand-500" />}
                                </div>
                            </>
                        )}
                    </div>
                ))}
            </div>
        )}
      </div>

      {/* Lightbox / Detail View */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setSelectedItem(null)}>
          <button className="absolute top-4 right-4 text-white/50 hover:text-white transition-colors bg-white/10 p-2 rounded-full hover:bg-white/20 z-50">
            <X size={24} />
          </button>
          
          <div className="max-w-5xl max-h-[90vh] w-full flex flex-col items-center relative" onClick={e => e.stopPropagation()}>
            <div className="relative w-full flex justify-center mb-6 bg-black/20 rounded-lg">
                {selectedItem.type === 'image' ? (
                    <img 
                        src={selectedItem.url} 
                        alt={selectedItem.caption} 
                        className="max-w-full max-h-[70vh] rounded-lg shadow-2xl object-contain ring-1 ring-white/10 transition-all duration-200" 
                        style={editorMode === 'filter' ? getFilterStyle(editFilters) : getFilterStyle(selectedItem.filters)}
                    />
                ) : (
                    <video 
                        ref={videoRef}
                        src={selectedItem.url} 
                        controls={editorMode !== 'trim'}
                        autoPlay={editorMode === 'trim'}
                        onTimeUpdate={handleTimeUpdate}
                        onLoadedMetadata={(e) => setVideoDuration(e.currentTarget.duration)}
                        className="max-w-full max-h-[70vh] rounded-lg shadow-2xl ring-1 ring-white/10" 
                    />
                )}
            </div>
            
            {/* Controls Bar */}
            <div className="w-full max-w-3xl bg-slate-900/90 backdrop-blur-xl rounded-2xl p-4 border border-white/10 shadow-xl transition-all">
                
                {editorMode === 'none' && (
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                         <div className="space-y-1 flex-1">
                            <div className="flex items-center gap-3 group">
                                <h3 className="text-white font-semibold text-lg leading-snug">{selectedItem.caption || 'No Caption'}</h3>
                                <button onClick={startEditCaption} className="text-slate-400 hover:text-brand-400 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"><Edit2 size={14} /></button>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                                <span className="bg-white/10 px-2 py-0.5 rounded text-slate-300">{selectedItem.album || 'Uncategorized'}</span>
                                <span>•</span>
                                <span>{selectedItem.date}</span>
                                {selectedItem.uploadedBy && currentVaultId !== 'personal' && (
                                     <>
                                        <span>•</span>
                                        <span>By {selectedItem.uploadedBy.split('@')[0]}</span>
                                     </>
                                )}
                            </div>
                        </div>
                        <div className="flex gap-2">
                             {selectedItem.type === 'image' && (
                                <button onClick={startEditFilter} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800 text-white hover:bg-brand-600 transition-colors text-sm font-medium border border-slate-700">
                                    <Sliders size={16} /> Edit
                                </button>
                             )}
                             {selectedItem.type === 'video' && (
                                <button onClick={startTrimVideo} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800 text-white hover:bg-brand-600 transition-colors text-sm font-medium border border-slate-700">
                                    <Scissors size={16} /> Trim
                                </button>
                             )}
                            <button onClick={() => handleDelete(selectedItem.id)} className="p-2 text-red-400 hover:bg-red-900/30 rounded-xl transition-colors border border-transparent hover:border-red-900/50"><Trash2 size={18} /></button>
                        </div>
                    </div>
                )}

                {editorMode === 'caption' && (
                    <div className="flex items-center gap-2 w-full">
                        <input type="text" value={editCaption} onChange={(e) => setEditCaption(e.target.value)} className="bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 w-full focus:outline-none focus:border-brand-400 text-sm" placeholder="Enter caption..." autoFocus onKeyDown={(e) => e.key === 'Enter' && saveCaption()} />
                        <button onClick={saveCaption} className="p-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-500"><Check size={16} /></button>
                        <button onClick={() => setEditorMode('none')} className="p-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600"><X size={16} /></button>
                    </div>
                )}

                {editorMode === 'filter' && (
                    <div className="space-y-4 animate-in slide-in-from-bottom-2">
                        <div className="flex justify-between items-center border-b border-white/10 pb-2 mb-2">
                            <h4 className="text-white text-sm font-semibold flex items-center gap-2"><Sliders size={14} /> Adjust Image</h4>
                            <button onClick={() => setEditFilters(DEFAULT_FILTERS)} className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1"><RotateCcw size={10} /> Reset</button>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                            <div className="space-y-1">
                                <label className="text-[10px] text-slate-400 uppercase font-bold flex justify-between">Brightness <span>{editFilters.brightness}%</span></label>
                                <input type="range" min="0" max="200" value={editFilters.brightness} onChange={(e) => setEditFilters({...editFilters, brightness: Number(e.target.value)})} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-500" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] text-slate-400 uppercase font-bold flex justify-between">Contrast <span>{editFilters.contrast}%</span></label>
                                <input type="range" min="0" max="200" value={editFilters.contrast} onChange={(e) => setEditFilters({...editFilters, contrast: Number(e.target.value)})} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-500" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] text-slate-400 uppercase font-bold flex justify-between">Saturation <span>{editFilters.saturate}%</span></label>
                                <input type="range" min="0" max="200" value={editFilters.saturate} onChange={(e) => setEditFilters({...editFilters, saturate: Number(e.target.value)})} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-500" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] text-slate-400 uppercase font-bold flex justify-between">Sepia <span>{editFilters.sepia}%</span></label>
                                <input type="range" min="0" max="100" value={editFilters.sepia} onChange={(e) => setEditFilters({...editFilters, sepia: Number(e.target.value)})} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-500" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] text-slate-400 uppercase font-bold flex justify-between">B&W <span>{editFilters.grayscale}%</span></label>
                                <input type="range" min="0" max="100" value={editFilters.grayscale} onChange={(e) => setEditFilters({...editFilters, grayscale: Number(e.target.value)})} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-500" />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 mt-4 pt-2 border-t border-white/10">
                            <button onClick={() => setEditorMode('none')} className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors">Cancel</button>
                            <button onClick={saveFilters} className="px-4 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-bold transition-colors">Apply Filters</button>
                        </div>
                    </div>
                )}

                {editorMode === 'trim' && (
                    <div className="space-y-4 animate-in slide-in-from-bottom-2">
                        <div className="flex justify-between items-center border-b border-white/10 pb-2">
                            <h4 className="text-white text-sm font-semibold flex items-center gap-2"><Scissors size={14} /> Trim Video</h4>
                        </div>
                        <div className="px-2 pt-2 pb-4">
                            <div className="relative h-12 bg-slate-800 rounded-md mb-4 flex items-center justify-center overflow-hidden border border-slate-700">
                                <div className="absolute inset-0 flex items-center justify-center space-x-1 opacity-20">
                                   {[...Array(20)].map((_, i) => <div key={i} className="w-1 h-8 bg-white rounded-full"></div>)}
                                </div>
                                <div className="absolute top-0 bottom-0 bg-brand-500/20 border-x-2 border-brand-500 z-10" 
                                     style={{ 
                                         left: `${(editTrim.start / (videoDuration || 1)) * 100}%`, 
                                         right: `${100 - (editTrim.end / (videoDuration || 1)) * 100}%` 
                                     }}
                                ></div>
                            </div>
                            <div className="flex gap-4">
                                <div className="flex-1 space-y-1">
                                    <label className="text-[10px] text-slate-400 uppercase font-bold">Start Time: {editTrim.start.toFixed(1)}s</label>
                                    <input type="range" min="0" max={videoDuration} step="0.1" value={editTrim.start} onChange={(e) => { const val = Number(e.target.value); if(val < editTrim.end) setEditTrim({...editTrim, start: val}); }} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-white" />
                                </div>
                                <div className="flex-1 space-y-1">
                                    <label className="text-[10px] text-slate-400 uppercase font-bold text-right block">End Time: {editTrim.end.toFixed(1)}s</label>
                                    <input type="range" min="0" max={videoDuration} step="0.1" value={editTrim.end} onChange={(e) => { const val = Number(e.target.value); if(val > editTrim.start) setEditTrim({...editTrim, end: val}); }} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-white" />
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                            <button onClick={() => setEditorMode('none')} className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors">Cancel</button>
                            <button onClick={saveTrim} className="px-4 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-bold transition-colors">Save Trim</button>
                        </div>
                    </div>
                )}
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
              <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl relative">
                  <button onClick={() => setShowShareModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X size={20} /></button>
                  <div className="flex items-center gap-3 mb-4">
                      <div className="bg-brand-100 p-3 rounded-full text-brand-600"><Share2 size={24} /></div>
                      <div>
                          <h3 className="text-lg font-bold text-slate-800">Share "{activeAlbum}"</h3>
                          <p className="text-xs text-slate-500">Invite friends to view this album</p>
                      </div>
                  </div>
                  
                  <div className="space-y-4">
                      <div>
                          <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Invite via Email</label>
                          <div className="flex gap-2">
                              <input type="email" placeholder="friend@example.com" className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                              <button className="bg-brand-600 text-white px-3 py-2 rounded-lg hover:bg-brand-700 transition-colors"><UserPlus size={18} /></button>
                          </div>
                      </div>
                      
                      <div className="relative">
                          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
                          <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-slate-400">Or</span></div>
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-between gap-2">
                          <span className="text-xs text-slate-500 truncate flex-1">tripdhara.com/share/album/{activeAlbum.toLowerCase()}</span>
                          <button className="text-brand-600 hover:text-brand-700 p-1.5 hover:bg-brand-50 rounded-md transition-colors" title="Copy Link"><Copy size={16} /></button>
                      </div>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};

export default PrivateGallery;