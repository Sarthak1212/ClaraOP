import React, { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText, AlertTriangle, Info, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { User, nx_app_events } from "@/api/api-client";

export default function EventLogBeta() {
  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [levelFilter, setLevelFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const currentUser = await User.me();
      setUser(currentUser);
      
      const eventsData = await nx_app_events.list('-created_date');
      // Filter to current user's events or system events
      const userEvents = eventsData.filter(e => 
        !e.user_id || e.user_id === currentUser.id
      );
      
      setEvents(userEvents);
    } catch (error) {
      console.error('Error loading event log:', error);
    }
    setIsLoading(false);
  };

  const filteredEvents = events.filter(event => {
    const levelMatch = levelFilter === "all" || event.level === levelFilter;
    const sourceMatch = sourceFilter === "all" || event.source === sourceFilter;
    return levelMatch && sourceMatch;
  });

  const getLevelIcon = (level) => {
    switch (level) {
      case "error":
        return <AlertTriangle className="w-4 h-4 text-blue-600" />;
      case "warn":
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case "info":
      default:
        return <Info className="w-4 h-4 text-blue-500" />;
    }
  };

  const getLevelColor = (level) => {
    const colors = {
      info: "bg-blue-100 text-blue-700",
      warn: "bg-yellow-100 text-yellow-700",
      error: "bg-blue-100 text-red-700"
    };
    return colors[level] || colors.info;
  };

  const getSourceColor = (source) => {
    const colors = {
      GmailScanner: "bg-green-100 text-green-700",
      EmailParser: "bg-purple-100 text-purple-700",
      IntakeApproval: "bg-blue-100 text-blue-700",
      GmailAuth: "bg-indigo-100 text-indigo-700"
    };
    return colors[source] || "bg-gray-100 text-gray-700";
  };

  const formatContext = (contextJson) => {
    if (!contextJson) return null;
    try {
      return JSON.parse(contextJson);
    } catch {
      return null;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading event log...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
        <div className="w-full lg:w-auto">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="w-5 h-5 text-purple-600" />
            <h1 className="text-xl lg:text-2xl font-sans font-black text-gray-800">
              EVENT LOG
            </h1>
            <Badge variant="outline" className="bg-purple-100 text-purple-700 font-medium text-xs px-2 py-0.5">
              BETA
            </Badge>
          </div>
          <p className="font-sans text-gray-600 text-xs sm:text-sm font-semibold">
            System events and Gmail intake activity
          </p>
        </div>
        
        <Button 
          onClick={loadData}
          variant="outline"
          className="w-full lg:w-auto rounded-xl text-xs px-3 py-2"
        >
          <RefreshCw className="w-3 h-3 mr-1" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8 p-6 bg-white rounded-3xl shadow-sm">
        <Select value={levelFilter} onValueChange={setLevelFilter}>
          <SelectTrigger className="w-full sm:w-48 rounded-2xl">
            <SelectValue placeholder="All Levels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            <SelectItem value="info">Info</SelectItem>
            <SelectItem value="warn">Warning</SelectItem>
            <SelectItem value="error">Error</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sourceFilter} onValueChange={setSourceFilter}>
          <SelectTrigger className="w-full sm:w-48 rounded-2xl">
            <SelectValue placeholder="All Sources" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            <SelectItem value="GmailScanner">Gmail Scanner</SelectItem>
            <SelectItem value="EmailParser">Email Parser</SelectItem>
            <SelectItem value="IntakeApproval">Intake Approval</SelectItem>
            <SelectItem value="GmailAuth">Gmail Auth</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Event List */}
      <ScrollArea className="h-[600px] bg-white rounded-3xl shadow-sm p-6">
        <div className="space-y-4">
          {filteredEvents.length > 0 ? (
            filteredEvents.map((event) => {
              const context = formatContext(event.context_json);
              
              return (
                <div key={event.id} className="bg-white rounded-2xl p-4 border border-gray-100">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      {getLevelIcon(event.level)}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 mb-1">
                          {event.message}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <Badge className={`${getLevelColor(event.level)} text-xs px-2 py-1`}>
                            {event.level.toUpperCase()}
                          </Badge>
                          <Badge className={`${getSourceColor(event.source)} text-xs px-2 py-1`}>
                            {event.source}
                          </Badge>
                          <span className="text-xs text-gray-500">
                            {format(new Date(event.created_date), 'MMM d, yyyy HH:mm:ss')}
                          </span>
                        </div>
                        {context && (
                          <details className="mt-2">
                            <summary className="text-xs text-blue-600 cursor-pointer">
                              View Context
                            </summary>
                            <pre className="mt-2 text-xs bg-gray-50 p-2 rounded text-gray-600 overflow-auto">
                              {JSON.stringify(context, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 font-medium">No events found</p>
              <p className="text-sm text-gray-400 mt-1">
                Events will appear here as the Gmail intake system processes emails
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}