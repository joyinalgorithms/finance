import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  ReceiptText, 
  Calculator, 
  Heart, 
  Building2, 
  Settings,
  Landmark,
  Plus
} from 'lucide-react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { Header } from './components/common/Header';
import { OnboardingModal } from './components/onboarding/OnboardingModal';
import { AddExpenseModal } from './components/expenses/AddExpenseModal';
import { DashboardView } from './components/dashboard/DashboardView';
import { ExpensesView } from './components/expenses/ExpensesView';
import { LoansView } from './components/loans/LoansView';
import { IncomePlanningView } from './components/income/IncomePlanningView';
import { WishlistView } from './components/wishlist/WishlistView';
import { AccountsView } from './components/accounts/AccountsView';
import { SettingsView } from './components/settings/SettingsView';

const MainLayout: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { 
    hasCompletedOnboarding, 
    completeOnboarding, 
    setIsAddExpenseOpen,
    setPendingExpensePrefill 
  } = useFinance();

  const handleOpenAddExpense = () => {
    setPendingExpensePrefill(null);
    setIsAddExpenseOpen(true);
  };

  const navTabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'expenses', label: 'Expenses', icon: ReceiptText },
    { id: 'loans', label: 'Loans', icon: Landmark },
    { id: 'planning', label: 'Planning', icon: Calculator },
    { id: 'wishlist', label: 'Wishlist', icon: Heart },
    { id: 'accounts', label: 'Accounts', icon: Building2 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col font-sans transition-colors">
      {/* Top Bar Header */}
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-24 md:pb-12">
        {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
        {activeTab === 'expenses' && <ExpensesView />}
        {activeTab === 'loans' && <LoansView />}
        {activeTab === 'planning' && <IncomePlanningView />}
        {activeTab === 'wishlist' && <WishlistView />}
        {activeTab === 'accounts' && <AccountsView />}
        {activeTab === 'settings' && <SettingsView />}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-zinc-950/95 border-t border-zinc-200 dark:border-zinc-800 backdrop-blur-md px-1.5 py-2 flex items-center justify-around">
        {navTabs.slice(0, 6).map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center p-1 transition-colors ${
                isActive
                  ? 'text-zinc-950 dark:text-white font-semibold'
                  : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'
              }`}
            >
              <Icon className="w-4 h-4 stroke-[2]" />
              <span className="text-[9px] mt-0.5 tracking-tight">{tab.label}</span>
            </button>
          );
        })}
        {/* Settings button on mobile */}
        <button
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center justify-center p-1 transition-colors ${
            activeTab === 'settings'
              ? 'text-zinc-950 dark:text-white font-semibold'
              : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'
          }`}
        >
          <Settings className="w-4 h-4 stroke-[2]" />
          <span className="text-[9px] mt-0.5 tracking-tight">Settings</span>
        </button>
      </div>

      {/* Global Modals */}
      <OnboardingModal
        isOpen={!hasCompletedOnboarding}
        onComplete={completeOnboarding}
      />
      <AddExpenseModal />
    </div>
  );
};

export default function App() {
  return (
    <FinanceProvider>
      <MainLayout />
    </FinanceProvider>
  );
}
