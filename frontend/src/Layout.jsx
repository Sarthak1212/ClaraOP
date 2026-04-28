import React, { useEffect, useState, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  LayoutDashboard, 
  Briefcase, 
  DollarSign,
  Shield, 
  UserCircle,
  Menu,
  X,
  Zap,
  Mail,
  FileText as FileTextIcon,
  LogOut,
  Info,
  ShieldCheck,
  Star
} from "lucide-react";

import OnboardingFlow from "./components/onboarding/OnboardingFlow";
import AIAssistant from "./components/assistant/AIAssistant";
import { User, OrgProfiles, auth } from "@/api/api-client";

const navigationItems = [
  {
    title: "Dashboard",
    url: createPageUrl("Dashboard"),
    icon: LayoutDashboard,
  },
  {
    title: "Campaigns", 
    url: createPageUrl("Campaigns"),
    icon: Briefcase,
  },
  {
    title: "Invoices",
    url: createPageUrl("Invoices"),
    icon: DollarSign,
  },
  {
    title: "Rights Ledger",
    url: createPageUrl("RightsLedger"),
    icon: Shield,
  },
  {
    title: "Profile",
    url: createPageUrl("Profile"),
    icon: UserCircle,
  },
];

const PUBLIC_PAGES = ['home', 'privacypolicy', 'info'];

function AppLayout({ children, currentPageName }) {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [orgSettings, setOrgSettings] = useState(null);
  const [showBetaFeatures, setShowBetaFeatures] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isCheckingOnboarding, setIsCheckingOnboarding] = useState(true);

  const [assistantData, setAssistantData] = useState(null);
  const [isInvitedCreator, setIsInvitedCreator] = useState(false);

  const loadAssistantData = useCallback(async () => {
    try {
      const { Campaign } = await import('@/api/api-client');
      const { Invoice } = await import('@/api/api-client');
      const { Deliverable } = await import('@/api/api-client');
      const { RightsLedger } = await import('@/api/api-client');
      
      const [campaigns, invoices, deliverables, rights] = await Promise.all([
        Campaign.list(),
        Invoice.list(),
        Deliverable.list(),
        RightsLedger.list()
      ]);
      
      setAssistantData({ campaigns, invoices, deliverables, rights });
    } catch (error) {
      console.error('Error loading assistant data:', error);
    }
  }, []);

  const checkBetaFeatures = useCallback(async (currentUser, userOrgProfile) => {
    try {
      const { OrgSettings } = await import('@/api/api-client');
      
      const settings = await OrgSettings.filter({ org_id: userOrgProfile.id });
      const orgSetting = settings[0];
      setOrgSettings(orgSetting);
      setShowBetaFeatures(true);
    } catch (error) {
      console.error('Error checking beta features:', error);
    }
  }, []);

  const checkUserAndOnboarding = useCallback(async (retries = 3) => {
    setIsCheckingOnboarding(true);
    try {
      const currentUser = await User.me();
      setUser(currentUser);

      const orgProfiles = await OrgProfiles.filter({ created_by: currentUser.email });
      const userOrgProfile = orgProfiles[0];
      
      if (!userOrgProfile) {
        const { Creator } = await import('@/api/api-client');
        const matchingCreators = await Creator.filter({ email: currentUser.email });
        if (matchingCreators.length > 0) {
          setShowOnboarding(false);
          setIsInvitedCreator(true);
        } else {
          setShowOnboarding(true);
        }
      } else {
        await checkBetaFeatures(currentUser, userOrgProfile);
        await loadAssistantData();
      }
    } catch (error) {
      console.error('Error checking user and onboarding:', error);
      if (retries > 0) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        return checkUserAndOnboarding(retries - 1);
      }
      setShowOnboarding(true);
    } finally {
      setIsCheckingOnboarding(false);
    }
  }, [checkBetaFeatures, loadAssistantData]);

  useEffect(() => {
    checkUserAndOnboarding();
  }, [checkUserAndOnboarding]);

  const handleOnboardingComplete = async () => {
    setShowOnboarding(false);
    await checkUserAndOnboarding();
  };

  const handleLogout = async () => {
    await auth.logout('/Home');
    window.location.reload();
  };

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const betaNavigationItems = [
    { title: "Labs", url: createPageUrl("LabsBeta"), icon: Zap },
  ];

  const advancedBetaItems = [
    { title: "Intake Approvals", url: createPageUrl("IntakeApprovalsBeta"), icon: Mail },
    { title: "Event Log", url: createPageUrl("EventLogBeta"), icon: FileTextIcon },
  ];

  const adminItems = user?.role === 'admin' ? [
    { title: "Admin", url: createPageUrl("Admin"), icon: ShieldCheck },
  ] : [];

  const allNavigationItems = [
    ...navigationItems,
    ...betaNavigationItems,
    ...advancedBetaItems,
    ...adminItems
  ];

  if (isCheckingOnboarding) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-slate-600 text-sm font-medium">Loading ClaraOP...</p>
        </div>
      </div>
    );
  }

  if (showOnboarding) {
    return <OnboardingFlow onComplete={handleOnboardingComplete} />;
  }

  const isOnCreatorPortal = window.location.pathname.includes('CreatorPortal');
  if (isInvitedCreator && !isOnCreatorPortal) {
    window.location.href = createPageUrl('CreatorPortal');
    return null;
  }
  if (isInvitedCreator) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="bg-white border-b border-slate-200 sticky top-0 z-50">
          <div className="flex items-center justify-between p-4 max-w-3xl mx-auto">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <span className="text-white font-bold text-sm">C</span>
              </div>
              <h1 className="text-lg font-bold text-blue-700">ClaraOP</h1>
            </div>
            <button onClick={handleLogout} className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-red-500 transition-colors">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
        <main className="p-4">{children}</main>
      </div>
    );
  }

  const isActive = (url) => location.pathname === url;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile Header */}
      <div className="lg:hidden bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 py-3">
          <Link to={createPageUrl("Dashboard")} className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm">C</span>
            </div>
            <span className="text-lg font-bold text-slate-800">ClaraOP</span>
          </Link>
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
        
        {/* Mobile Menu Overlay */}
        {isMobileMenuOpen && (
          <>
            <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setIsMobileMenuOpen(false)} />
            <div className="absolute top-full left-0 right-0 bg-white border-t border-slate-200 z-50 max-h-[80vh] overflow-y-auto shadow-xl">
              <nav className="p-3 space-y-1">
                {allNavigationItems.map((item) => (
                  <Link
                    key={item.title}
                    to={item.url}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center px-3 py-3 rounded-lg text-sm font-medium transition-colors min-h-[44px] ${
                      isActive(item.url)
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <item.icon className={`w-5 h-5 mr-3 flex-shrink-0 ${isActive(item.url) ? 'text-blue-600' : 'text-slate-400'}`} />
                    {item.title}
                  </Link>
                ))}
                <div className="pt-2 mt-2 border-t border-slate-100">
                  <Link 
                    to={createPageUrl("Info")}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center px-3 py-3 rounded-lg text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
                  >
                    <Info className="w-5 h-5 mr-3 text-slate-400" />
                    Info & Privacy
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center px-3 py-3 rounded-lg text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                  >
                    <LogOut className="w-5 h-5 mr-3 text-slate-400" />
                    Logout
                  </button>
                </div>
              </nav>
            </div>
          </>
        )}
      </div>

      <div className="flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col w-60 h-screen sticky top-0 bg-white border-r border-slate-200">
          <div className="p-5 flex-1 overflow-y-auto">
            <Link to={createPageUrl("Dashboard")} className="flex items-center space-x-2.5 mb-8">
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm">
                <span className="text-white font-bold text-base">C</span>
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-800">ClaraOP</h1>
                <p className="text-[10px] text-slate-400 font-medium -mt-0.5">Creator Operations</p>
              </div>
            </Link>

            <nav className="space-y-1">
              {allNavigationItems.map((item) => (
                <Link
                  key={item.title}
                  to={item.url}
                  className={`flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive(item.url)
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <item.icon className={`w-[18px] h-[18px] mr-3 ${isActive(item.url) ? 'text-blue-600' : 'text-slate-400'}`} />
                  {item.title}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex-shrink-0 p-5 border-t border-slate-100 space-y-1">
            <Link 
              to={createPageUrl("Info")}
              className="flex items-center px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors"
            >
              <Info className="w-4 h-4 mr-2" />
              Info & Privacy
            </Link>
            <button
              onClick={handleLogout}
              className="w-full flex items-center px-3 py-2.5 rounded-lg text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
            >
              <LogOut className="w-[18px] h-[18px] mr-3" />
              Logout
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-h-screen min-w-0">
          <div className="p-4 sm:p-5 lg:p-6 max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>

      {/* AI Assistant */}
      <AIAssistant userData={assistantData} />
    </div>
  );
}

function Layout({ children, currentPageName }) {
  if (PUBLIC_PAGES.includes((currentPageName || '').toLowerCase())) {
    return <>{children}</>;
  }
  return <AppLayout currentPageName={currentPageName}>{children}</AppLayout>;
}

export default Layout;
