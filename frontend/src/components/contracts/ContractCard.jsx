import React from "react";
import { FileText, Calendar, ExternalLink, Download, Users } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function ContractCard({ contract, campaign, brand, onView }) {
  const getStatusColor = (status) => {
    const colors = {
      "Draft": "bg-gray-100 text-gray-700",
      "Pending Signature": "bg-amber-100 text-amber-700",
      "Signed": "bg-emerald-100 text-emerald-700",
      "Rejected": "bg-blue-100 text-red-700",
      "Voided": "bg-slate-100 text-slate-500"
    };
    return colors[status] || colors.Draft;
  };

  const recipients = contract.recipients_json ? JSON.parse(contract.recipients_json) : [];

  return (
    <div
      className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-6 transition-all duration-300 cursor-pointer hover:scale-[1.02] group"
      onClick={() => onView(contract)}
    >
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <FileText className="w-5 h-5 text-purple-600 flex-shrink-0" />
            <h3 className="text-lg font-sans font-bold text-gray-800 truncate group-hover:text-purple-600 transition-colors">
              {contract.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 mb-3">
            <Badge className={`${getStatusColor(contract.status)} px-3 py-1 text-xs rounded-full`}>
              {contract.status}
            </Badge>
            {contract.signed_date && (
              <span className="text-xs text-gray-500">
                Signed {format(new Date(contract.signed_date), 'MMM d, yyyy')}
              </span>
            )}
          </div>

          <div className="space-y-2 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <span className="font-semibold">Campaign:</span>
              <span>{campaign?.title || "Unknown"}</span>
            </div>
            {brand && (
              <div className="flex items-center gap-2">
                <span className="font-semibold">Brand:</span>
                <span>{brand.name}</span>
              </div>
            )}
            {recipients.length > 0 && (
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-gray-400" />
                <span>{recipients.length} recipient{recipients.length > 1 ? 's' : ''}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 w-full sm:w-auto">
          {contract.document_url && (
            <Button
              size="sm"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={(e) => {
                e.stopPropagation();
                window.open(contract.document_url, '_blank');
              }}
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              View Document
            </Button>
          )}
          {contract.signed_document_url && (
            <Button
              size="sm"
              variant="outline"
              className="w-full sm:w-auto bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100"
              onClick={(e) => {
                e.stopPropagation();
                window.open(contract.signed_document_url, '_blank');
              }}
            >
              <Download className="w-4 h-4 mr-2" />
              Signed Copy
            </Button>
          )}
        </div>
      </div>

      {contract.notes && (
        <p className="text-xs text-gray-500 mt-3 italic line-clamp-2">{contract.notes}</p>
      )}
    </div>
  );
}