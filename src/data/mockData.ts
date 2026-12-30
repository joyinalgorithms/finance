import { FundSource } from '../types/finance';
import { getBankCardImageUrl } from './bankAssets';

export const PRESET_FUND_SOURCES: Omit<FundSource, 'balance'>[] = [
  { id: 'maribank', name: 'MariBank', type: 'bank', currency: 'PHP', isPreset: true, color: '#FF5722', cardSkin: 'gold', cardImageUrl: getBankCardImageUrl('maribank', 'MariBank') },
  { id: 'maya', name: 'Maya', type: 'ewallet', currency: 'PHP', isPreset: true, color: '#00D632', cardSkin: 'obsidian', cardImageUrl: getBankCardImageUrl('maya', 'Maya') },
  { id: 'gcash', name: 'GCash', type: 'ewallet', currency: 'PHP', isPreset: true, color: '#007DFE', cardSkin: 'navy', cardImageUrl: getBankCardImageUrl('gcash', 'GCash') },
  { id: 'landbank', name: 'Landbank', type: 'bank', currency: 'PHP', isPreset: true, color: '#1B5E20', cardSkin: 'emerald', cardImageUrl: getBankCardImageUrl('landbank', 'Landbank') },
  { id: 'bdo', name: 'BDO Unibank', type: 'bank', currency: 'PHP', isPreset: true, color: '#003399', cardSkin: 'navy', cardImageUrl: getBankCardImageUrl('bdo', 'BDO Unibank') },
  { id: 'metrobank', name: 'Metrobank', type: 'bank', currency: 'PHP', isPreset: true, color: '#0D47A1', cardSkin: 'titanium', cardImageUrl: getBankCardImageUrl('metrobank', 'Metrobank') },
  { id: 'bpi', name: 'BPI', type: 'bank', currency: 'PHP', isPreset: true, color: '#B71C1C', cardSkin: 'crimson' },
  { id: 'gotyme', name: 'GoTyme Bank', type: 'bank', currency: 'PHP', isPreset: true, color: '#00C853', cardSkin: 'emerald' },
  { id: 'unionbank', name: 'UnionBank', type: 'bank', currency: 'PHP', isPreset: true, color: '#F57C00', cardSkin: 'gold' },
  { id: 'cash', name: 'Cash on Hand', type: 'cash', currency: 'PHP', isPreset: true, color: '#455A64', cardSkin: 'pearl' },
];

export const DEFAULT_ALLOCATION_TEMPLATES = [
  {
    name: 'Philippine Family & Future (30/20/50)',
    description: '30% Family contribution, 20% Emergency fund, 50% Short-term goals & living',
    allocations: [
      { name: 'Family Contribution', percentage: 30, color: '#F7CAC9' },
      { name: 'Emergency Fund', percentage: 20, color: '#92A8D1' },
      { name: 'Short Term Goals', percentage: 50, color: '#B5C4E3' },
    ],
  },
  {
    name: 'Balanced Living 50/30/20',
    description: '50% Needs & Bills, 30% Wants & Discretionary, 20% Savings & Debt payoff',
    allocations: [
      { name: 'Living Needs & Essentials', percentage: 50, color: '#92A8D1' },
      { name: 'Discretionary Wants', percentage: 30, color: '#F7CAC9' },
      { name: 'Savings & Investments', percentage: 20, color: '#D4B8D7' },
    ],
  },
  {
    name: 'Wealth Builder 40/30/15/15',
    description: '40% Investments/Goals, 30% Living, 15% Emergency, 15% Family & Lifestyle',
    allocations: [
      { name: 'Short Term Goals & Investments', percentage: 40, color: '#92A8D1' },
      { name: 'Living Essentials', percentage: 30, color: '#A8BEDD' },
      { name: 'Emergency Fund', percentage: 15, color: '#F7CAC9' },
      { name: 'Family Contribution', percentage: 15, color: '#F5B7B6' },
    ],
  },
];
