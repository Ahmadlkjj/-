/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Channel } from './types';
import ChannelManager from './components/ChannelManager';
import ImageWatermarkRemover from './components/ImageWatermarkRemover';
import VideoWatermarkRemover from './components/VideoWatermarkRemover';
import { 
  Sparkles, 
  Image as ImageIcon, 
  Video as VideoIcon, 
  HelpCircle, 
  Plus, 
  Globe, 
  User, 
  Zap,
  Workflow,
  ArrowRight
} from 'lucide-react';

const SEED_CHANNELS: Channel[] = [
  {
    id: 'seed-tg',
    name: 'Al-Muzaini Exchange Channel',
    platform: 'telegram',
    url: 'https://t.me/AlmuzainiExchange',
    isActive: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'seed-web',
    name: 'Al-Muzaini Business Portal',
    platform: 'custom',
    url: 'https://al-muzaini.com',
    isActive: true,
    createdAt: new Date().toISOString()
  }
];

export default function App() {
  const [activeWorkspace, setActiveWorkspace] = useState<'image' | 'video'>('image');
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState<string>('');

  // Hydrate channels on startup from localStorage format
  useEffect(() => {
    const saved = localStorage.getItem('almuzaini_channels');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Channel[];
        setChannels(parsed);
        if (parsed.length > 0) {
          setSelectedChannelId(parsed[0].id);
        }
      } catch (e) {
        setChannels(SEED_CHANNELS);
        setSelectedChannelId(SEED_CHANNELS[0].id);
      }
    } else {
      // Seed defaults
      setChannels(SEED_CHANNELS);
      setSelectedChannelId(SEED_CHANNELS[0].id);
      localStorage.setItem('almuzaini_channels', JSON.stringify(SEED_CHANNELS));
    }
  }, []);

  return (
    <div id="app-root" className="min-h-screen bg-[#070709] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-500/5 via-zinc-950 to-zinc-950 text-zinc-100 font-sans selection:bg-amber-500/20 selection:text-amber-300">
      
      {/* GLOWING AMBIENT BACKGROUND PILL */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[150px] bg-amber-500/10 blur-[120px] rounded-full pointer-events-none" />

      {/* GLOBAL WRAPPER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">

        {/* TOP COMPANION HEADER BRAND */}
        <header id="main-header" className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-zinc-900 mb-8 gap-4">
          <div className="flex items-center gap-3">
            <div id="brand-avatar-box" className="h-11 w-11 bg-gradient-to-tr from-amber-500 to-yellow-600 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/15">
              <Sparkles className="text-zinc-950 stroke-[2.5]" size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white font-sans">
                  Al-Muzaini Brand Re-Labeler
                </h1>
                <span className="text-[9px] font-mono uppercase bg-amber-500/15 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/20 font-bold select-none tracking-widest">
                  PRO
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Watermark erasure and content-aware custom branding studio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Quick stats / helpful context */}
            <div className="hidden sm:flex items-center gap-3 px-4 py-2 bg-zinc-950/60 border border-zinc-900 rounded-xl">
              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <div className="text-right leading-none">
                <span className="text-[10px] text-zinc-500 block">Connected Channels</span>
                <span className="text-[11px] font-semibold text-zinc-300 font-mono mt-0.5">{channels.length} Website profiles</span>
              </div>
            </div>
          </div>
        </header>

        {/* HERO BANNER SECTION */}
        <section id="hero-banner" className="bg-gradient-to-r from-zinc-900/60 via-zinc-950/90 to-zinc-900/40 border border-zinc-800/60 p-6 rounded-2xl mb-8 shadow-xl">
          <div className="max-w-3xl">
            <h2 className="text-sm font-bold uppercase tracking-wider text-amber-500 flex items-center gap-2 font-mono">
              <Workflow size={13} />
              Rebrand Your Channels Instantly
            </h2>
            <p className="text-lg font-semibold text-zinc-100 mt-2 leading-relaxed">
              Remove unwanted watermarks or old channel stamps from your promotional videos and images, replacing them cleanly with the premium <span className="text-amber-400">"Al-Muzaini"</span> logo stamp.
            </p>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Our advanced client-side processing reads surrounding background neighborhood pixels, applies a feather-gradient blur to wipe out traces of old watermark tags, and stamps your designated social handles or web addresses exactly over the cleaned zone.
            </p>
          </div>

          {/* Core Steps Guide */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-6 border-t border-zinc-800/50">
            {[
              { num: '01', title: 'Connect Websites', desc: 'Add Telegram tags, YouTube profiles or custom channels below.' },
              { num: '02', title: 'Highlight Watermark', desc: 'Click & drag directly on the image/video to overlay the mask.' },
              { num: '03', title: 'Inpaint & Brand', desc: 'Wipe old content & download custom-branded high quality exports.' },
            ].map((step, idx) => (
              <div key={idx} className="flex gap-3 items-start">
                <span className="font-mono text-xs font-bold text-amber-500/60 bg-amber-500/10 h-6 w-6 rounded flex items-center justify-center flex-shrink-0">
                  {step.num}
                </span>
                <div>
                  <h4 className="text-xs font-semibold text-zinc-200">{step.title}</h4>
                  <p className="text-[11px] text-zinc-500 mt-1 leading-snug">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* MAIN SPLIT GRID: WORKSPACE & SIDEBAR */}
        <div id="dashboard-hub" className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          
          {/* LEFT: PRIMARY CONTENT FIELD */}
          <main id="primary-workspace" className="xl:col-span-8 flex flex-col space-y-6">

            {/* TAB SELECTOR */}
            <div id="media-mode-tabs" className="flex items-center justify-between border-b border-zinc-900 pb-3">
              <div className="flex items-center gap-1.5 p-1 bg-zinc-950 border border-zinc-900 rounded-xl">
                <button
                  id="tab-image-workspace"
                  onClick={() => setActiveWorkspace('image')}
                  className={`flex items-center gap-2 px-4.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                    activeWorkspace === 'image'
                      ? 'bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/10'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50'
                  }`}
                >
                  <ImageIcon size={14} className={activeWorkspace === 'image' ? 'stroke-[2.5]' : ''} />
                  Process Image Assets
                </button>
                <button
                  id="tab-video-workspace"
                  onClick={() => setActiveWorkspace('video')}
                  className={`flex items-center gap-2 px-4.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                    activeWorkspace === 'video'
                      ? 'bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/10'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50'
                  }`}
                >
                  <VideoIcon size={14} className={activeWorkspace === 'video' ? 'stroke-[2.5]' : ''} />
                  Process Video Content
                </button>
              </div>

              {/* Status helper badge */}
              <div className="hidden md:flex items-center gap-2 text-[10px] text-zinc-500 font-mono bg-zinc-950/40 p-2 rounded-lg border border-zinc-900/50">
                <Zap size={11} className="text-amber-500" />
                <span>100% Client-processed. No data is sent to outer servers.</span>
              </div>
            </div>

            {/* WORKSPACE COMPONENT MOUNT */}
            <div id="workspace-viewport">
              {activeWorkspace === 'image' ? (
                <ImageWatermarkRemover 
                  channels={channels} 
                  selectedChannelId={selectedChannelId} 
                />
              ) : (
                <VideoWatermarkRemover 
                  channels={channels} 
                  selectedChannelId={selectedChannelId} 
                />
              )}
            </div>

          </main>

          {/* RIGHT: COMPANION CONTROL SIDEBAR */}
          <aside id="sidebar-control" className="xl:col-span-4 space-y-6">

            {/* Channel Connection Directory */}
            <ChannelManager 
              channels={channels} 
              setChannels={setChannels}
              onSelectChannel={setSelectedChannelId}
              selectedChannelId={selectedChannelId}
            />

            {/* Quick Brand Tip Box */}
            <div id="brand-tips" className="p-5 rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-805 shadow-xl space-y-3.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-500 flex items-center gap-2 font-mono">
                <HelpCircle size={14} />
                Professional Branding Tip
              </h3>
              <p className="text-[11px] text-zinc-400 leading-relaxed font-sans">
                When swapping logos, try to size the replacement box identically to the previous channel watermark. This ensures that the custom-blended gradient can seamlessly target the previous region without spilling into surrounding artwork details.
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-zinc-800/40 text-[10px] text-zinc-500">
                <span>Calligraphy font: Scheherazade New</span>
                <span className="text-amber-500 font-mono">Al-Muzaini Edition</span>
              </div>
            </div>

          </aside>

        </div>

        {/* MINI STATEMENT ACCENT AT FOOT MAIN */}
        <footer id="app-footer" className="mt-16 pt-8 border-t border-zinc-900/80 text-center flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-[10px] text-zinc-500 select-none">
          <div>
            <span>© 2026 Al-Muzaini Group Branding Hub. All rights protected.</span>
          </div>
          <div className="flex gap-4 items-center justify-center">
            <span className="hover:text-zinc-400 cursor-pointer">Security Protocol</span>
            <span className="text-zinc-800">•</span>
            <span className="hover:text-zinc-400 cursor-pointer">Canvas Buffer Sandboxing</span>
          </div>
        </footer>

      </div>
    </div>
  );
}
