/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Channel, WatermarkStyle, BoundingBox } from '../types';
import { inpaintRegion, drawAlMuzainiBranding } from '../utils/canvasInpaint';
import { 
  Video, 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Download, 
  RefreshCw, 
  Grid, 
  Check, 
  Info,
  Sliders,
  Flame
} from 'lucide-react';

interface VideoWatermarkRemoverProps {
  channels: Channel[];
  selectedChannelId: string;
}

export default function VideoWatermarkRemover({
  channels,
  selectedChannelId
}: VideoWatermarkRemoverProps) {
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  
  // Player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  
  // Watermark replacement box coords
  const [box, setBox] = useState<BoundingBox>({ x: 450, y: 50, width: 160, height: 75 });
  const [boxIsDrawn, setBoxIsDrawn] = useState(true);

  // Customization controls
  const [style, setStyle] = useState<WatermarkStyle>({
    label: 'Al-Muzaini Video Logo Config',
    fontFamily: 'Inter',
    fontSize: 1.1,
    textColor: 'gold',
    bgColor: '#18181b',
    opacity: 0.95,
    rotation: 0,
    badgeStyle: 'arabic-calligraphy',
    includeChannelLink: true,
    selectedChannelId: '',
    customText: 'Al-Muzaini'
  });

  // Export states
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportComplete, setExportComplete] = useState(false);

  // Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  // Drag and box sizing states
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setStyle(s => ({ ...s, selectedChannelId }));
  }, [selectedChannelId]);

  // Load sample video
  const loadSampleVideo = () => {
    // Beautiful atmospheric background loop video
    setVideoSrc('https://assets.mixkit.co/videos/preview/mixkit-abstract-gold-particles-moving-in-the-dark-32126-large.mp4');
    setBox({ x: 380, y: 20, width: 220, height: 90 });
    setBoxIsDrawn(true);
    setExportComplete(false);
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setVideoSrc(url);
      setExportComplete(false);
      setBox({ x: 20, y: 20, width: 140, height: 60 });
      setBoxIsDrawn(true);
    }
  };

  // Canvas drawing frame loop
  const renderCanvasFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Check if dimensions are matched
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    // Draw raw video frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Apply watermark replacements
    if (boxIsDrawn) {
      // 1. Content-Aware Blur Neighborhood Fill
      inpaintRegion(ctx, box, 18);

      // 2. Overlay brand elements
      const targetChannel = channels.find(c => c.id === style.selectedChannelId);
      drawAlMuzainiBranding(ctx, box, style, targetChannel);
    }

    // Update slider times
    setCurrentTime(video.currentTime);
    if (!video.paused && !video.ended) {
      animationFrameRef.current = requestAnimationFrame(renderCanvasFrame);
    }
  };

  // Video triggers
  const handlePlayToggle = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    } else {
      video.play().catch(err => console.warn('Play aborted:', err));
      setIsPlaying(true);
      animationFrameRef.current = requestAnimationFrame(renderCanvasFrame);
    }
  };

  const handleMuteToggle = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const val = Number(e.target.value);
    video.currentTime = val;
    setCurrentTime(val);
    
    // Draw single frame on seek
    setTimeout(() => {
      renderCanvasFrame();
    }, 10);
  };

  // Hook into video events
  const handleVideoLoadedData = () => {
    const video = videoRef.current;
    if (!video) return;
    setDuration(video.duration);
    
    // Position box relative to video resolution (usually bottom-right)
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    setBox({
      x: Math.max(10, vw - 220),
      y: Math.max(10, vh - 100),
      width: 180,
      height: 80
    });

    renderCanvasFrame();
  };

  // Drawing box overlay handling
  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const coords = getCanvasCoords(e);
    setDragStart(coords);
    setIsDragging(true);
    setBox({
      x: coords.x,
      y: coords.y,
      width: 0,
      height: 0
    });
    setBoxIsDrawn(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging || !dragStart) return;
    const coords = getCanvasCoords(e);

    const x = Math.min(dragStart.x, coords.x);
    const y = Math.min(dragStart.y, coords.y);
    const width = Math.abs(dragStart.x - coords.x);
    const height = Math.abs(dragStart.y - coords.y);

    setBox({ x, y, width, height });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDragStart(null);
    if (box.width < 5 || box.height < 5) {
      setBox({ x: 20, y: 20, width: 140, height: 60 });
    }
    renderCanvasFrame();
  };

  // Video Export Recorder Engine (canvas capture stream + MediaRecorder + Web Audio track routing!)
  const handleExportVideo = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    // Reset video to start
    video.pause();
    video.currentTime = 0;
    setCurrentTime(0);
    setIsPlaying(false);

    setIsExporting(true);
    setExportProgress(0);
    setExportComplete(false);
    recordedChunksRef.current = [];

    // Prompt metadata loads
    await new Promise((resolve) => setTimeout(resolve, 300));

    // Capture canvas video stream
    const canvasStream = canvas.captureStream(30); // 30 fps
    let combinedStream = canvasStream;

    // Check if we can capture video audio
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const dest = audioCtx.createMediaStreamDestination();
      const source = audioCtx.createMediaElementSource(video);
      source.connect(dest);
      source.connect(audioCtx.destination); // Let the user hear it during processing

      const audioTracks = dest.stream.getAudioTracks();
      if (audioTracks.length > 0) {
        combinedStream = new MediaStream([
          ...canvasStream.getVideoTracks(),
          ...audioTracks
        ]);
      }
    } catch (e) {
      console.warn("Audio extraction not allowed on third-party URL or CORS, rendering video stream only.", e);
    }

    // Initialize media recorder
    const options = { mimeType: 'video/webm;codecs=vp8' };
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(combinedStream, options);
    } catch (error) {
      recorder = new MediaRecorder(combinedStream);
    }

    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `almuzaini_brand_composed_video_${Date.now()}.webm`;
      link.click();

      setIsExporting(false);
      setExportComplete(true);
      video.pause();
      setIsPlaying(false);
    };

    // Begin recording
    recorder.start();

    // Play video to capture frames
    video.play().catch(err => console.warn('Exporter play aborted:', err));
    setIsPlaying(true);

    // Monitoring loop for export progress and automatic stops
    const updateProgress = () => {
      if (!video) return;
      
      const currentTime = video.currentTime;
      const progressPercent = Math.min(Math.round((currentTime / video.duration) * 100), 100);
      setExportProgress(progressPercent);

      // Re-draw canvas for recording
      renderCanvasFrame();

      if (video.ended || video.currentTime >= video.duration - 0.1) {
        recorder.stop();
      } else {
        requestAnimationFrame(updateProgress);
      }
    };

    requestAnimationFrame(updateProgress);
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00';
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleClearVideo = () => {
    setVideoSrc(null);
    setExportComplete(false);
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
  };

  return (
    <div id="video-watermark-remover" className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:items-start">
      
      {/* LEFT COLUMN: Player Stage */}
      <div className="lg:col-span-7 flex flex-col space-y-4">
        
        {/* Main Stage Panel */}
        <div 
          id="video-dropzone"
          className={`relative min-h-[420px] md:min-h-[480px] w-full flex flex-col items-center justify-center border-2 rounded-2xl overflow-hidden bg-zinc-950 transition-all ${
            videoSrc 
              ? 'border-zinc-800' 
              : 'border-dashed border-zinc-700 hover:border-amber-500/50 bg-gradient-to-b from-zinc-900/60 to-zinc-950 p-6'
          }`}
        >
          {videoSrc && (
            <video
              ref={videoRef}
              src={videoSrc}
              className="hidden"
              onLoadedData={handleVideoLoadedData}
              onPlay={() => {
                setIsPlaying(true);
                animationFrameRef.current = requestAnimationFrame(renderCanvasFrame);
              }}
              onPause={() => setIsPlaying(false)}
              onEnded={() => {
                setIsPlaying(false);
                if (isExporting && mediaRecorderRef.current) {
                  mediaRecorderRef.current.stop();
                }
              }}
              crossOrigin="anonymous"
            />
          )}

          {!videoSrc ? (
            <div className="flex flex-col items-center justify-center text-center p-6 space-y-4 max-w-md">
              <div id="video-upload-icon" className="p-4 bg-amber-500/10 rounded-full border border-amber-500/20 text-amber-500 animate-pulse">
                <Video size={32} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">Upload Video for Watermark Inpainting</h3>
                <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                  Upload MP4 or WebM videos. Canvas rendering blurs the watermark location and layers the "(Al-Muzaini)" brand layout with connected channel links.
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <label className="cursor-pointer flex items-center justify-center px-4 py-2 bg-amber-500 hover:bg-amber-400 duration-150 text-zinc-950 font-semibold text-xs rounded-lg shadow-lg">
                  Choose Video
                  <input
                    id="video-input"
                    type="file"
                    accept="video/*"
                    onChange={handleVideoUpload}
                    className="hidden"
                  />
                </label>
                <span className="text-zinc-500 text-xs">or</span>
                <button
                  id="video-sample-btn"
                  onClick={loadSampleVideo}
                  type="button"
                  className="px-4 py-2 border border-zinc-700 hover:border-zinc-600 hover:bg-zinc-900 text-zinc-300 font-medium text-xs rounded-lg transition-all"
                >
                  Load Sample Video
                </button>
              </div>
            </div>
          ) : (
            <div className="relative max-w-full max-h-[500px] flex items-center justify-center p-2 overflow-auto">
              
              {/* Processed canvas overlay element */}
              <canvas
                id="composed-video-canvas"
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                className="max-w-full max-h-[460px] object-contain rounded-lg border border-zinc-800 shadow-2xl cursor-crosshair select-none"
                title="Click and drag over previous watermark to adjust box layout"
              />

              {/* Float tips */}
              <div className="absolute top-4 left-4 bg-zinc-950/90 border border-zinc-800 rounded-full py-1.5 px-3.5 flex items-center gap-2 shadow-lg backdrop-blur text-[10px] text-zinc-300 font-medium pointer-events-none select-none">
                <Sliders size={11} className="text-amber-500 animate-spin" />
                <span>Drag box directly over previous watermark to replace it live</span>
              </div>
            </div>
          )}
        </div>

        {/* Video Controllers Bar */}
        {videoSrc && (
          <div className="flex flex-col p-4 bg-zinc-900/60 border border-zinc-800/80 rounded-xl space-y-3">
            {/* Timeline slider */}
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-mono text-zinc-400 select-none">
                {formatTime(currentTime)}
              </span>
              <input
                id="video-timeline"
                type="range"
                min="0"
                max={duration || 100}
                step="0.01"
                value={currentTime}
                onChange={handleTimeChange}
                className="flex-grow h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
              <span className="text-[10px] font-mono text-zinc-400 select-none">
                {formatTime(duration)}
              </span>
            </div>

            {/* General Controllers */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-2">
                <button
                  id="video-play-btn"
                  onClick={handlePlayToggle}
                  className="p-2.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 rounded-lg transition-all active:scale-95"
                >
                  {isPlaying ? <Pause size={14} className="stroke-[2.5]" /> : <Play size={14} className="stroke-[2.5]" />}
                </button>

                <button
                  id="video-mute-btn"
                  onClick={handleMuteToggle}
                  className="p-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg transition-all"
                >
                  {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                </button>
              </div>

              <div className="flex items-center gap-3">
                {isExporting && (
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-lg">
                    <span className="animate-spin text-xs">⏳</span>
                    <span className="text-[10px] font-bold">EXPORTING {exportProgress}%</span>
                  </div>
                )}
                
                <button
                  id="clear-video-btn"
                  onClick={handleClearVideo}
                  className="flex items-center gap-1.5 text-xs px-3 py-2 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-all"
                >
                  <RotateCcw size={13} />
                  Clear File
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: Settings Controls */}
      <div className="lg:col-span-5 space-y-6">
        
        {/* Manual Sizing Box controls */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-6 animate-fadeIn">
          
          <div>
            <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <Grid size={16} className="text-amber-500" />
              Eraser Boundary Coordinates
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Position the blurring mask over the video logo source. Use sliders or click & drag on player above.
            </p>
          </div>

          {videoSrc ? (
            <div className="space-y-4">
              {/* Width / Height sliders */}
              <div className="space-y-3.5">
                <div>
                  <div className="flex justify-between text-[11px] font-medium text-zinc-400 mb-1">
                    <span>Eraser Width</span>
                    <span className="text-amber-500 font-mono">{Math.round(box.width)}px</span>
                  </div>
                  <input
                    id="video-box-width"
                    type="range"
                    min="20"
                    max="450"
                    value={box.width}
                    onChange={(e) => {
                      setBox({ ...box, width: Number(e.target.value) });
                      setTimeout(renderCanvasFrame, 10);
                    }}
                    className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-medium text-zinc-400 mb-1">
                    <span>Eraser Height</span>
                    <span className="text-amber-500 font-mono">{Math.round(box.height)}px</span>
                  </div>
                  <input
                    id="video-box-height"
                    type="range"
                    min="15"
                    max="220"
                    value={box.height}
                    onChange={(e) => {
                      setBox({ ...box, height: Number(e.target.value) });
                      setTimeout(renderCanvasFrame, 10);
                    }}
                    className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>
              </div>

              {/* Brand customizations panel */}
              <div className="pt-4 border-t border-zinc-800 space-y-4">
                <span className="block text-xs font-semibold text-zinc-200">Brand Replacement Config:</span>

                {/* Main text replacement */}
                <div>
                  <label htmlFor="video-brand-text" className="block text-[11px] text-zinc-400 mb-1.5">Replacing Stamp Header</label>
                  <input
                    id="video-brand-text"
                    type="text"
                    value={style.customText}
                    onChange={(e) => {
                      setStyle({ ...style, customText: e.target.value });
                      setTimeout(renderCanvasFrame, 10);
                    }}
                    className="w-full bg-zinc-950 border border-zinc-800 text-zinc-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Badge styles */}
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { val: 'arabic-calligraphy', lbl: 'المزيني Style' },
                    { val: 'solid-glass', lbl: 'Solid Glass Card' },
                    { val: 'accent-badge', lbl: 'Notched Shield' },
                    { val: 'serif', lbl: 'Shadow Serif' },
                  ].map((preset) => (
                    <button
                      id={`video-badge-${preset.val}`}
                      key={preset.val}
                      onClick={() => {
                        setStyle({ ...style, badgeStyle: preset.val as any });
                        setTimeout(renderCanvasFrame, 10);
                      }}
                      className={`p-2 border text-left rounded-lg text-xs font-semibold transition-all ${
                        style.badgeStyle === preset.val 
                          ? 'border-amber-500 bg-amber-500/10 text-amber-400' 
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                      }`}
                    >
                      {preset.lbl}
                    </button>
                  ))}
                </div>

                {/* Metallic / theme selection */}
                <div>
                  <span className="block text-[11px] text-zinc-400 mb-2">Engraving Tint:</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { val: 'gold', lbl: 'Gold' },
                      { val: 'silver', lbl: 'Silver' },
                      { val: '#ffffff', lbl: 'White' },
                    ].map((color) => (
                      <button
                        id={`video-tint-${color.val}`}
                        key={color.val}
                        onClick={() => {
                          setStyle({ ...style, textColor: color.val });
                          setTimeout(renderCanvasFrame, 10);
                        }}
                        className={`py-1.5 px-2 border rounded-lg text-center text-[10px] font-medium transition-all ${
                          style.textColor === color.val 
                            ? 'border-amber-500 text-amber-400 bg-amber-500/10' 
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                        }`}
                      >
                        {color.lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Scale modifier */}
                <div>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                    <span>Branding Font Scale</span>
                    <span className="text-amber-500 font-mono">{style.fontSize.toFixed(2)}x</span>
                  </div>
                  <input
                    id="video-scale-slider"
                    type="range"
                    min="0.5"
                    max="2.5"
                    step="0.05"
                    value={style.fontSize}
                    onChange={(e) => {
                      setStyle({ ...style, fontSize: Number(e.target.value) });
                      setTimeout(renderCanvasFrame, 10);
                    }}
                    className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>

                {/* Embed Website toggle */}
                <label className="flex items-center justify-between p-2.5 bg-zinc-950 border border-zinc-800 rounded-xl cursor-pointer">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-zinc-200">Include External Website Link</span>
                    <span className="text-[10px] text-zinc-500 mt-0.5">Embeds your active profile address</span>
                  </div>
                  <input
                    id="video-link-toggle"
                    type="checkbox"
                    checked={style.includeChannelLink}
                    onChange={(e) => {
                      setStyle({ ...style, includeChannelLink: e.target.checked });
                      setTimeout(renderCanvasFrame, 10);
                    }}
                    className="h-4 w-4 bg-zinc-900 border border-zinc-800 text-amber-500 focus:ring-0 rounded"
                  />
                </label>
              </div>

              {/* Action Trigger */}
              <div className="pt-4 border-t border-zinc-800">
                <button
                  id="process-video-export"
                  onClick={handleExportVideo}
                  disabled={isExporting}
                  className={`w-full flex items-center justify-center gap-2 py-3 rounded-lg font-bold text-xs transition-all shadow-xl active:scale-[0.98] ${
                    exportComplete 
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950' 
                      : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950'
                  }`}
                >
                  {isExporting ? (
                    <RefreshCw size={14} className="animate-spin text-zinc-950" />
                  ) : exportComplete ? (
                    <Check size={14} className="stroke-[2.5]" />
                  ) : (
                    <Flame size={14} className="animate-pulse text-zinc-950" />
                  )}
                  {isExporting ? `Processing Video Framerate (${exportProgress}%)...` : exportComplete ? "Video Downloaded! Re-Export" : "Record & Download Branded Video"}
                </button>
                <span className="block text-[10px] text-zinc-500 text-center mt-2.5 leading-relaxed">
                  Processes and captures WebAudio metadata. Recording lasts for the length of the video clip.
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 p-4 bg-zinc-950 border border-zinc-800 rounded-xl text-center text-xs text-zinc-400 select-none">
              <Info size={20} className="text-amber-500/80 stroke-[2] flex-shrink-0" />
              <span>Please upload a video or click sample to customize branding.</span>
            </div>
          )}

        </div>
      </div>

    </div>
  );
}
