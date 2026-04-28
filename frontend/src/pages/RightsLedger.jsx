import React, { useState, useEffect } from "react";
import { Shield, AlertCircle, Calendar, Search, Clock, Bell, Plus, ExternalLink, FileText } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RightsCreateModal from "../components/rights/RightsCreateModal";
import RightsDetailModal from "../components/rights/RightsDetailModal";
import ContractCreateModal from "../components/contracts/ContractCreateModal";
import ContractDraftModal from "../components/contracts/ContractDraftModal";
import ContractCard from "../components/contracts/ContractCard";
import ContractDetailModal from "../components/contracts/ContractDetailModal";
import { RightsLedger, Contract, Campaign, Deliverable, Brand, Creator, User } from "@/api/api-client";

export default function RightsLedgerPage() {
  const [rightsLedger, setRightsLedger] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [brands, setBrands] = useState([]);
  const [creators, setCreators] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all");
  const [geographyFilter, setGeographyFilter] = useState("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showContractModal, setShowContractModal] = useState(false);
  const [showDraftModal, setShowDraftModal] = useState(false);
  const [selectedRights, setSelectedRights] = useState(null);
  const [selectedContract, setSelectedContract] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    console.log('RightsLedger: Starting data load...');
    setIsLoading(true);
    try {
      const currentUser = await User.me();
      if (!currentUser) throw new Error("User not found");

      console.log('RightsLedger: Current user email:', currentUser.email);

      const [rightsData, contractsData, campaignsData, deliverablesData, brandsData, creatorsData] = await Promise.all([
        RightsLedger.filter({ created_by: currentUser.email }, '-created_date'),
        Contract.filter({ created_by: currentUser.email }, '-created_date'),
        Campaign.filter({ created_by: currentUser.email }),
        Deliverable.filter({ created_by: currentUser.email }),
        Brand.filter({ created_by: currentUser.email }),
        Creator.filter({ created_by: currentUser.email })
      ]);
      
      console.log('RightsLedger: Loaded data:', {
        rights: rightsData.length,
        contracts: contractsData.length,
        campaigns: campaignsData.length,
        deliverables: deliverablesData.length,
        brands: brandsData.length,
        creators: creatorsData.length
      });
      
      setRightsLedger(rightsData);
      setContracts(contractsData);
      setCampaigns(campaignsData);
      setDeliverables(deliverablesData);
      setBrands(brandsData);
      setCreators(creatorsData);
    } catch (error) {
      console.error('Error loading data:', error);
    }
    setIsLoading(false);
  };

  // Computed helpers for rights status
  const getRightsStatus = (rights) => {
    if (rights.voided) return { status: 'voided', label: 'Voided', urgent: false };
    if (!rights.end_date) return { status: 'active', label: 'Active', urgent: false };
    
    const today = new Date();
    const endDate = new Date(rights.end_date);
    const daysToExpiry = differenceInDays(endDate, today);
    
    if (daysToExpiry < 0) {
      return { status: 'expired', label: 'Expired', urgent: true, daysToExpiry };
    } else if (daysToExpiry <= 14) {
      return { status: 'expiring_soon', label: 'Expiring Soon', urgent: true, daysToExpiry };
    } else {
      return { status: 'active', label: 'Active', urgent: false, daysToExpiry };
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      active: 'bg-emerald-500/10 text-emerald-600 font-medium',
      expiring_soon: 'bg-amber-500/10 text-amber-600 font-medium',
      expired: 'bg-blue-600/10 text-blue-600 font-medium',
      voided: 'bg-slate-500/10 text-slate-500 font-medium'
    };
    return colors[status] || colors.active;
  };

  const filteredRights = rightsLedger.filter(rights => {
    const campaign = campaigns.find(c => c.id === rights.campaign_id);
    const brand = brands.find(b => b.id === campaign?.brand_id);
    const deliverable = deliverables.find(d => d.id === rights.deliverable_id);
    const rightsStatus = getRightsStatus(rights);
    
    const matchesSearch = rights.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         brand?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         campaign?.title?.toLowerCase().includes(searchQuery.toLowerCase());
                         
    const matchesStatus = statusFilter === 'all' || rightsStatus.status === statusFilter;
    const matchesScope = scopeFilter === 'all' || rights.scope_of_use === scopeFilter;
    const matchesGeography = geographyFilter === 'all' || 
                           (rights.geography && rights.geography.includes(geographyFilter));

    return matchesSearch && matchesStatus && matchesScope && matchesGeography;
  });

  const handleRightsCreated = () => {
    console.log('RightsLedger: Rights created, closing modal and reloading data');
    setShowCreateModal(false);
    loadData();
  };

  const handleRightsUpdated = () => {
    console.log('RightsLedger: Rights updated, closing modal and reloading data');
    setSelectedRights(null);
    loadData();
  };

  const handleAddRightsClick = () => {
    console.log('RightsLedger: Add Rights button clicked, opening modal');
    setShowCreateModal(true);
  };

  const getCampaignInfo = (campaignId) => {
    const campaign = campaigns.find(c => c.id === campaignId);
    const brand = brands.find(b => b.id === campaign?.brand_id);
    return { campaign, brand };
  };

  const getDeliverableInfo = (deliverableId) => {
    const deliverable = deliverables.find(d => d.id === deliverableId);
    const campaign = campaigns.find(c => c.id === deliverable?.campaign_id);
    return { deliverable, campaign };
  };
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-24 h-24 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-8"></div>
          <p className="font-sans text-slate-700 text-xl font-semibold">Loading rights ledger...</p>
        </div>
      </div>
    );
  }

  console.log('RightsLedger: Rendering - showCreateModal:', showCreateModal);

  return (
    <div className="max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
        <div className="w-full lg:w-auto">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-sans font-black text-blue-600 uppercase mb-1">
            Rights & Contracts
          </h1>
          <p className="font-sans text-slate-600 text-xs sm:text-sm font-semibold">
            Manage usage rights, contracts, and agreements
          </p>
        </div>
      </div>

      <Tabs defaultValue="rights" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 bg-white shadow-sm border border-slate-200 rounded-xl p-1">
          <TabsTrigger value="rights" className="rounded-lg font-sans font-bold">
            <Shield className="w-4 h-4 mr-2" />
            Usage Rights
          </TabsTrigger>
          <TabsTrigger value="contracts" className="rounded-lg font-sans font-bold">
            <FileText className="w-4 h-4 mr-2" />
            Contracts
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rights" className="space-y-6">
          <div className="flex justify-end">
            <Button
              onClick={handleAddRightsClick}
              className="bg-blue-600 text-white rounded-xl shadow-sm border border-slate-200 px-4 py-2 font-sans font-bold text-xs sm:text-sm shadow-lg"
            >
              <Plus className="w-4 h-4 mr-2" />
              ADD RIGHTS
            </Button>
          </div>

      {/* Filters */}
      <div className="flex flex-col xl:flex-row gap-3 mb-6 p-3 md:p-4 bg-white rounded-xl shadow-sm">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
          <Input
            placeholder="Search by title, brand..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 rounded-xl border-0 bg-white/80 shadow-sm font-sans text-sm h-10"
          />
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full rounded-xl border-0 bg-white/80 shadow-sm font-sans text-sm h-10">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="expiring_soon">Expiring Soon</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
              <SelectItem value="voided">Voided</SelectItem>
            </SelectContent>
          </Select>

          <Select value={scopeFilter} onValueChange={setScopeFilter}>
            <SelectTrigger className="w-full rounded-xl border-0 bg-white/80 shadow-sm font-sans text-sm h-10">
              <SelectValue placeholder="All Scopes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Scopes</SelectItem>
              <SelectItem value="Organic only">Organic only</SelectItem>
              <SelectItem value="Paid ads">Paid ads</SelectItem>
              <SelectItem value="Whitelisting">Whitelisting</SelectItem>
              <SelectItem value="Cross-posting">Cross-posting</SelectItem>
              <SelectItem value="All media">All media</SelectItem>
              <SelectItem value="Custom">Custom</SelectItem>
            </SelectContent>
          </Select>

          <Select value={geographyFilter} onValueChange={setGeographyFilter}>
            <SelectTrigger className="w-full rounded-xl border-0 bg-white/80 shadow-sm font-sans text-sm h-10">
              <SelectValue placeholder="All Regions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Regions</SelectItem>
              <SelectItem value="AU">Australia</SelectItem>
              <SelectItem value="NZ">New Zealand</SelectItem>
              <SelectItem value="US">United States</SelectItem>
              <SelectItem value="EU">Europe</SelectItem>
              <SelectItem value="UK">United Kingdom</SelectItem>
              <SelectItem value="CA">Canada</SelectItem>
              <SelectItem value="Global">Global</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Rights List */}
      {filteredRights.length > 0 ? (
        <div className="space-y-6">
          {filteredRights.map((rights) => {
            const rightsStatus = getRightsStatus(rights);
            const { campaign, brand } = getCampaignInfo(rights.campaign_id);
            const { deliverable } = getDeliverableInfo(rights.deliverable_id);
            
            return (
              <div
                key={rights.id}
                className={`bg-white rounded-3xl shadow-sm p-6 md:p-8 transition-all duration-300 cursor-pointer group ${
                  rightsStatus.urgent ? 'ring-2 ring-amber-300' : ''
                } ${rights.voided ? 'opacity-50' : ''}`}
                onClick={() => setSelectedRights(rights)}
              >
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start sm:items-center gap-4 mb-3 flex-col sm:flex-row">
                      <h3 className="text-xl sm:text-2xl font-sans font-bold text-slate-800 truncate group-hover:text-gradient-accent transition-colors duration-300">
                        {rights.title}
                      </h3>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Badge className={`${getStatusColor(rightsStatus.status)} px-4 py-1.5 text-sm rounded-full`}>
                          {rightsStatus.label}
                        </Badge>
                        {rights.reminder_enabled && <Bell className="w-5 h-5 text-amber-500" />}
                        {rightsStatus.urgent && <AlertCircle className="w-5 h-5 text-orange-500" />}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 text-base text-slate-700 mb-4">
                      <div className="flex items-center">
                        <Shield className="w-5 h-5 mr-2 text-blue-600" />
                        <span>{rights.scope_of_use}</span>
                      </div>
                      <div className="flex items-center">
                        <ExternalLink className="w-5 h-5 mr-2 text-blue-500" />
                        <span>{rights.geography ? rights.geography.join(', ') : 'Not specified'}</span>
                      </div>
                      <div className="flex items-center">
                        <Calendar className="w-5 h-5 mr-2 text-emerald-500" />
                        <span>Expires {format(new Date(rights.end_date), 'MMM d, yyyy')}</span>
                      </div>
                      {rightsStatus.daysToExpiry !== undefined && (
                        <div className="flex items-center">
                          <Clock className="w-5 h-5 mr-2 text-amber-500" />
                          <span>
                            {rightsStatus.daysToExpiry < 0 
                              ? `${Math.abs(rightsStatus.daysToExpiry)} days ago`
                              : `${rightsStatus.daysToExpiry} days left`
                            }
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Linked Campaign/Deliverable Info */}
                    <div className="flex flex-wrap gap-3 text-sm">
                      {campaign && (
                        <Badge variant="outline" className="border-slate-300 text-slate-600 font-medium py-1 px-3 rounded-lg">
                          Campaign: {campaign.title}
                        </Badge>
                      )}
                      {brand && (
                        <Badge variant="outline" className="border-slate-300 text-slate-600 font-medium py-1 px-3 rounded-lg">
                          Brand: {brand.name}
                        </Badge>
                      )}
                      {deliverable && (
                        <Badge variant="outline" className="border-slate-300 text-slate-600 font-medium py-1 px-3 rounded-lg">
                          Deliverable: {deliverable.type}
                        </Badge>
                      )}
                      {rights.rights_fee && (
                        <Badge variant="outline" className="border-emerald-300 text-emerald-700 font-medium py-1 px-3 rounded-lg">
                          Fee: ${rights.rights_fee.toLocaleString()}
                        </Badge>
                      )}
                    </div>
                    
                    {rights.notes && (
                      <p className="text-sm text-slate-500 mt-4 italic line-clamp-2">{rights.notes}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 sm:py-20">
          <div className="bg-white rounded-3xl shadow-sm p-8 sm:p-16 max-w-3xl mx-auto">
            <Shield className="w-16 sm:w-24 h-16 sm:h-24 text-blue-600/50 mx-auto mb-8" />
            <h3 className="text-2xl sm:text-4xl font-sans font-black text-slate-800 mb-6">NO RIGHTS RECORDS FOUND</h3>
            <p className="font-sans text-slate-600 mb-12 leading-relaxed text-lg sm:text-xl font-medium">Create your first rights record to track content usage permissions.</p>
            <Button
              onClick={handleAddRightsClick}
              className="bg-blue-600 text-white rounded-full shadow-sm border border-slate-200 px-10 py-5 font-sans font-bold text-lg sm:text-xl shadow-lg"
            >
              <Plus className="w-7 h-7 mr-3" />
              ADD FIRST RECORD
            </Button>
          </div>
        </div>
      )}

        </TabsContent>

        <TabsContent value="contracts" className="space-y-6">
          <div className="flex justify-end gap-2">
            <Button
              onClick={() => setShowDraftModal(true)}
              variant="outline"
              className="rounded-xl px-4 py-2 font-sans font-bold text-xs sm:text-sm border-purple-300 text-purple-700 hover:bg-purple-50"
            >
              <FileText className="w-4 h-4 mr-2" />
              DRAFT CONTRACT
            </Button>
            <Button
              onClick={() => setShowContractModal(true)}
              className="bg-blue-600 text-white rounded-xl shadow-sm border border-slate-200 px-4 py-2 font-sans font-bold text-xs sm:text-sm shadow-lg"
            >
              <Plus className="w-4 h-4 mr-2" />
              UPLOAD CONTRACT
            </Button>
          </div>

          {contracts.length > 0 ? (
            <div className="space-y-4">
              {contracts.map((contract) => {
                const campaign = campaigns.find(c => c.id === contract.campaign_id);
                const brand = brands.find(b => b.id === campaign?.brand_id);
                return (
                  <ContractCard
                    key={contract.id}
                    contract={contract}
                    campaign={campaign}
                    brand={brand}
                    onView={setSelectedContract}
                  />
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 sm:py-20">
              <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8 sm:p-16 max-w-3xl mx-auto">
                <FileText className="w-16 sm:w-24 h-16 sm:h-24 text-purple-500/50 mx-auto mb-8" />
                <h3 className="text-2xl sm:text-4xl font-sans font-black text-slate-800 mb-6">NO CONTRACTS YET</h3>
                <p className="font-sans text-slate-600 mb-12 leading-relaxed text-lg sm:text-xl font-medium">
                  Upload your first contract to track agreements with brands and manage signatures.
                </p>
                <Button
                  onClick={() => setShowContractModal(true)}
                  className="bg-blue-600 text-white rounded-full shadow-sm border border-slate-200 px-10 py-5 font-sans font-bold text-lg sm:text-xl shadow-lg"
                >
                  <Plus className="w-7 h-7 mr-3" />
                  UPLOAD FIRST CONTRACT
                </Button>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Modals */}
      {console.log('RightsLedger: About to render modals - showCreateModal:', showCreateModal)}
      
      {showCreateModal && (
        <RightsCreateModal
          isOpen={showCreateModal}
          onClose={() => {
            console.log('RightsLedger: Closing create modal');
            setShowCreateModal(false);
          }}
          onSuccess={handleRightsCreated}
          campaigns={campaigns}
          deliverables={deliverables}
          brands={brands}
        />
      )}

      {selectedRights && (
        <RightsDetailModal
          rights={selectedRights}
          isOpen={!!selectedRights}
          onClose={() => {
            console.log('RightsLedger: Closing detail modal');
            setSelectedRights(null);
          }}
          onSuccess={handleRightsUpdated}
          campaigns={campaigns}
          deliverables={deliverables}
          brands={brands}
        />
      )}

      {showDraftModal && (
        <ContractDraftModal
          isOpen={showDraftModal}
          onClose={() => setShowDraftModal(false)}
          onSuccess={() => {
            setShowDraftModal(false);
            loadData();
          }}
          campaigns={campaigns}
          brands={brands}
          creators={creators}
        />
      )}

      {showContractModal && (
        <ContractCreateModal
          isOpen={showContractModal}
          onClose={() => setShowContractModal(false)}
          onSuccess={() => {
            setShowContractModal(false);
            loadData();
          }}
          campaigns={campaigns}
        />
      )}

      {selectedContract && (
        <ContractDetailModal
          isOpen={!!selectedContract}
          onClose={() => setSelectedContract(null)}
          onSuccess={() => {
            setSelectedContract(null);
            loadData();
          }}
          contract={selectedContract}
          campaign={campaigns.find(c => c.id === selectedContract.campaign_id)}
          brand={brands.find(b => b.id === campaigns.find(c => c.id === selectedContract.campaign_id)?.brand_id)}
        />
      )}
    </div>
  );
}