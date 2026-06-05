/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Channel, WatermarkStyle, BoundingBox } from '../types';
import { inpaintRegion, drawAlMuzainiBranding } from '../utils/canvasInpaint';
import { 
  Upload, 
  RefreshCw, 
  Download, 
  RotateCcw, 
  Check, 
  Grid,
  Sparkles,
  Info,
  Maximize2,
  Trash2,
  Move
} from 'lucide-react';

interface ImageWatermarkRemoverProps {
  channels: Channel[];
  selectedChannelId: string;
}

export default function ImageWatermarkRemover({ 
  channels, 
  selectedChannelId 
}: ImageWatermarkRemoverProps) {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  // State for watermark replacement box
  const [box, setBox] = useState<BoundingBox>({ x: 30, y: 30, width: 140, height: 60 });
  
  // Customization controls
  const [style, setStyle] = useState<WatermarkStyle>({
    label: 'Al-Muzaini Logo Config',
    fontFamily: 'Inter',
    fontSize: 1.2,
    textColor: 'gold', 
    bgColor: '#18181b',
    opacity: 0.95,
    rotation: 0,
    badgeStyle: 'arabic-calligraphy',
    includeChannelLink: true,
    selectedChannelId: '',
    customText: 'Al-Muzaini'
  });

  const [activeTab, setActiveTab] = useState<'selection' | 'styling'>('selection');
  const [processing, setProcessing] = useState(false);
  const [isDone, setIsDone] = useState(false);

  // Canvas refs
  const sourceImageRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const workspaceContainerRef = useRef<HTMLDivElement | null>(null);

  // Mouse selection states relative to the displayed canvas
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [boxIsDrawn, setBoxIsDrawn] = useState(true);

  // Watch for channel selection updates
  useEffect(() => {
    setStyle(s => ({ ...s, selectedChannelId }));
  }, [selectedChannelId]);

  // Load sample image
  const loadSample = () => {
    // Elegant luxury default background for watermarking
    setImageSrc('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=800');
    setBox({ x: 120, y: 150, width: 220, height: 90 });
    setBoxIsDrawn(true);
    setIsDone(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImageSrc(event.target.result as string);
          setIsDone(false);
          // Set standard starting box centered in a reasonable area
          setBox({ x: 40, y: 40, width: 180, height: 80 });
          setBoxIsDrawn(true);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Drag and drop uploads
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImageSrc(event.target.result as string);
          setIsDone(false);
          setBox({ x: 40, y: 40, width: 180, height: 80 });
          setBoxIsDrawn(true);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Render processed image onto workspace canvas
  const rerenderWorkspace = () => {
    const canvas = canvasRef.current;
    const img = sourceImageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Reset dimensions to match natural image size (making bounds pixel-perfect!)
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    // Draw base un-edited image
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    if (boxIsDrawn) {
      // 1. Process and inpaint/erase the watermark underneath
      inpaintRegion(ctx, box, 24);

      // 2. Put Al-Muzaini branding exactly on top
      const targetChannel = channels.find(c => c.id === style.selectedChannelId);
      drawAlMuzainiBranding(ctx, box, style, targetChannel);
    }
  };

  // Redraw when parameters change
  useEffect(() => {
    if (imageSrc) {
      // Wait for image tag to be fully loaded
      const timer = setTimeout(() => {
        rerenderWorkspace();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [style, box, boxIsDrawn, imageSrc, channels]);

  const handleCanvasImageLoaded = () => {
    rerenderWorkspace();
  };

  // Direct canvas mouse dragging to customize selection box
  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    // Translate client mouse location inside bounding rect to natural canvas coordinates
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeTab !== 'selection') return;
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
    // Avoid microscopically tiny clicks erasing stuff
    if (box.width < 5 || box.height < 5) {
      setBox({ x: 40, y: 40, width: 180, height: 80 });
    }
  };

  // Reset entire workflow
  const resetWorkspace = () => {
    setImageSrc(null);
    setBox({ x: 30, y: 30, width: 140, height: 60 });
    setIsDone(false);
  };

  // Trigger high quality composition rendering and download
  const downloadProcessedImage = () => {
    setProcessing(true);
    setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) {
        setProcessing(false);
        return;
      }
      
      const link = document.createElement('a');
      link.download = `almuzaini_brand_composed_${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      
      setProcessing(false);
      setIsDone(true);
    }, 800);
  };

  // Quick preset positions for the watermark replacement box
  const applyPresetPosition = (preset: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const w = 180;
    const h = 80;
    const margin = 20;

    switch (preset) {
      case 'top-left':
        setBox({ x: margin, y: margin, width: w, height: h });
        break;
      case 'top-right':
        setBox({ x: canvas.width - w - margin, y: margin, width: w, height: h });
        break;
      case 'bottom-left':
        setBox({ x: margin, y: canvas.height - h - margin, width: w, height: h });
        break;
      case 'bottom-right':
        setBox({ x: canvas.width - w - margin, y: canvas.height - h - margin, width: w, height: h });
        break;
      case 'center':
        setBox({ x: (canvas.width - w) / 2, y: (canvas.height - h) / 2, width: w, height: h });
        break;
    }
    setBoxIsDrawn(true);
  };

  return (
    <div id="image-watermark-remover" className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:items-start">
      
      {/* LEFT SIDE: Workspace Screen */}
      <div className="lg:col-span-7 flex flex-col space-y-4">
        
        {/* Workspace Canvas / Upload Area */}
        <div 
          id="image-dropzone"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className={`relative min-h-[420px] md:min-h-[480px] w-full flex flex-col items-center justify-center border-2 rounded-2xl overflow-hidden bg-zinc-950 transition-all ${
            imageSrc 
              ? 'border-zinc-800' 
              : 'border-dashed border-zinc-700 hover:border-amber-500/50 bg-gradient-to-b from-zinc-900/60 to-zinc-950 p-6'
          }`}
        >
          {/* Unpainted backplane image for referencing */}
          {imageSrc && (
            <img 
              ref={sourceImageRef}
              src={imageSrc}
              className="hidden"
              onLoad={handleCanvasImageLoaded}
              crossOrigin="anonymous"
              alt="Source context"
            />
          )}

          {!imageSrc ? (
            <div className="flex flex-col items-center justify-center text-center p-6 space-y-4 max-w-md">
              <div id="upload-icon-box" className="p-4 bg-amber-500/10 rounded-full border border-amber-500/20 text-amber-500 animate-pulse">
                <Upload size={32} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">Upload Image to Erase Watermark</h3>
                <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                  Drag and drop your file here, or click standard upload to clean logos or channels and replace with elegant brand stickers.
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <label className="cursor-pointer flex items-center justify-center px-4 py-2 bg-amber-500 hover:bg-amber-400 duration-150 text-zinc-950 font-semibold text-xs rounded-lg shadow-lg">
                  Choose File
                  <input
                    id="image-input"
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <span className="text-zinc-500 text-xs">or</span>
                <button
                  id="load-sample-btn"
                  onClick={loadSample}
                  type="button"
                  className="px-4 py-2 border border-zinc-700 hover:border-zinc-600 hover:bg-zinc-900 text-zinc-300 font-medium text-xs rounded-lg transition-all"
                >
                  Load Sample
                </button>
              </div>
            </div>
          ) : (
            <div id="canvas-wrapper-pane" ref={workspaceContainerRef} className="relative max-w-full max-h-[500px] flex items-center justify-center p-2 overflow-auto">
              {/* Dynamic canvas */}
              <canvas
                id="composed-image-canvas"
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                className={`max-w-full max-h-[460px] object-contain rounded-lg border border-zinc-800 shadow-2xl cursor-crosshair select-none ${
                  isDragging ? 'shadow-amber-500/10' : ''
                }`}
                title={activeTab === 'selection' ? "Drag to resize or specify a new watermark zone" : "Switch to Selection settings to redraw bounding box"}
              />

              {/* Instructional Hover Sticker */}
              <div className="absolute top-4 left-4 bg-zinc-950/90 border border-zinc-800 rounded-full py-1.5 px-3.5 flex items-center gap-2 shadow-lg backdrop-blur text-[10px] text-zinc-300 font-medium select-none pointer-events-none">
                <Sparkles size={11} className="text-amber-400 animate-pulse" />
                {activeTab === 'selection' 
                  ? "Click & Drag directly on the image to redraw the erasing zone" 
                  : "Branding Applied! Switch tab parameters to fine-tune"}
              </div>
            </div>
          )}
        </div>

        {/* Workspace controls below canvas */}
        {imageSrc && (
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-zinc-900/60 border border-zinc-800/80 rounded-xl">
            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Info size={14} className="text-zinc-500" />
              <span>Eraser Bounds: </span>
              <span className="font-mono text-[10px] text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/15">
                {Math.round(box.width)}px × {Math.round(box.height)}px
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="reset-image-workspace"
                onClick={resetWorkspace}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-all"
              >
                <RotateCcw size={13} />
                Clear File
              </button>
              
              <button
                id="remove-mask-btn"
                onClick={() => setBoxIsDrawn(!boxIsDrawn)}
                className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-all border ${
                  boxIsDrawn 
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Check size={13} />
                {boxIsDrawn ? "Erase Filter Active" : "Filter Inactive"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT SIDE: Parameters Sidepanel */}
      <div className="lg:col-span-5 space-y-6">
        
        {/* Toggle Customization Mode Tabs */}
        {imageSrc && (
          <div className="grid grid-cols-2 bg-zinc-950 border border-zinc-800 p-1 rounded-xl">
            <button
              id="tab-selection-btn"
              onClick={() => setActiveTab('selection')}
              className={`py-2 px-4 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'selection'
                  ? 'bg-zinc-800 text-zinc-100 shadow'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              1. Draw Erasing Mask
            </button>
            <button
              id="tab-styling-btn"
              onClick={() => setActiveTab('styling')}
              className={`py-2 px-4 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'styling'
                  ? 'bg-zinc-800 text-zinc-100 shadow'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              2. Design (Al-Muzaini) Badge
            </button>
          </div>
        )}

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-6">
          
          {/* TAB 1: Eraser Mask / Direct Sizing Selector */}
          {activeTab === 'selection' || !imageSrc ? (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                  <Grid size={16} className="text-amber-500 animate-pulse" />
                  Watermark Placement Area
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Adjust where the previous watermark exists. Drag directly on the image above, or select manual presets below.
                </p>
              </div>

              {imageSrc ? (
                <div className="space-y-4 pt-1">
                  {/* Preset Locations Grid */}
                  <div>
                    <span className="block text-xs font-medium text-zinc-400 mb-2">Preset Corners:</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        id="preset-tl"
                        onClick={() => applyPresetPosition('top-left')}
                        className="px-2.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg hover:border-zinc-700 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 text-[11px] font-medium"
                      >
                        Top Left
                      </button>
                      <button
                        id="preset-tr"
                        onClick={() => applyPresetPosition('top-right')}
                        className="px-2.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg hover:border-zinc-700 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 text-[11px] font-medium"
                      >
                        Top Right
                      </button>
                      <button
                        id="preset-center"
                        onClick={() => applyPresetPosition('center')}
                        className="px-2.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg hover:border-zinc-700 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 text-[11px] font-medium"
                      >
                        Center
                      </button>
                      <button
                        id="preset-bl"
                        onClick={() => applyPresetPosition('bottom-left')}
                        className="px-2.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg hover:border-zinc-700 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 text-[11px] font-medium"
                      >
                        Bottom Left
                      </button>
                      <button
                        id="preset-br"
                        onClick={() => applyPresetPosition('bottom-right')}
                        className="px-2.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg hover:border-zinc-700 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 text-[11px] font-medium"
                      >
                        Bottom Right
                      </button>
                      <button
                        id="clear-box-btn"
                        onClick={() => setBoxIsDrawn(false)}
                        className="px-2.5 py-2 bg-red-950/20 border border-red-900/30 rounded-lg hover:bg-red-950/40 text-red-400 text-[11px] font-medium"
                      >
                        Disable Filter
                      </button>
                    </div>
                  </div>

                  {/* Manual Coordinate Sliders */}
                  <div className="space-y-3.5 pt-2 border-t border-zinc-800">
                    <span className="block text-xs font-medium text-zinc-300">Fine-tune box sizing:</span>
                    
                    <div>
                      <div className="flex justify-between text-[11px] font-medium text-zinc-400 mb-1">
                        <span>Box Width</span>
                        <span className="text-amber-500 font-mono">{Math.round(box.width)}px</span>
                      </div>
                      <input
                        id="box-width-slider"
                        type="range"
                        min="20"
                        max="400"
                        value={box.width}
                        onChange={(e) => setBox({ ...box, width: Number(e.target.value) })}
                        className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] font-medium text-zinc-400 mb-1">
                        <span>Box Height</span>
                        <span className="text-amber-500 font-mono">{Math.round(box.height)}px</span>
                      </div>
                      <input
                        id="box-height-slider"
                        type="range"
                        min="15"
                        max="200"
                        value={box.height}
                        onChange={(e) => setBox({ ...box, height: Number(e.target.value) })}
                        className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div>
                        <span className="block text-[11px] text-zinc-400 mb-1">X Coord (px)</span>
                        <input
                          id="box-x-input"
                          type="number"
                          value={Math.round(box.x)}
                          onChange={(e) => setBox({ ...box, x: Math.max(0, Number(e.target.value)) })}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 font-mono"
                        />
                      </div>
                      <div>
                        <span className="block text-[11px] text-zinc-400 mb-1">Y Coord (px)</span>
                        <input
                          id="box-y-input"
                          type="number"
                          value={Math.round(box.y)}
                          onChange={(e) => setBox({ ...box, y: Math.max(0, Number(e.target.value)) })}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Proceed trigger */}
                  <button
                    id="setup-styles-trigger"
                    onClick={() => setActiveTab('styling')}
                    className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold text-xs rounded-xl transition-all shadow mt-4"
                  >
                    Adjust Logo Branding Style
                    <Sparkles size={13} className="text-amber-500" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 p-4 bg-zinc-950 border border-zinc-800 rounded-xl text-center text-xs text-zinc-400 select-none">
                  <Info size={20} className="text-amber-500/80 stroke-[2] flex-shrink-0" />
                  <span>Please upload or drag an image first to establish bounding coordinates.</span>
                </div>
              )}

            </div>
          ) : (
            
            /* TAB 2: Branding Stamp Configurations */
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
                  <Sparkles size={16} className="text-amber-400" />
                  Brand Sticker Design
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Replace the cleared area with the "(Al-Muzaini)" trademark stamp. Pick structural badges, dimensions and alignments.
                </p>
              </div>

              {/* Replace Name Input (Preset to Al-Muzaini but customizable) */}
              <div>
                <label htmlFor="custom-watermark-text" className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Replacing Brand Name
                </label>
                <input
                  id="custom-watermark-text"
                  type="text"
                  value={style.customText}
                  onChange={(e) => setStyle({ ...style, customText: e.target.value })}
                  placeholder="e.g. Al-Muzaini"
                  className="w-full bg-zinc-950 border border-zinc-800 text-zinc-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Badge Visual Layout Presets */}
              <div>
                <span className="block text-xs font-medium text-zinc-400 mb-2">Visual Badge Structure:</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    id="badge-style-calligraphy"
                    onClick={() => setStyle({ ...style, badgeStyle: 'arabic-calligraphy' })}
                    className={`p-2.5 border rounded-xl text-left transition-all ${
                      style.badgeStyle === 'arabic-calligraphy'
                        ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:bg-zinc-900'
                    }`}
                  >
                    <span className="block text-xs font-semibold">المزيني Calligraphy</span>
                    <span className="block text-[10px] text-zinc-500 mt-0.5">Arabic + English medal</span>
                  </button>

                  <button
                    id="badge-style-solid-glass"
                    onClick={() => setStyle({ ...style, badgeStyle: 'solid-glass' })}
                    className={`p-2.5 border rounded-xl text-left transition-all ${
                      style.badgeStyle === 'solid-glass'
                        ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:bg-zinc-900'
                    }`}
                  >
                    <span className="block text-xs font-semibold">Solid Glass Pill</span>
                    <span className="block text-[10px] text-zinc-500 mt-0.5">Dark frosted backplate</span>
                  </button>

                  <button
                    id="badge-style-accent"
                    onClick={() => setStyle({ ...style, badgeStyle: 'accent-badge' })}
                    className={`p-2.5 border rounded-xl text-left transition-all ${
                      style.badgeStyle === 'accent-badge'
                        ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:bg-zinc-900'
                    }`}
                  >
                    <span className="block text-xs font-semibold">Luxury Shield</span>
                    <span className="block text-[10px] text-zinc-500 mt-0.5">Gold notched boarder</span>
                  </button>

                  <button
                    id="badge-style-serif"
                    onClick={() => setStyle({ ...style, badgeStyle: 'serif' })}
                    className={`p-2.5 border rounded-xl text-left transition-all ${
                      style.badgeStyle === 'serif'
                        ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:bg-zinc-900'
                    }`}
                  >
                    <span className="block text-xs font-semibold">Editorial Serif</span>
                    <span className="block text-[10px] text-zinc-500 mt-0.5">Clean shadow overlay</span>
                  </button>
                </div>
              </div>

              {/* Text / Stamp Color */}
              <div>
                <span className="block text-xs font-medium text-zinc-400 mb-2">Engraving Metallic / Tint Color:</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { value: 'gold', label: '🟨 Gold', style: 'border-[#D4AF37] bg-[#D4AF37]/10 text-amber-400' },
                    { value: 'silver', label: '⬜ Silver', style: 'border-zinc-400 bg-zinc-300/10 text-zinc-300' },
                    { value: '#ffffff', label: 'White', style: 'border-white bg-white/5 text-white' },
                    { value: '#000000', label: 'Charcoal', style: 'border-zinc-900 bg-black text-zinc-400' },
                  ].map((color) => (
                    <button
                      id={`color-preset-${color.value}`}
                      key={color.value}
                      onClick={() => setStyle({ ...style, textColor: color.value })}
                      className={`py-1.5 px-2 border rounded-lg text-center text-[10px] font-medium transition-all ${
                        style.textColor === color.value 
                          ? color.style + ' font-semibold scale-105 ring-1 ring-amber-500/30' 
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:bg-zinc-900'
                      }`}
                    >
                      {color.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dimension/opacity Sliders */}
              <div className="space-y-4 pt-1 border-t border-zinc-800">
                
                {/* Size Multiplier */}
                <div>
                  <div className="flex justify-between text-[11px] font-medium text-zinc-400 mb-1">
                    <span>Sticker Font Scale</span>
                    <span className="text-amber-500 font-mono">{style.fontSize.toFixed(2)}x</span>
                  </div>
                  <input
                    id="font-scale-slider"
                    type="range"
                    min="0.4"
                    max="3.0"
                    step="0.05"
                    value={style.fontSize}
                    onChange={(e) => setStyle({ ...style, fontSize: Number(e.target.value) })}
                    className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>

                {/* Opacity */}
                <div>
                  <div className="flex justify-between text-[11px] font-medium text-zinc-400 mb-1">
                    <span>Branding Opacity</span>
                    <span className="text-amber-500 font-mono">{Math.round(style.opacity * 100)}%</span>
                  </div>
                  <input
                    id="opacity-slider"
                    type="range"
                    min="0.1"
                    max="1.0"
                    step="0.05"
                    value={style.opacity}
                    onChange={(e) => setStyle({ ...style, opacity: Number(e.target.value) })}
                    className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>

                {/* Rotation Angle */}
                <div>
                  <div className="flex justify-between text-[11px] font-medium text-zinc-400 mb-1">
                    <span>Rotation Angle</span>
                    <span className="text-amber-500 font-mono">{style.rotation}°</span>
                  </div>
                  <input
                    id="rotation-slider"
                    type="range"
                    min="-180"
                    max="180"
                    value={style.rotation}
                    onChange={(e) => setStyle({ ...style, rotation: Number(e.target.value) })}
                    className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>
              </div>

              {/* Link Website Toggle */}
              <div className="pt-2 border-t border-zinc-800">
                <label className="flex items-center justify-between p-2.5 bg-zinc-950 border border-zinc-800 rounded-xl cursor-pointer hover:border-zinc-700 hover:bg-zinc-900 transition-all">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-zinc-200">Include Connected Website Link</span>
                    <span className="text-[10px] text-zinc-500 mt-0.5">
                      Renders your channel link below "Al-Muzaini"
                    </span>
                  </div>
                  <input
                    id="include-link-toggle"
                    type="checkbox"
                    checked={style.includeChannelLink}
                    onChange={(e) => setStyle({ ...style, includeChannelLink: e.target.checked })}
                    className="h-4 w-4 bg-zinc-900 border border-zinc-800 text-amber-500 focus:ring-0 rounded cursor-pointer"
                  />
                </label>
              </div>

            </div>
          )}

          {/* Action Export Button */}
          {imageSrc && (
            <div className="pt-2 border-t border-zinc-800">
              <button
                id="export-rendered-image"
                onClick={downloadProcessedImage}
                disabled={processing}
                className={`w-full flex items-center justify-center gap-2 py-3 rounded-lg font-bold text-xs transition-all shadow-xl active:scale-[0.98] ${
                  isDone 
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950' 
                    : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950'
                }`}
              >
                {processing ? (
                  <RefreshCw size={14} className="animate-spin text-zinc-950" />
                ) : isDone ? (
                  <Check size={14} className="stroke-[2.5]" />
                ) : (
                  <Download size={14} />
                )}
                {processing ? "Compressing & Finalizing..." : isDone ? "Image Exported Successfully! Download Again" : "Apply & Download Quality Image"}
              </button>
            </div>
          )}

        </div>
      </div>

    </div>
  );
}
