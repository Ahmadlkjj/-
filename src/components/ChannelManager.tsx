/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Channel, PlatformType } from '../types';
import { 
  Plus, 
  Trash2, 
  Globe, 
  Youtube, 
  Send, 
  Video, 
  Twitter, 
  Instagram, 
  Check, 
  ExternalLink,
  PlusCircle,
  Hash
} from 'lucide-react';

interface ChannelManagerProps {
  channels: Channel[];
  setChannels: React.Dispatch<React.SetStateAction<Channel[]>>;
  onSelectChannel?: (channelId: string) => void;
  selectedChannelId?: string;
}

const PLATFORMS: { value: PlatformType; label: string; icon: React.ReactNode; color: string }[] = [
  { value: 'telegram', label: 'Telegram', icon: <Send size={16} />, color: 'bg-sky-500/15 text-sky-400 border-sky-400/30' },
  { value: 'youtube', label: 'YouTube', icon: <Youtube size={16} />, color: 'bg-red-500/15 text-red-400 border-red-400/30' },
  { value: 'tiktok', label: 'TikTok', icon: <Video size={16} />, color: 'bg-zinc-500/15 text-zinc-300 border-zinc-400/30' },
  { value: 'twitter', label: 'Twitter / X', icon: <Twitter size={16} />, color: 'bg-indigo-500/15 text-indigo-400 border-indigo-400/30' },
  { value: 'instagram', label: 'Instagram', icon: <Instagram size={16} />, color: 'bg-pink-500/15 text-pink-400 border-pink-400/30' },
  { value: 'custom', label: 'Website / Portal', icon: <Globe size={16} />, color: 'bg-amber-500/15 text-amber-400 border-amber-400/30' },
];

export default function ChannelManager({ 
  channels, 
  setChannels, 
  onSelectChannel, 
  selectedChannelId 
}: ChannelManagerProps) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [platform, setPlatform] = useState<PlatformType>('telegram');
  const [isAdding, setIsAdding] = useState(false);

  // Validate and prefix URL with https:// if missing
  const getCleanUrl = (rawUrl: string, plat: PlatformType) => {
    let clean = rawUrl.trim();
    if (!clean) return '';
    
    if (!/^https?:\/\//i.test(clean)) {
      if (plat === 'telegram') {
        if (clean.startsWith('t.me/')) return `https://${clean}`;
        if (clean.startsWith('@')) return `https://t.me/${clean.substring(1)}`;
        return `https://t.me/${clean}`;
      }
      return `https://${clean}`;
    }
    return clean;
  };

  const handleAddChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const formattedUrl = getCleanUrl(url, platform) || 'https://al-muzaini.com';

    const newChannel: Channel = {
      id: Math.random().toString(36).substring(2, 9),
      name: name.trim(),
      platform,
      url: formattedUrl,
      isActive: true,
      createdAt: new Date().toISOString()
    };

    const updated = [...channels, newChannel];
    setChannels(updated);
    localStorage.setItem('almuzaini_channels', JSON.stringify(updated));

    // Auto-select if first
    if (updated.length === 1 && onSelectChannel) {
      onSelectChannel(newChannel.id);
    }

    // Reset Form
    setName('');
    setUrl('');
    setIsAdding(false);
  };

  const handleDeleteChannel = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering select
    const updated = channels.filter(c => c.id !== id);
    setChannels(updated);
    localStorage.setItem('almuzaini_channels', JSON.stringify(updated));
    
    if (selectedChannelId === id && onSelectChannel) {
      onSelectChannel(updated.length > 0 ? updated[0].id : '');
    }
  };

  const getPlatformIcon = (plat: PlatformType) => {
    const found = PLATFORMS.find(p => p.value === plat);
    return found ? found.icon : <Globe size={16} />;
  };

  const getPlatformBadge = (plat: PlatformType) => {
    const found = PLATFORMS.find(p => p.value === plat);
    return found ? (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${found.color}`}>
        {found.icon}
        {found.label}
      </span>
    ) : null;
  };

  return (
    <div id="channel-manager" className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
            <Hash size={18} className="text-amber-500" />
            My Channels & Websites
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Store accounts to embed their links below the watermarked brand.
          </p>
        </div>
        {!isAdding && (
          <button
            id="add-channel-toggle"
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-medium text-xs rounded-lg transition-all shadow-lg active:scale-95"
          >
            <Plus size={14} />
            Add Channel
          </button>
        )}
      </div>

      {isAdding && (
        <form id="add-channel-form" onSubmit={handleAddChannel} className="mb-6 p-4 bg-zinc-950/60 border border-zinc-800/80 rounded-xl animate-fadeIn space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
            <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider">New Connection</h3>
            <button 
              type="button" 
              onClick={() => setIsAdding(false)}
              className="text-zinc-400 hover:text-zinc-200 text-xs"
            >
              Cancel
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Platform Type</label>
            <div className="grid grid-cols-3 gap-2">
              {PLATFORMS.map((plat) => (
                <button
                  id={`platform-select-${plat.value}`}
                  key={plat.value}
                  type="button"
                  onClick={() => setPlatform(plat.value)}
                  className={`flex flex-col items-center justify-center p-2 rounded-lg border text-xs font-medium transition-all gap-1.5 hover:bg-zinc-800/50 ${
                    platform === plat.value 
                      ? 'border-amber-500 bg-amber-500/10 text-amber-400 font-semibold' 
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                  }`}
                >
                  {plat.icon}
                  <span className="scale-[0.9]">{plat.label.split(' / ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="channel-name" className="block text-xs font-medium text-zinc-400 mb-1">
                Display Name
              </label>
              <input
                id="channel-name"
                type="text"
                required
                placeholder="e.g. Al-Muzaini Group t.me"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 text-zinc-100 placeholder-zinc-500 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all font-sans"
              />
            </div>

            <div>
              <label htmlFor="channel-url" className="block text-xs font-medium text-zinc-400 mb-1">
                Link URL or Handle
              </label>
              <input
                id="channel-url"
                type="text"
                required
                placeholder={platform === 'telegram' ? 'e.g. t.me/username' : 'e.g. www.website.com'}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 text-zinc-100 placeholder-zinc-500 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all font-sans"
              />
            </div>
          </div>

          <button
            id="save-channel-btn"
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950 font-semibold text-xs rounded-lg transition-all shadow-md mt-1"
          >
            <PlusCircle size={14} />
            Connect & Save Channel
          </button>
        </form>
      )}

      {/* Connection list */}
      <div id="channel-list" className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
        {channels.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 px-4 border border-dashed border-zinc-800 rounded-xl text-center">
            <Globe className="text-zinc-600 mb-2 stroke-[1.5]" size={28} />
            <span className="text-xs text-zinc-400 font-medium">No external channels linked yet</span>
            <span className="text-[10px] text-zinc-500 mt-1 max-w-[200px]">
              Add your websites or social links to embed them with the watermark.
            </span>
          </div>
        ) : (
          channels.map((chan) => {
            const isSelected = selectedChannelId === chan.id;
            return (
              <div
                id={`channel-item-${chan.id}`}
                key={chan.id}
                onClick={() => onSelectChannel && onSelectChannel(chan.id)}
                className={`group flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                  isSelected 
                    ? 'bg-amber-500/5 border-amber-500/50' 
                    : 'bg-zinc-950/40 border-zinc-800/80 hover:bg-zinc-800/20 hover:border-zinc-700/60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`p-2 rounded-lg transition-all ${
                    isSelected ? 'bg-amber-500/10 text-amber-500' : 'bg-zinc-900 text-zinc-400 group-hover:bg-zinc-800'
                  }`}>
                    {getPlatformIcon(chan.platform)}
                  </div>
                  <div className="min-w-0 leading-tight">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-zinc-200 truncate">{chan.name}</span>
                      {isSelected && (
                        <span className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-amber-500 text-zinc-950">
                          <Check size={10} className="stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-zinc-500 truncate block mt-0.5 max-w-[220px]">
                      {chan.url}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  <a 
                    href={chan.url} 
                    target="_blank" 
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="p-1 px-1.5 bg-zinc-900 hover:bg-zinc-800 rounded text-zinc-400 hover:text-zinc-200 transition-all text-[10px] flex items-center gap-1 border border-zinc-800"
                    title="Test website link"
                  >
                    <ExternalLink size={10} />
                  </a>
                  <button
                    id={`delete-channel-${chan.id}`}
                    onClick={(e) => handleDeleteChannel(chan.id, e)}
                    className="p-1.5 bg-zinc-900 hover:bg-red-900/40 rounded text-zinc-400 hover:text-red-400 transition-all border border-zinc-800 hover:border-red-500/20"
                    title="Remove connection"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
