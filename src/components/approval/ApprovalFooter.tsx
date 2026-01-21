import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CheckCircle, Clock, User } from 'lucide-react';
import { DocumentApprover } from '@/types/database';
import { format } from 'date-fns';

interface ApproverInfo {
  id: string;
  approver_type: string;
  employee?: {
    id: string;
    employee_id: string;
    name: string;
    designation: string | null;
    branch?: { name: string } | null;
  };
  is_signed?: boolean;
  signed_at?: string | null;
}

interface ApprovalFooterProps {
  preparedBy: ApproverInfo[];
  checkedBy: ApproverInfo[];
  approvedBy: ApproverInfo[];
  showSignatures?: boolean;
}

function ApproverSection({ 
  title, 
  approvers, 
  showSignatures 
}: { 
  title: string; 
  approvers: ApproverInfo[];
  showSignatures?: boolean;
}) {
  if (approvers.length === 0) {
    return (
      <div className="flex-1 text-center">
        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">{title}</p>
        <p className="text-sm text-muted-foreground italic">Not assigned</p>
      </div>
    );
  }

  return (
    <div className="flex-1 text-center space-y-3">
      <p className="text-xs text-muted-foreground uppercase tracking-wide">{title}</p>
      {approvers.map((approver, index) => (
        <div key={approver.id} className="space-y-1">
          <div className="flex items-center justify-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{approver.employee?.name || 'Unknown'}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {approver.employee?.designation || 'N/A'}
          </p>
          <p className="text-xs text-muted-foreground">
            {approver.employee?.branch?.name || 'N/A'}
          </p>
          {showSignatures && (
            <div className="mt-2">
              {approver.is_signed ? (
                <Badge variant="outline" className="text-success border-success gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Signed {approver.signed_at && format(new Date(approver.signed_at), 'dd/MM/yyyy')}
                </Badge>
              ) : (
                <Badge variant="outline" className="text-warning border-warning gap-1">
                  <Clock className="h-3 w-3" />
                  Pending
                </Badge>
              )}
            </div>
          )}
          {index < approvers.length - 1 && <Separator className="my-2" />}
        </div>
      ))}
    </div>
  );
}

export function ApprovalFooter({ 
  preparedBy, 
  checkedBy, 
  approvedBy,
  showSignatures = false 
}: ApprovalFooterProps) {
  return (
    <Card className="mt-6">
      <CardContent className="pt-6">
        <div className="flex items-start divide-x divide-border">
          <ApproverSection 
            title="Prepared By" 
            approvers={preparedBy} 
            showSignatures={showSignatures}
          />
          <ApproverSection 
            title="Checked By" 
            approvers={checkedBy} 
            showSignatures={showSignatures}
          />
          <ApproverSection 
            title="Approved By" 
            approvers={approvedBy} 
            showSignatures={showSignatures}
          />
        </div>
      </CardContent>
    </Card>
  );
}
