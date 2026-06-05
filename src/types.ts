/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PlatformType = 'telegram' | 'youtube' | 'tiktok' | 'twitter' | 'instagram' | 'custom';

export interface Channel {
  id: string;
  name: string;
  platform: PlatformType;
  url: string;
  isActive: boolean;
  createdAt: string;
}

export type BadgeType = 'minimal' | 'serif' | 'accent-badge' | 'solid-glass' | 'arabic-calligraphy';

export interface WatermarkStyle {
  label: string;
  fontFamily: string;
  fontSize: number;
  textColor: string;
  bgColor: string; // Background patch shape
  opacity: number;
  rotation: number;
  badgeStyle: BadgeType;
  includeChannelLink: boolean;
  selectedChannelId: string;
  customText: string; // Allow customizing the replacing name, but defaults to Al-Muzaini
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}
