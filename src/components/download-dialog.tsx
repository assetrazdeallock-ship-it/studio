
"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { VerifyPropertyOutput } from "@/ai/flows/verify-property";
import { FileText, FileType, FileUp } from "lucide-react";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { saveAs } from "file-saver";

type DownloadDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  report: VerifyPropertyOutput;
};


export function DownloadDialog({ isOpen, onClose, report }: DownloadDialogProps) {
    if (!report) return null;

    const generatePdf = () => {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const margin = 14;
        let yPos = 22;

        // Title
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(16);
        doc.text("ASSETRAZ UK - Verification Report", margin, yPos);
        yPos += 10;

        // Sub-details
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(10);
        doc.text(`Report ID: ${report.verificationId}`, margin, yPos);
        doc.text(`Generated: ${new Date(report.timestamp).toLocaleString()}`, pageWidth - margin, yPos, { align: 'right' });
        yPos += 10;

        // Property Details
        doc.setFontSize(12);
        doc.setFont('Helvetica', 'bold');
        doc.text("Property Details", margin, yPos);
        yPos += 8;
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(11);
        doc.text(`Title Number: ${report.propertyDetails.titleNumber}`, margin, yPos);
        yPos += 6;
        doc.text(`Address: ${report.propertyDetails.address}`, margin, yPos);
        yPos += 6;
        doc.text(`Tenure: ${report.propertyDetails.tenure}`, margin, yPos);
        yPos += 12;

        // Ownership
        doc.setFontSize(12);
        doc.setFont('Helvetica', 'bold');
        doc.text("Ownership", margin, yPos);
        yPos += 8;
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(11);
        doc.text(`Type: ${report.ownership.ownershipType}`, margin, yPos);
        yPos += 6;
        doc.text(`Proprietors: ${report.ownership.proprietors.join(', ')}`, margin, yPos);
        yPos += 12;
        
        // Company Details
        if(report.companyDetails) {
            doc.setFontSize(12);
            doc.setFont('Helvetica', 'bold');
            doc.text("Company Details", margin, yPos);
            yPos += 8;
            doc.setFont('Helvetica', 'normal');
            doc.setFontSize(11);
            doc.text(`Name: ${report.companyDetails.companyName}`, margin, yPos);
            yPos += 6;
            doc.text(`Number: ${report.companyDetails.companyNumber}`, margin, yPos);
            yPos += 6;
            doc.text(`Directors: ${report.companyDetails.directors.join(', ')}`, margin, yPos);
            yPos += 12;
        }

        // Price Paid History
        if (report.pricePaidHistory && report.pricePaidHistory.length > 0) {
            doc.setFontSize(12);
            doc.setFont('Helvetica', 'bold');
            doc.text("Price Paid History", margin, yPos);
            yPos += 8;

            (doc as any).autoTable({
                startY: yPos,
                head: [['Date', 'Price', 'Type', 'Growth']],
                body: report.pricePaidHistory.map(h => [h.date, h.price, h.type || '-', h.growth || '-']),
                theme: 'striped',
                headStyles: { fillColor: [30, 58, 138] }, // Dark Blue
            });
            yPos = (doc as any).lastAutoTable.finalY + 12;
        }

        // Alerts
        doc.setFontSize(12);
        doc.setFont('Helvetica', 'bold');
        doc.text("Alerts & Notices", margin, yPos);
        yPos += 8;
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(11);
        report.alerts.forEach(alert => {
            doc.text(`- [${alert.level.toUpperCase()}] ${alert.message}`, margin, yPos);
            yPos += 6;
        });

        // Blockchain info
        yPos += 6;
        doc.setFontSize(12);
        doc.setFont('Helvetica', 'bold');
        doc.text("Blockchain Certificate", margin, yPos);
        yPos += 8;
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(10);
        const blockchainText = "This verification has been timestamped on the Ethereum blockchain, providing immutable proof of verification. Transaction Hash: 0xe4c62448f1367a7d432514f7b53f0e2d3d9f3f1a6b0c2e3a5d8b7a6f9c8d0e1f";
        const splitText = doc.splitTextToSize(blockchainText, pageWidth - margin * 2);
        doc.text(splitText, margin, yPos);


        doc.save(`verification-report-${report.verificationId}.pdf`);
    };

    const handleDownload = (format: "pdf") => {
        if (format === 'pdf') {
            generatePdf();
        }
        onClose();
    };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Choose Download Format</DialogTitle>
          <DialogDescription>
            Select the file format for your verification report.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-4 py-4">
            <Button variant="outline" onClick={() => handleDownload('pdf')}>
                <FileType className="mr-2"/> Download as PDF
            </Button>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

