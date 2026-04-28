import React, { useState, useEffect } from "react";
import { Plus, Search, Filter, Calendar, DollarSign, Users, Eye, Trash2, Edit3, RotateCcw, ArrowLeft, LayoutGrid, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import CampaignCreateModal from "../components/campaigns/CampaignCreateModal";
import CampaignEditModal from "../components/campaigns/CampaignEditModal";
import DeleteConfirmModal from "../components/campaigns/DeleteConfirmModal";
import CampaignCalendar from "../components/campaigns/CampaignCalendar";
import { toast } from "@/components/ui/use-toast";
import { Campaign, Deliverable, Brand, User, Creator, OrgProfiles } from "@/api/api-client";

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [brands, setBrands] = useState([]);
  const [creators, setCreators] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [orgProfile, setOrgProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewFilter, setViewFilter] = useState("active");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [calendarView, setCalendarView] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      if (!user) throw new Error("User not found");
      setCurrentUser(user);

      const isCreator = user.role === 'creator';

      if (isCreator) {
        // Creators only see campaigns assigned to them
        const [campaignsData, deliverablesData] = await Promise.all([
          Campaign.filter({ assigned_creator_user_id: user.id }),
          Deliverable.list()
        ]);
        setCampaigns(campaignsData);
        setDeliverables(deliverablesData);
        setBrands([]);
        setCreators([]);
      } else {
        // Agency admins see campaigns for their org
        const orgProfiles = await OrgProfiles.filter({ created_by: user.email });
        const userOrgProfile = orgProfiles[0];
        setOrgProfile(userOrgProfile);

        const agencyId = userOrgProfile?.id;
        const [campaignsData, deliverablesData, brandsData, creatorsData] = await Promise.all([
          agencyId ? Campaign.filter({ agency_id: agencyId }) : Campaign.filter({ created_by: user.email }),
          Deliverable.filter({ created_by: user.email }),
          Brand.filter({ created_by: user.email }),
          agencyId ? Creator.filter({ agency_id: agencyId }) : Creator.filter({ created_by: user.email })
        ]);
        setCampaigns(campaignsData);
        setDeliverables(deliverablesData);
        setBrands(brandsData);
        setCreators(creatorsData);
      }
    } catch (error) {
      console.error('Error loading campaigns:', error);
      toast({
        title: "Error Loading Data",
        description: error.message || "Failed to load campaigns.",
        variant: "destructive",
      });
    }
    setIsLoading(false);
  };

  const handleCampaignCreated = (newCampaign) => {
    // Refresh data and close modal
    loadData();
    setShowCreateModal(false);
  };

  const handleCampaignUpdated = () => {
    setShowEditModal(false);
    setSelectedCampaign(null);
    loadData();
  };

  const handleEditClick = (campaign) => {
    setSelectedCampaign(campaign);
    setShowEditModal(true);
  };

  const handleDeleteClick = (campaign) => {
    setSelectedCampaign(campaign);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedCampaign) return;
    
    setIsDeleting(true);
    try {
      await Campaign.update(selectedCampaign.id, {
        is_deleted: true,
        deleted_at: new Date().toISOString()
      });
      
      toast({
        title: "Campaign Deleted",
        description: `${selectedCampaign.title} has been moved to the bin.`,
        className: "bg-orange-50 border-orange-200"
      });
      
      setShowDeleteModal(false);
      setSelectedCampaign(null);
      loadData();
    } catch (error) {
      toast({
        title: "Error Deleting Campaign",
        description: error.message || "Failed to delete campaign.",
        variant: "destructive"
      });
    }
    setIsDeleting(false);
  };

  const handleRestoreCampaign = async (campaign) => {
    try {
      await Campaign.update(campaign.id, {
        is_deleted: false,
        deleted_at: null
      });
      
      toast({
        title: "Campaign Restored",
        description: `${campaign.title} has been restored.`,
        className: "bg-green-50 border-green-200"
      });
      
      loadData();
    } catch (error) {
      toast({
        title: "Error Restoring Campaign",
        description: error.message || "Failed to restore campaign.",
        variant: "destructive"
      });
    }
  };

  const filteredCampaigns = campaigns.filter(campaign => {
    // View filter
    if (viewFilter === "active" && campaign.is_deleted) return false;
    if (viewFilter === "deleted" && !campaign.is_deleted) return false;
    
    // Search filter
    const brand = brands.find(b => b.id === campaign.brand_id);
    const matchesSearch = brand?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         campaign.title?.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Status filter
    const matchesStatus = statusFilter === 'all' || campaign.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status) => {
    const colors = {
      Draft: 'bg-gray-500 text-white',
      Active: 'bg-blue-500 text-white',
      Submitted: 'bg-amber-500 text-white',
      Delivered: 'bg-indigo-500 text-white',
      Invoiced: 'bg-purple-500 text-white',
      Paid: 'bg-emerald-500 text-white',
      Overdue: 'bg-blue-600 text-white',
      Closed: 'bg-gray-500 text-white',
    };
    return colors[status] || colors.Draft;
  };

  const isCreatorUser = currentUser?.role === 'creator';
  const submittedCount = campaigns.filter(c => c.status === 'Submitted' && !c.is_deleted).length;

  const getCampaignDeliverables = (campaignId) => {
    return deliverables.filter(d => d.campaign_id === campaignId);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 sm:w-24 sm:h-24 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4 sm:mb-8"></div>
          <p className="font-sans text-gray-700 text-lg sm:text-xl font-semibold">Loading campaigns...</p>
        </div>
      </div>
    );
  }

  const deletedCount = campaigns.filter(c => c.is_deleted).length;

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:gap-6 lg:gap-8 mb-8 sm:mb-12">
        <div className="w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-sans font-black text-blue-600 mb-1 sm:mb-2 leading-tight">
                        CAMPAIGNS
                      </h1>
                      <p className="font-sans text-gray-700 text-xs sm:text-sm font-semibold">
                        Manage your brand partnerships and collaborations
                      </p>
            </div>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4">
          <Button
            onClick={() => setShowCreateModal(true)}
            className="w-full sm:w-auto bg-blue-600 hover:scale-[1.02] text-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 px-4 sm:px-5 py-2 sm:py-3 font-sans font-black text-xs sm:text-sm shadow-lg"
          >
            <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 flex-shrink-0" />
            NEW CAMPAIGN
          </Button>
          
          <div className="flex gap-2 w-full sm:w-auto">
            <Button
              onClick={() => setCalendarView(false)}
              variant={!calendarView ? "default" : "outline"}
              className={`flex-1 sm:flex-none rounded-xl px-4 py-2 font-sans font-bold text-xs sm:text-sm ${
                !calendarView ? 'bg-blue-600 text-white' : 'border-gray-300'
              }`}
            >
              <LayoutGrid className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 flex-shrink-0" />
              LIST
            </Button>
            <Button
              onClick={() => setCalendarView(true)}
              variant={calendarView ? "default" : "outline"}
              className={`flex-1 sm:flex-none rounded-xl px-4 py-2 font-sans font-bold text-xs sm:text-sm ${
                calendarView ? 'bg-blue-600 text-white' : 'border-gray-300'
              }`}
            >
              <Calendar className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 flex-shrink-0" />
              CALENDAR
            </Button>
          </div>
        </div>
      </div>

      {/* Calendar View */}
      {calendarView && viewFilter === "active" ? (
        <CampaignCalendar 
          campaigns={filteredCampaigns}
          brands={brands}
        />
      ) : (
        <>
      {/* Filters - Only show when viewing active campaigns */}
      {viewFilter === "active" && (
        <div className="flex flex-col gap-2 mb-4 p-3 bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search by brand or campaign..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 rounded-xl border-0 bg-white shadow-sm border border-slate-200 font-sans text-xs sm:text-sm h-8 sm:h-9"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="text-gray-400 w-3 h-3 flex-shrink-0 hidden sm:block" />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-36 rounded-xl border-0 bg-white shadow-sm border border-slate-200 font-sans text-xs sm:text-sm h-8 sm:h-9">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Draft">Draft</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Submitted">Submitted</SelectItem>
                <SelectItem value="Delivered">Delivered</SelectItem>
                <SelectItem value="Invoiced">Invoiced</SelectItem>
                <SelectItem value="Paid">Paid</SelectItem>
                <SelectItem value="Overdue">Overdue</SelectItem>
                <SelectItem value="Closed">Closed</SelectItem>
              </SelectContent>
            </Select>
            {!isCreatorUser && submittedCount > 0 && (
              <button
                onClick={() => setStatusFilter(statusFilter === 'Submitted' ? 'all' : 'Submitted')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-sans font-bold border transition-all ${statusFilter === 'Submitted' ? 'bg-amber-500 text-white border-amber-500' : 'bg-amber-50 text-amber-700 border-amber-300'}`}
              >
                <AlertCircle className="w-3 h-3" />
                Needs Review ({submittedCount})
              </button>
            )}
          </div>
        </div>
      )}

      {/* Back Button for Deleted View */}
      {viewFilter === "deleted" && (
        <div className="mb-8">
          <Button
            onClick={() => setViewFilter("active")}
            variant="outline"
            className="rounded-2xl shadow-sm border border-slate-200 px-6 py-4 font-sans font-semibold"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Active Campaigns
          </Button>
        </div>
      )}

      {/* Campaigns Grid */}
      {filteredCampaigns.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-6">
          {filteredCampaigns.map((campaign) => {
                const campaignDeliverables = getCampaignDeliverables(campaign.id);
                const brand = brands.find(b => b.id === campaign.brand_id);
                const completedCount = campaignDeliverables.filter(d => d.status === 'Approved' || d.status === 'Live').length;

                return (
                  <div
                    key={campaign.id}
                    className={`bg-white rounded-xl shadow-sm border border-slate-200 p-3 sm:p-4 transition-all duration-300 ${
                      campaign.is_deleted ? 'opacity-60 border border-orange-200' : 'hover:scale-[1.02] group'
                    }`}
                  >
                {campaign.is_deleted && (
                  <div className="mb-2 p-2 bg-orange-100 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Trash2 className="w-3 h-3 text-orange-600 mr-1" />
                        <span className="font-sans text-orange-800 text-[10px] font-semibold">
                          Deleted {campaign.deleted_at ? format(new Date(campaign.deleted_at), 'MMM d') : 'N/A'}
                        </span>
                      </div>
                      <Button
                        onClick={() => handleRestoreCampaign(campaign)}
                        size="sm"
                        className="bg-amber-500 hover:bg-amber-600 text-white rounded px-2 py-0.5 text-[10px] font-sans font-bold h-5"
                      >
                        <RotateCcw className="w-2 h-2 mr-0.5" />
                        Restore
                      </Button>
                    </div>
                  </div>
                )}

                <div className="flex justify-between items-start mb-2 gap-2">
                  <div className="flex-1 min-w-0">
                    <Link
                      to={campaign.is_deleted ? '#' : `${createPageUrl("Campaign-Detail")}?id=${campaign.id}`}
                      className={`block ${!campaign.is_deleted ? 'group-hover:text-blue-600 transition-all duration-300' : 'cursor-not-allowed'}`}
                    >
                      <h3 className="text-sm sm:text-base font-sans font-black text-gray-800 mb-0.5 truncate">
                        {campaign.title}
                      </h3>
                    </Link>
                    <p className="text-blue-600 font-sans font-bold text-xs sm:text-sm truncate">{brand?.name || "Unknown Brand"}</p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-sans font-bold flex-shrink-0 ${getStatusColor(campaign.status)}`}>
                      {campaign.status}
                    </span>

                    {!campaign.is_deleted && isCreatorUser && campaign.status === 'Active' && (
                      <Button
                        onClick={async (e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          await Campaign.update(campaign.id, { status: 'Submitted' });
                          toast({ title: "Submitted for Review", description: `${campaign.title} has been submitted to your agency.`, className: "bg-amber-50 border-amber-200" });
                          loadData();
                        }}
                        size="sm"
                        className="bg-amber-500 hover:bg-amber-600 text-white rounded-lg px-2 py-0.5 text-[10px] font-sans font-bold h-6"
                      >
                        Submit for Review
                      </Button>
                    )}

                    {!campaign.is_deleted && !isCreatorUser && (
                      <div className="flex gap-1">
                        <Button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleEditClick(campaign);
                          }}
                          size="sm"
                          variant="outline"
                          className="rounded-lg border-gray-300 hover:bg-blue-50 hover:border-blue-300 p-1 h-6 w-6"
                        >
                          <Edit3 className="w-3 h-3 text-blue-600" />
                        </Button>
                        <Button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleDeleteClick(campaign);
                          }}
                          size="sm"
                          variant="outline"
                          className="rounded-lg border-gray-300 hover:bg-blue-50 hover:border-blue-300 p-1 h-6 w-6"
                        >
                          <Trash2 className="w-3 h-3 text-blue-600" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 mb-2">
                  <div className="flex items-center font-sans text-[10px] sm:text-xs text-gray-700 min-w-0">
                    <DollarSign className="w-3 h-3 mr-1 text-emerald-500 flex-shrink-0" />
                    <span className="truncate font-bold">${campaign.total_fee_agreed?.toLocaleString() || 0}</span>
                  </div>

                  <div className="flex items-center font-sans text-[10px] sm:text-xs text-gray-700 min-w-0">
                    <Calendar className="w-3 h-3 mr-1 text-blue-500 flex-shrink-0" />
                    <span className="truncate font-bold">{campaign.due_date ? format(new Date(campaign.due_date), 'MMM d') : 'N/A'}</span>
                  </div>

                  <div className="flex items-center font-sans text-[10px] sm:text-xs text-gray-700 min-w-0">
                    <Users className="w-3 h-3 mr-1 text-purple-500 flex-shrink-0" />
                    <span className="truncate font-bold">{campaignDeliverables.length} deliverables</span>
                  </div>

                  <div className="flex items-center font-sans text-[10px] sm:text-xs text-gray-700 min-w-0">
                    <Eye className="w-3 h-3 mr-1 text-pink-500 flex-shrink-0" />
                    <span className="truncate font-bold">{completedCount} completed</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-2">
                  <div className="flex justify-between font-sans text-[10px] mb-1">
                    <span className="text-gray-700 font-bold">PROGRESS</span>
                    <span className="text-blue-600 font-black">
                      {campaignDeliverables.length > 0 ? Math.round((completedCount / campaignDeliverables.length) * 100) : 0}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5 shadow-sm border border-slate-200">
                    <div
                      className="h-1.5 rounded-full bg-blue-600 transition-all duration-500"
                      style={{
                        width: `${campaignDeliverables.length > 0 ? (completedCount / campaignDeliverables.length) * 100 : 0}%`
                      }}
                    ></div>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <span className="font-sans text-[10px] text-gray-500 font-medium">
                    {format(new Date(campaign.created_date), 'MMM d, yyyy')}
                  </span>

                  {!campaign.is_deleted && (
                    <Link to={`${createPageUrl("Campaign-Detail")}?id=${campaign.id}`}>
                      <Button
                        variant="outline" 
                        size="sm"
                        className="rounded-lg border-gray-300 text-gray-700 hover:bg-gray-50 font-sans font-bold px-2 py-1 text-[10px] h-6"
                      >
                        VIEW
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 sm:py-20 mb-12">
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 p-8 sm:p-12 lg:p-16 max-w-3xl mx-auto">
            {viewFilter === "deleted" ? (
              <>
                <Trash2 className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 text-gray-400 mx-auto mb-6 sm:mb-8" />
                <h3 className="text-2xl sm:text-3xl lg:text-4xl font-sans font-black text-gray-800 mb-4 sm:mb-6">NO DELETED CAMPAIGNS</h3>
                <p className="font-sans text-gray-700 mb-8 sm:mb-12 leading-relaxed text-base sm:text-lg lg:text-xl font-medium max-w-lg mx-auto">
                  Your bin is empty. Deleted campaigns will appear here.
                </p>
              </>
            ) : (
              <>
                <Users className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 text-blue-600 mx-auto mb-6 sm:mb-8" />
                <h3 className="text-2xl sm:text-3xl lg:text-4xl font-sans font-black text-gray-800 mb-4 sm:mb-6">NO CAMPAIGNS YET</h3>
                <p className="font-sans text-gray-700 mb-8 sm:mb-12 leading-relaxed text-base sm:text-lg lg:text-xl font-medium max-w-lg mx-auto">
                  Start by creating your first campaign to track brand partnerships and manage deliverables.
                </p>
                <Button
                  onClick={() => setShowCreateModal(true)}
                  className="bg-blue-600 hover:scale-[1.02] text-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 px-8 sm:px-10 lg:px-12 py-4 sm:py-5 lg:py-6 font-sans font-black text-base sm:text-lg lg:text-xl shadow-lg min-h-[60px]"
                >
                  <Plus className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 mr-3 sm:mr-4 flex-shrink-0" />
                  CREATE FIRST CAMPAIGN
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Bin Section - Always visible at bottom when there are deleted campaigns */}
      {deletedCount > 0 && viewFilter === "active" && (
        <div className="mt-12">
          <div className="bg-orange-50 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8 border border-orange-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 flex items-center justify-center mr-4">
                  <Trash2 className="w-6 h-6 text-orange-600" />
                </div>
                <div>
                  <h3 className="text-xl font-sans font-black text-orange-800 mb-1">DELETED CAMPAIGNS</h3>
                  <p className="font-sans text-orange-700 font-semibold">
                    {deletedCount} campaign{deletedCount !== 1 ? 's' : ''} in the bin
                  </p>
                </div>
              </div>
              <Button
                onClick={() => setViewFilter("deleted")}
                className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-white rounded-2xl shadow-sm border border-slate-200 px-6 py-4 font-sans font-bold shadow-lg"
              >
                <Trash2 className="w-5 h-5 mr-2" />
                VIEW BIN ({deletedCount})
              </Button>
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* Modals */}
      <CampaignCreateModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleCampaignCreated}
      />

      <CampaignEditModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedCampaign(null);
        }}
        onSuccess={handleCampaignUpdated}
        campaign={selectedCampaign}
        brands={brands}
        creators={creators}
      />

      <DeleteConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedCampaign(null);
        }}
        onConfirm={handleDeleteConfirm}
        campaignTitle={selectedCampaign?.title}
        isDeleting={isDeleting}
      />
    </div>
  );
}