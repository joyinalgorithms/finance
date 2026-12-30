import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Wallet, 
  Landmark, 
  DollarSign, 
  CreditCard, 
  Edit3, 
  Trash2, 
  ArrowRightLeft,
  Check,
  X,
  Sparkles,
  Upload,
  Image as ImageIcon,
  HelpCircle,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { FundSource, FundSourceType } from '../../types/finance';
import { formatCurrency } from '../../utils/formatters';
import { roundMoney } from '../../utils/financeMath';
import { BANK_CARD_ASSETS, getBankCardImageUrl } from '../../data/bankAssets';
import { ConfirmModal } from '../common/ConfirmModal';

// Preset luxury card background textures / gradients for fallback or instant customization
const CARD_TEXTURES = {
  obsidian: 'from-zinc-900 via-neutral-900 to-black',
  titanium: 'from-slate-800 via-slate-700 to-zinc-900',
  navy: 'from-blue-950 via-indigo-950 to-slate-900',
  emerald: 'from-emerald-950 via-teal-950 to-zinc-900',
  crimson: 'from-red-950 via-rose-950 to-zinc-900',
  gold: 'from-amber-900 via-yellow-950 to-zinc-900',
  pearl: 'from-zinc-700 via-zinc-800 to-zinc-950',
};

interface CardSurfaceBackgroundProps {
  sourceId: string;
  sourceName: string;
  customUrl?: string;
  skinGradient: string;
}

const CardSurfaceBackground: React.FC<CardSurfaceBackgroundProps> = ({
  sourceId,
  sourceName,
  customUrl,
  skinGradient,
}) => {
  const [triedIndex, setTriedIndex] = useState(0);
  const [failedAll, setFailedAll] = useState(false);

  const cleanKey = (sourceId || sourceName).toLowerCase().replace(/[^a-z0-9]/g, '');

  const candidateUrls = useMemo(() => {
    const list: string[] = [];
    const bankImageUrl = getBankCardImageUrl(sourceId, sourceName);
    const customImageUrl = customUrl?.trim();
    if (customImageUrl) {
      const matchingBankImageUrls = bankImageUrl
        ? [bankImageUrl, bankImageUrl.replace(/\.png$/i, '.svg')]
        : [];
      if (bankImageUrl && matchingBankImageUrls.includes(customImageUrl)) {
        list.push(bankImageUrl);
      } else {
        list.push(customImageUrl);
      }
    }
    if (bankImageUrl) {
      list.push(bankImageUrl);
    }
    // Static assets in /public/cards/
    list.push(`/cards/${sourceId}.png`);
    list.push(`/cards/${cleanKey}.png`);
    list.push(`/cards/${sourceId}.svg`);
    list.push(`/cards/${cleanKey}.svg`);
    // Static assets directly in /public/
    list.push(`/${sourceId}.png`);
    list.push(`/${cleanKey}.png`);
    // JPG versions
    list.push(`/cards/${sourceId}.jpg`);
    list.push(`/cards/${cleanKey}.jpg`);
    return Array.from(new Set(list));
  }, [customUrl, sourceId, sourceName, cleanKey]);

  const activeSrc = candidateUrls[triedIndex];

  return (
    <>
      <div className={`absolute inset-0 w-full h-full bg-gradient-to-br ${skinGradient}`} />
      {activeSrc && !failedAll && (
        <img
          key={activeSrc}
          src={activeSrc}
          alt={`${sourceName} Card Background`}
          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300"
          referrerPolicy="no-referrer"
          onError={() => {
            if (triedIndex + 1 < candidateUrls.length) {
              setTriedIndex(prev => prev + 1);
            } else {
              setFailedAll(true);
            }
          }}
        />
      )}
    </>
  );
};

export const AccountsView: React.FC = () => {
  const {
    fundSources,
    addFundSource,
    editFundSource,
    deleteFundSource,
    transferFunds,
    totalNetWorth,
  } = useFinance();
  const assetFundSources = fundSources.filter(source => source.type !== 'credit_card');

  // Add / Edit Account modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<FundSource | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [type, setType] = useState<FundSourceType>('bank');
  const [balanceStr, setBalanceStr] = useState('');
  const [creditLimitStr, setCreditLimitStr] = useState('');
  const [formError, setFormError] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [color, setColor] = useState('#007DFE');
  const [cardImageUrl, setCardImageUrl] = useState('');
  const [cardSkin, setCardSkin] = useState<FundSource['cardSkin']>('navy');

  // Transfer modal
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [transferFromId, setTransferFromId] = useState('');
  const [transferToId, setTransferToId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferSuccess, setTransferSuccess] = useState(false);
  const [transferError, setTransferError] = useState('');

  // Delete modal
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const openAddModal = () => {
    setEditingSource(null);
    setName('');
    setType('bank');
    setBalanceStr('');
    setCreditLimitStr('');
    setFormError('');
    setAccountNumber('');
    setColor('#007DFE');
    setCardImageUrl('');
    setCardSkin('navy');
    setIsModalOpen(true);
  };

  const openEditModal = (src: FundSource) => {
    setEditingSource(src);
    setName(src.name);
    setType(src.type);
    setBalanceStr(String(src.balance));
    setCreditLimitStr(src.creditLimit === undefined ? '' : String(src.creditLimit));
    setFormError('');
    setAccountNumber(src.accountNumber || '');
    setColor(src.color || '#007DFE');
    setCardImageUrl(src.cardImageUrl || '');
    setCardSkin(src.cardSkin || 'navy');
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Enter an account name.');
      return;
    }
    const balanceNum = roundMoney(Number(balanceStr));
    const creditLimitNum = roundMoney(Number(creditLimitStr));
    if (!Number.isFinite(balanceNum) || balanceNum < 0) {
      setFormError('Enter a valid, non-negative balance.');
      return;
    }
    if (type === 'credit_card') {
      if (!Number.isFinite(creditLimitNum) || creditLimitNum <= 0) {
        setFormError('Enter a credit limit greater than zero.');
        return;
      }
      if (balanceNum > creditLimitNum) {
        setFormError('The outstanding balance cannot exceed the credit limit.');
        return;
      }
    }

    try {
      if (editingSource) {
        editFundSource(editingSource.id, {
          name: name.trim(),
          type,
          balance: balanceNum,
          creditLimit: type === 'credit_card' ? creditLimitNum : undefined,
          accountNumber: accountNumber.trim() || undefined,
          color,
          cardImageUrl: cardImageUrl.trim() || undefined,
          cardSkin,
        });
      } else {
        addFundSource({
          name: name.trim(),
          type,
          balance: balanceNum,
          creditLimit: type === 'credit_card' ? creditLimitNum : undefined,
          currency: 'PHP',
          accountNumber: accountNumber.trim() || undefined,
          color,
          cardImageUrl: cardImageUrl.trim() || undefined,
          cardSkin,
          isPreset: false,
        });
      }
      setIsModalOpen(false);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Unable to save this account.');
    }
  };

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      transferFunds(transferFromId, transferToId, Number(transferAmount));
      setTransferError('');
      setTransferSuccess(true);
      setTimeout(() => {
        setTransferSuccess(false);
        setIsTransferOpen(false);
        setTransferAmount('');
      }, 1200);
    } catch (cause) {
      setTransferError(cause instanceof Error ? cause.message : 'Unable to complete the transfer.');
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
            Financial Institutions & Cards
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Fund Sources & Cards
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Track bank balances, e-wallets, cash, and credit-card debt separately.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={assetFundSources.length === 0 || fundSources.length < 2}
            onClick={() => {
              const defaultFrom = assetFundSources[0];
              const defaultTo = fundSources.find(source => source.id !== defaultFrom?.id);
              if (defaultFrom && defaultTo) {
                setTransferFromId(defaultFrom.id);
                setTransferToId(defaultTo.id);
                setTransferError('');
                setTransferAmount('');
                setIsTransferOpen(true);
              }
            }}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white bg-zinc-100 dark:bg-zinc-800 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Transfer Funds</span>
          </button>
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Account</span>
          </button>
        </div>
      </div>

      {/* Aggregate Liquid Net Worth Strip */}
      <div className="p-6 rounded-2xl bg-zinc-900 text-white dark:bg-zinc-900 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs text-zinc-400 font-medium">Account Net Worth (Assets Less Card Balances)</span>
          <div className="text-3xl font-bold font-mono tabular-nums mt-1 text-white">
            {formatCurrency(totalNetWorth)}
          </div>
        </div>
        <div className="text-xs text-zinc-400 font-mono">
          {fundSources.length} Accounts & Cards
        </div>
      </div>

      {/* Visual Debit / Credit Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {fundSources.map(source => {
          const skinGradient = CARD_TEXTURES[source.cardSkin || 'navy'];
          const isCreditCard = source.type === 'credit_card';
          const availableCredit = Math.max(0, roundMoney((source.creditLimit || 0) - source.balance));

          return (
            <div
              key={source.id}
              className="flex flex-col space-y-2 group"
            >
              {/* Credit/Debit Card Surface (Aspect ratio ~ 1.58:1) */}
              <div className="relative w-full aspect-[1.586/1] rounded-2xl overflow-hidden shadow-xl border border-zinc-700/50 transition-all duration-200 group-hover:scale-[1.01] group-hover:shadow-2xl">
                {/* Background Layer: Card Texture or Automatic In-Code / Uploaded Image */}
                <CardSurfaceBackground
                  sourceId={source.id}
                  sourceName={source.name}
                  customUrl={source.cardImageUrl}
                  skinGradient={skinGradient}
                />

                {/* Geometric Card Sheen */}
                <div className="absolute inset-0 bg-radial-at-tr from-white/10 via-transparent to-black/60 pointer-events-none" />

                {/* Darken the bottom edge so the balance remains readable over card artwork. */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                <div className="relative h-full p-5 flex flex-col justify-end text-white select-none">
                  <div>
                    <div className="text-[10px] uppercase font-mono tracking-wider text-zinc-300">
                      {isCreditCard ? 'Outstanding Balance' : 'Available Balance'}
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white drop-shadow-md mt-0.5">
                      {formatCurrency(source.balance)}
                    </div>
                    {isCreditCard && (
                      <div className="mt-1 text-[10px] font-mono text-zinc-300">
                        {formatCurrency(availableCredit)} available of {formatCurrency(source.creditLimit || 0)}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Card Controls Strip below the physical card */}
              <div className="flex items-center justify-between px-1 text-xs text-zinc-500">
                <span className="font-mono text-[11px] text-zinc-400">
                  {isCreditCard
                    ? 'Credit Card'
                    : source.type === 'ewallet'
                      ? 'E-Wallet'
                      : source.type === 'cash'
                        ? 'Cash'
                        : 'Bank'}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(source)}
                    className="p-1.5 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors flex items-center gap-1"
                    title="Edit balance / account"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span className="text-[11px]">Edit Balance</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError('');
                      setDeleteTargetId(source.id);
                    }}
                    className="p-1.5 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    title="Delete fund source"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Account Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mb-4">
              {editingSource ? 'Edit Fund Source' : 'Add Fund Source'}
            </h3>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Account / Card Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MariBank Debit or MariBank Credit Card"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Account Type
                  </label>
                  <select
                    value={type}
                    onChange={e => {
                      setType(e.target.value as FundSourceType);
                      setFormError('');
                    }}
                    className="w-full px-2.5 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  >
                    <option value="bank">Bank</option>
                    <option value="ewallet">E-Wallet</option>
                    <option value="cash">Cash Stash</option>
                    <option value="credit_card">Credit Card</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    {type === 'credit_card' ? 'Outstanding Balance (₱) *' : 'Balance (₱) *'}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    placeholder="0.00"
                    value={balanceStr}
                    onChange={e => setBalanceStr(e.target.value.replace(/[^0-9.]/g, ''))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums text-right bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                </div>
              </div>

              {type === 'credit_card' && (
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Credit Limit (₱) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    placeholder="e.g. 50000.00"
                    value={creditLimitStr}
                    onChange={e => setCreditLimitStr(e.target.value.replace(/[^0-9.]/g, ''))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums text-right bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                  <p className="mt-1 text-[11px] text-zinc-500">
                    The outstanding balance is what you currently owe on this card.
                  </p>
                </div>
              )}

              {formError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                  {formError}
                </p>
              )}

              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Card Texture Skin
                </label>
                <select
                  value={cardSkin}
                  onChange={e => setCardSkin(e.target.value as any)}
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden capitalize"
                >
                  <option value="obsidian">Obsidian Black</option>
                  <option value="titanium">Titanium Slate</option>
                  <option value="navy">Royal Navy</option>
                  <option value="emerald">Emerald Green</option>
                  <option value="gold">Gold Amber</option>
                  <option value="crimson">Crimson Red</option>
                  <option value="pearl">Pearl Graphite</option>
                </select>
              </div>

              {/* Card Background Image (In-Code / Asset / Upload) */}
              <div className="space-y-2 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center justify-between">
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300">
                    Card Background Image (Optional)
                  </label>
                  {cardImageUrl && (
                    <button
                      type="button"
                      onClick={() => setCardImageUrl('')}
                      className="text-[11px] text-red-500 hover:underline"
                    >
                      Remove Image
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="/cards/maribank.svg or web URL"
                    value={cardImageUrl}
                    onChange={e => setCardImageUrl(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs font-mono bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                  <label className="cursor-pointer shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600 rounded-lg transition-colors text-zinc-800 dark:text-zinc-200">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            if (event.target?.result) {
                              setCardImageUrl(event.target.result as string);
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>

                {/* Preset suggestions */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] text-zinc-400">Quick path:</span>
                  {BANK_CARD_ASSETS.map(preset => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setCardImageUrl(preset.path)}
                      className="px-2 py-0.5 text-[10px] font-mono bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded text-zinc-700 dark:text-zinc-300 transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-start gap-1.5 mt-1 pt-1.5 border-t border-zinc-200/60 dark:border-zinc-700/60">
                  <HelpCircle className="w-3.5 h-3.5 shrink-0 text-zinc-400 mt-0.5" />
                  <span>
                    <strong>Card art:</strong> Preset images in <code className="bg-zinc-200 dark:bg-zinc-700 px-1 py-0.5 rounded text-[10px]">/public/cards/</code> are matched by bank name. Upload or enter a URL for custom artwork.
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 font-medium text-zinc-600 dark:text-zinc-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors"
                >
                  {editingSource ? 'Save Changes' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Funds Modal */}
      {isTransferOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6">
            <button
              onClick={() => setIsTransferOpen(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mb-1">
              Transfer Funds or Pay a Credit Card
            </h3>
            <p className="text-xs text-zinc-500 mb-4">
              Transfers are not new expenses. Paying a credit card reduces the amount you owe.
            </p>

            {transferSuccess ? (
              <div className="py-8 text-center text-sm font-semibold text-emerald-600 dark:text-emerald-400 flex flex-col items-center gap-2">
                <Check className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/50 p-1.5" />
                <span>Transfer Completed Successfully!</span>
              </div>
            ) : (
              <form onSubmit={handleTransfer} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Transfer From
                  </label>
                  <select
                    value={transferFromId}
                    onChange={e => {
                      const nextFromId = e.target.value;
                      setTransferFromId(nextFromId);
                      if (transferToId === nextFromId) {
                        setTransferToId(fundSources.find(source => source.id !== nextFromId)?.id || '');
                      }
                    }}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  >
                    {assetFundSources.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({formatCurrency(s.balance)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Transfer To / Credit Card to Pay
                  </label>
                  <select
                    value={transferToId}
                    onChange={e => setTransferToId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  >
                    {fundSources.filter(source => source.id !== transferFromId).map(s => (
                      <option key={s.id} value={s.id} disabled={s.id === transferFromId}>
                        {s.type === 'credit_card'
                          ? `${s.name} (${formatCurrency(s.balance)} owed)`
                          : `${s.name} (${formatCurrency(s.balance)})`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Amount to Move (₱) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    placeholder="0.00"
                    value={transferAmount}
                    onChange={e => setTransferAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums text-right bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                </div>

                {transferError && (
                  <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                    {transferError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setIsTransferOpen(false)}
                    className="px-4 py-2 font-medium text-zinc-600 dark:text-zinc-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors"
                  >
                    Execute Transfer
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={deleteTargetId !== null}
        title="Remove Fund Source"
        message={deleteError || 'Are you sure you want to remove this account? It will no longer appear as an available payment option in expenses.'}
        confirmLabel={deleteError ? 'Close' : 'Remove Account'}
        onConfirm={() => {
          if (deleteError) {
            setDeleteTargetId(null);
            setDeleteError('');
            return;
          }
          if (deleteTargetId) {
            try {
              deleteFundSource(deleteTargetId);
              setDeleteTargetId(null);
            } catch (cause) {
              setDeleteError(cause instanceof Error ? cause.message : 'Unable to remove this account.');
            }
          }
        }}
        onCancel={() => {
          setDeleteTargetId(null);
          setDeleteError('');
        }}
      />
    </div>
  );
};
