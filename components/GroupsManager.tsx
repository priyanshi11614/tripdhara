import React, { useState, useEffect } from 'react';
import { Group, User } from '../types';
import { Users, Plus, Hash, Copy, Check, Plane, MapPin } from 'lucide-react';

interface GroupsManagerProps {
  currentUser: User;
}

// Mock initial groups (Global List)
const MOCK_GLOBAL_GROUPS: Group[] = [
  {
    id: '1',
    name: 'Manali Backpackers',
    code: 'MTNHWY',
    members: [
      { name: 'Alex', email: 'alex@example.com' },
      { name: 'Rohan', email: 'rohan@example.com' },
      { name: 'Sarah', email: 'sarah@example.com' }
    ],
    tripPlan: 'Manali'
  }
];

const GLOBAL_GROUPS_KEY = 'tripdhara_groups_global';

const GroupsManager: React.FC<GroupsManagerProps> = ({ currentUser }) => {
  const [globalGroups, setGlobalGroups] = useState<Group[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'create' | 'join'>('list');
  const [newGroupName, setNewGroupName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Load global groups on mount
  useEffect(() => {
      const saved = localStorage.getItem(GLOBAL_GROUPS_KEY);
      if (saved) {
          setGlobalGroups(JSON.parse(saved));
      } else {
          setGlobalGroups(MOCK_GLOBAL_GROUPS);
      }
  }, []);

  // Save global groups when changed
  useEffect(() => {
      if (globalGroups.length > 0) {
          localStorage.setItem(GLOBAL_GROUPS_KEY, JSON.stringify(globalGroups));
      }
  }, [globalGroups]);

  // Derived state: User's groups
  const userGroups = globalGroups.filter(g => 
      g.members.some(m => m.email === currentUser.email)
  );

  const generateCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const handleCreateGroup = () => {
    if (!newGroupName.trim()) return;
    
    const newGroup: Group = {
      id: Date.now().toString(),
      name: newGroupName,
      code: generateCode(),
      members: [currentUser],
      tripPlan: 'Not planned yet'
    };

    setGlobalGroups([newGroup, ...globalGroups]);
    setNewGroupName('');
    setViewMode('list');
  };

  const handleJoinGroup = () => {
    if (!joinCode.trim()) return;
    
    // Check if group exists in global list
    const existingGroupIndex = globalGroups.findIndex(g => g.code === joinCode.toUpperCase());
    
    if (existingGroupIndex !== -1) {
      const existingGroup = globalGroups[existingGroupIndex];
      
      if (existingGroup.members.some(m => m.email === currentUser.email)) {
        alert("You are already in this group!");
        return;
      }
      
      const updatedGroup = { 
          ...existingGroup, 
          members: [...existingGroup.members, currentUser] 
      };
      
      const newGlobalList = [...globalGroups];
      newGlobalList[existingGroupIndex] = updatedGroup;
      setGlobalGroups(newGlobalList);
    } else {
        alert("Invalid Join Code. Please check and try again.");
        return;
    }
    
    setJoinCode('');
    setViewMode('list');
  };

  const copyCodeToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="bg-white/90 backdrop-blur-md rounded-2xl shadow-sm border border-slate-100 overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="text-brand-600" />
            Travel Squads
          </h2>
          <p className="text-xs text-slate-500">Plan trips with friends and family</p>
        </div>
        
        {viewMode === 'list' && (
            <div className="flex gap-2">
                <button 
                    onClick={() => setViewMode('join')}
                    className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-colors text-sm"
                >
                    Join Group
                </button>
                <button 
                    onClick={() => setViewMode('create')}
                    className="px-4 py-2 bg-brand-600 text-white font-medium rounded-xl hover:bg-brand-700 transition-colors text-sm flex items-center gap-2"
                >
                    <Plus size={16} /> Create Group
                </button>
            </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 bg-slate-50/30">
        
        {viewMode === 'list' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {userGroups.map((group) => (
                    <div key={group.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 hover:shadow-md transition-shadow group relative overflow-hidden">
                        <div className="flex justify-between items-start mb-4">
                            <div className="bg-brand-100 p-3 rounded-full text-brand-600">
                                <Plane size={20} />
                            </div>
                            <div className="flex -space-x-2 overflow-hidden">
                                {group.members.slice(0, 4).map((m, i) => (
                                    <div key={i} className="inline-block h-8 w-8 rounded-full ring-2 ring-white bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-500 uppercase" title={m.name}>
                                        {m.avatar ? <img src={m.avatar} className="w-full h-full rounded-full object-cover" /> : m.name[0]}
                                    </div>
                                ))}
                                {group.members.length > 4 && (
                                    <div className="inline-block h-8 w-8 rounded-full ring-2 ring-white bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-400">
                                        +{group.members.length - 4}
                                    </div>
                                )}
                            </div>
                        </div>
                        
                        <h3 className="font-bold text-lg text-slate-800 mb-1">{group.name}</h3>
                        <div className="flex items-center gap-1 text-xs text-slate-500 mb-4">
                            <MapPin size={12} />
                            {group.tripPlan || 'Planning phase'}
                        </div>

                        <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 flex items-center justify-between">
                            <div>
                                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Join Code</div>
                                <div className="text-lg font-mono font-bold text-slate-800 tracking-widest">{group.code}</div>
                            </div>
                            <button 
                                onClick={() => copyCodeToClipboard(group.code)}
                                className="p-2 hover:bg-white rounded-lg text-slate-400 hover:text-brand-600 transition-colors"
                            >
                                {copiedCode === group.code ? <Check size={18} className="text-emerald-500" /> : <Copy size={18} />}
                            </button>
                        </div>
                    </div>
                ))}
                
                {userGroups.length === 0 && (
                     <div className="col-span-full flex flex-col items-center justify-center py-12 text-slate-400">
                         <Users size={48} className="mb-4 opacity-20" />
                         <p>No groups found for {currentUser.name}.</p>
                         <p className="text-sm mt-1">Join an existing squad or create a new one!</p>
                     </div>
                )}
            </div>
        )}

        {viewMode === 'create' && (
            <div className="max-w-md mx-auto bg-white rounded-2xl p-8 shadow-lg border border-slate-100">
                <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                    <Plus className="text-brand-500" /> Create New Group
                </h3>
                
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Group Name</label>
                        <input 
                            type="text" 
                            className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none"
                            placeholder="e.g. Goa Trip 2024, Family Vacation"
                            value={newGroupName}
                            onChange={(e) => setNewGroupName(e.target.value)}
                        />
                    </div>
                    
                    <div className="flex gap-3 pt-4">
                        <button 
                            onClick={() => setViewMode('list')}
                            className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleCreateGroup}
                            disabled={!newGroupName.trim()}
                            className="flex-1 py-3 bg-brand-600 text-white font-bold rounded-xl hover:bg-brand-700 transition-colors disabled:opacity-50"
                        >
                            Create Group
                        </button>
                    </div>
                </div>
            </div>
        )}

        {viewMode === 'join' && (
            <div className="max-w-md mx-auto bg-white rounded-2xl p-8 shadow-lg border border-slate-100">
                <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                    <Hash className="text-brand-500" /> Join a Group
                </h3>
                
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Enter Join Code</label>
                        <input 
                            type="text" 
                            maxLength={6}
                            className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none font-mono text-center text-2xl tracking-widest uppercase"
                            placeholder="XYZ123"
                            value={joinCode}
                            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        />
                        <p className="text-xs text-slate-500 mt-2 text-center">Ask your group admin for the 6-character code.</p>
                    </div>
                    
                    <div className="flex gap-3 pt-4">
                        <button 
                            onClick={() => setViewMode('list')}
                            className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleJoinGroup}
                            disabled={joinCode.length < 6}
                            className="flex-1 py-3 bg-brand-600 text-white font-bold rounded-xl hover:bg-brand-700 transition-colors disabled:opacity-50"
                        >
                            Join Squad
                        </button>
                    </div>
                </div>
            </div>
        )}

      </div>
    </div>
  );
};

export default GroupsManager;