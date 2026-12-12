import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SCOTGOLD_LOGO } from "@/lib/john-deere-assets";

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export default function AboutModal({ open, onClose }: AboutModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white border border-gray-200 flex items-center justify-center overflow-hidden">
              <img src={SCOTGOLD_LOGO} alt="BCB Farm" className="w-10 h-10 object-contain" />
            </div>
            About BCB Farm
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-sm text-muted-foreground">
          <p>
            Founded in 2016, BCB Farm is a leader in modern poultry farming, supported by advanced farming technology and a complete sales network.
          </p>
          <div className="bg-secondary rounded-lg p-4 space-y-2">
            <h4 className="font-medium text-foreground">Nos avantages :</h4>
            <ul className="space-y-1">
              <li>- Modern poultry farming</li>
              <li>- Advanced farming technology</li>
              <li>- Complete sales network</li>
              <li>- Earnings credited every 24 hours</li>
              <li>- Or et argent</li>
              <li>- Referral program</li>
              <li>- Customer support available</li>
            </ul>
          </div>
          <p className="text-xs">
            Version 1.0.0 - All rights reserved
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
