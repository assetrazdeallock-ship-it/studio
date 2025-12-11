
'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { FileText, Loader2, AlertTriangle } from 'lucide-react';
import {
  useCollection,
  useFirebase,
  useMemoFirebase,
} from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import type { VerifyPropertyOutput } from '@/ai/flows/verify-property';
import { Skeleton } from '../ui/skeleton';

function RecentActivityItem({ report }: { report: VerifyPropertyOutput }) {
  const getStatusInfo = () => {
    if (report.alerts.some(a => a.level === 'critical')) {
      return {
        text: 'Critical Alert',
        className: 'text-red-500',
      };
    }
    if (report.alerts.some(a => a.level === 'warning')) {
      return {
        text: 'Warning Found',
        className: 'text-yellow-600',
      };
    }
    return {
      text: 'Verification Completed',
      className: 'text-green-600',
    };
  };

  const status = getStatusInfo();

  return (
    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-secondary/50 transition-colors">
      <div className="flex items-center gap-4 truncate">
        <div className="p-2 bg-primary/10 rounded-full">
          <FileText className="w-5 h-5 text-primary" />
        </div>
        <div className="truncate">
          <p className="font-semibold truncate">
            {report.propertyDetails.address}
          </p>
          <p className={`text-sm font-medium ${status.className}`}>
            {status.text}
          </p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground flex-shrink-0 ml-4">
        {new Date(report.timestamp).toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })}
      </p>
    </div>
  );
}

export function RecentActivity() {
  const { firestore, user, isUserLoading } = useFirebase();

  const reportsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'verificationReports'),
      orderBy('timestamp', 'desc'),
      limit(5)
    );
  }, [firestore, user]);

  const {
    data: reports,
    isLoading: isReportsLoading,
    error,
  } = useCollection<VerifyPropertyOutput>(reportsQuery);

  const isLoading = isUserLoading || (user && isReportsLoading);

  return (
    <Card className="mt-8 shadow-lg">
      <CardHeader>
        <CardTitle>Recent Verification Activity</CardTitle>
        <CardDescription>
          Showing the last 5 reports for your account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading && (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="space-y-2 flex-grow">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
          </div>
        )}

        {!isLoading && error && (
           <div className="text-center py-8 text-red-500">
             <AlertTriangle className="mx-auto h-8 w-8 mb-2" />
             <p className="font-semibold">Could not load reports</p>
             <p className="text-sm">There was an error fetching your recent activity.</p>
          </div>
        )}

        {!isLoading && !error && reports && reports.length > 0 && (
          <div className="space-y-2">
            {reports.map(report => (
              <RecentActivityItem key={report.id} report={report} />
            ))}
          </div>
        )}
        
        {!isLoading && !error && (!reports || reports.length === 0) && (
             <div className="text-center py-8">
                <FileText className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                <p className="font-semibold">No recent activity</p>
                <p className="text-sm text-muted-foreground">Run a verification to see your reports here.</p>
             </div>
        )}
      </CardContent>
    </Card>
  );
}
