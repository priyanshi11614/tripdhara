import React, { useEffect, useRef } from 'react';
import { User } from '../types';

// We access Leaflet via the global window object since we loaded it via CDN
declare global {
  interface Window {
    L: any;
  }
}

interface LiveMapProps {
  userLocation: { lat: number; lng: number } | null;
  teamMembers?: User[]; // In a real app, this would have live coordinates attached
}

const LiveMap: React.FC<LiveMapProps> = ({ userLocation, teamMembers = [] }) => {
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<any[]>([]);

  useEffect(() => {
    if (!mapContainerRef.current || !window.L) return;

    // Initialize Map if not already initialized
    if (!mapRef.current) {
      const defaultLat = 20.5937; // India center
      const defaultLng = 78.9629;
      
      mapRef.current = window.L.map(mapContainerRef.current).setView(
        userLocation ? [userLocation.lat, userLocation.lng] : [defaultLat, defaultLng], 
        13
      );

      // Add OpenStreetMap tiles
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(mapRef.current);
    }

    // Update markers
    updateMarkers();

  }, [userLocation, teamMembers]);

  const updateMarkers = () => {
    if (!mapRef.current || !window.L) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Custom Icons
    const userIcon = window.L.divIcon({
        className: 'custom-div-icon',
        html: `<div style="background-color: #0ea5e9; width: 15px; height: 15px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 10px rgba(0,0,0,0.3);"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
    });

    const memberIcon = window.L.divIcon({
        className: 'custom-div-icon',
        html: `<div style="background-color: #f59e0b; width: 15px; height: 15px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 10px rgba(0,0,0,0.3);"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
    });

    // Add User Marker
    if (userLocation) {
        const marker = window.L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
            .addTo(mapRef.current)
            .bindPopup(`<b>You are here</b><br>Lat: ${userLocation.lat.toFixed(4)}<br>Lng: ${userLocation.lng.toFixed(4)}`)
            .openPopup();
        markersRef.current.push(marker);

        // Center map on user if it's the first load or drastic change
        mapRef.current.panTo([userLocation.lat, userLocation.lng]);

        // Add Circle to show accuracy/radius
        const circle = window.L.circle([userLocation.lat, userLocation.lng], {
            color: '#0ea5e9',
            fillColor: '#0ea5e9',
            fillOpacity: 0.1,
            radius: 500
        }).addTo(mapRef.current);
        markersRef.current.push(circle);

        // Mock Team Members around user
        // In a real app, we'd have their real coordinates
        teamMembers.forEach((member, idx) => {
            // Generate a random offset near the user
            const offsetLat = (Math.random() - 0.5) * 0.01;
            const offsetLng = (Math.random() - 0.5) * 0.01;
            
            const memberMarker = window.L.marker(
                [userLocation.lat + offsetLat, userLocation.lng + offsetLng], 
                { icon: memberIcon }
            )
            .addTo(mapRef.current)
            .bindPopup(`<b>${member.name}</b><br>Team Member`);
            
            markersRef.current.push(memberMarker);
        });
    }
  };

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-sm border border-slate-200">
        <div ref={mapContainerRef} className="w-full h-full z-0" />
        
        {/* Legend */}
        <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur p-3 rounded-lg shadow-lg z-[400] text-xs">
            <h4 className="font-bold mb-2 text-slate-700">Live Tracker</h4>
            <div className="flex items-center gap-2 mb-1">
                <div className="w-3 h-3 rounded-full bg-brand-500 border-2 border-white shadow-sm"></div>
                <span>My Location</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-amber-500 border-2 border-white shadow-sm"></div>
                <span>Team Member</span>
            </div>
        </div>
    </div>
  );
};

export default LiveMap;